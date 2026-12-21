import { createHash } from "node:crypto";
import { kv } from "@vercel/kv";

/**
 * Fixed-window request rate limiting backed by Vercel KV (Upstash Redis).
 *
 * This complements the daily tool budgets in `cache.ts`: budgets limit expensive tool calls
 * per day, while rate limits stop bursts of requests that each trigger a model call.
 *
 * The limiter fails open: if KV is unavailable, requests are allowed rather than taking the
 * whole app down with it.
 */

export interface RateLimitRule {
    /** Short name used in the storage key, e.g. "chat". */
    name: string;
    /** Requests allowed per window. */
    limit: number;
    /** Window length in seconds. */
    windowSeconds: number;
}

export interface RateLimitResult {
    allowed: boolean;
    limit: number;
    remaining: number;
    /** Seconds until the current window resets. */
    resetSeconds: number;
}

/** Minimal store interface so the limiter can be tested without Redis. */
export interface RateLimitStore {
    incr(key: string): Promise<number>;
    expire(key: string, seconds: number): Promise<unknown>;
}

const kvStore: RateLimitStore = {
    incr: (key) => kv.incr(key),
    expire: (key, seconds) => kv.expire(key, seconds),
};

export const RATE_LIMITS = {
    /** Repo and profile chat: each request runs at least one model call. */
    chatAnonymous: { name: "chat", limit: 20, windowSeconds: 60 },
    chatAuthenticated: { name: "chat", limit: 60, windowSeconds: 60 },
    /** Public Mermaid syntax fixer: one model call per request. */
    fixMermaid: { name: "fix-mermaid", limit: 20, windowSeconds: 60 },
} as const satisfies Record<string, RateLimitRule>;

function firstForwardedValue(value: string | null): string | null {
    const first = value?.split(",")[0]?.trim();
    return first ? first : null;
}

/**
 * Identifies the caller for rate limiting. Signed-in users are keyed by user id; anonymous
 * callers by a hash of their IP address. Unlike the anonymous actor id, this deliberately
 * ignores cookies, which a client can rotate to dodge limits.
 */
export function getRateLimitIdentifier(headers: Headers, userId?: string | null): string {
    if (userId) return `user:${userId}`;

    const ip =
        firstForwardedValue(headers.get("x-forwarded-for")) ??
        firstForwardedValue(headers.get("x-real-ip")) ??
        firstForwardedValue(headers.get("cf-connecting-ip")) ??
        "unknown";
    return `ip:${createHash("sha256").update(ip).digest("hex").slice(0, 24)}`;
}

/** Counts this request against `rule` for `identifier` and reports whether it is allowed. */
export async function checkRateLimit(
    rule: RateLimitRule,
    identifier: string,
    store: RateLimitStore = kvStore,
    now: number = Date.now()
): Promise<RateLimitResult> {
    const windowMs = rule.windowSeconds * 1000;
    const windowIndex = Math.floor(now / windowMs);
    const resetSeconds = Math.max(1, Math.ceil(((windowIndex + 1) * windowMs - now) / 1000));
    const key = `ratelimit:${rule.name}:${identifier}:${windowIndex}`;

    try {
        const count = await store.incr(key);
        if (count === 1) {
            // Keep the key slightly longer than the window so clock skew cannot reset it early.
            await store.expire(key, rule.windowSeconds + 5);
        }
        return {
            allowed: count <= rule.limit,
            limit: rule.limit,
            remaining: Math.max(0, rule.limit - count),
            resetSeconds,
        };
    } catch (error) {
        console.warn(`[rate-limit] ${rule.name}: store unavailable, allowing request`, error);
        return { allowed: true, limit: rule.limit, remaining: rule.limit, resetSeconds };
    }
}

/** Standard `X-RateLimit-*` headers describing the caller's current window. */
export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
    return {
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": String(result.remaining),
        "X-RateLimit-Reset": String(result.resetSeconds),
    };
}

/** A `429 Too Many Requests` JSON response with `Retry-After` set. */
export function rateLimitExceededResponse(result: RateLimitResult): Response {
    return Response.json(
        {
            error: `Too many requests. Please wait ${result.resetSeconds} seconds and try again.`,
            code: "RATE_LIMITED",
        },
        {
            status: 429,
            headers: {
                ...rateLimitHeaders(result),
                "Retry-After": String(result.resetSeconds),
            },
        }
    );
}
