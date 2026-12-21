import { describe, expect, it, vi } from "vitest";
import {
    checkRateLimit,
    getRateLimitIdentifier,
    rateLimitExceededResponse,
    type RateLimitStore,
} from "@/lib/rate-limit";

function createMemoryStore() {
    const counts = new Map<string, number>();
    const expirations = new Map<string, number>();
    const store: RateLimitStore = {
        incr: async (key) => {
            const next = (counts.get(key) ?? 0) + 1;
            counts.set(key, next);
            return next;
        },
        expire: async (key, seconds) => {
            expirations.set(key, seconds);
        },
    };
    return { store, counts, expirations };
}

const rule = { name: "test", limit: 3, windowSeconds: 60 };
const windowStart = 1_700_000_040_000; // aligned to a 60s window boundary

describe("checkRateLimit", () => {
    it("allows requests up to the limit and blocks the next one", async () => {
        const { store } = createMemoryStore();

        const results = [];
        for (let i = 0; i < 4; i++) {
            results.push(await checkRateLimit(rule, "ip:a", store, windowStart));
        }

        expect(results.map((r) => r.allowed)).toEqual([true, true, true, false]);
        expect(results.map((r) => r.remaining)).toEqual([2, 1, 0, 0]);
    });

    it("tracks identifiers independently", async () => {
        const { store } = createMemoryStore();
        for (let i = 0; i < 3; i++) await checkRateLimit(rule, "ip:a", store, windowStart);

        expect((await checkRateLimit(rule, "ip:a", store, windowStart)).allowed).toBe(false);
        expect((await checkRateLimit(rule, "ip:b", store, windowStart)).allowed).toBe(true);
    });

    it("starts a fresh count in the next window", async () => {
        const { store } = createMemoryStore();
        for (let i = 0; i < 4; i++) await checkRateLimit(rule, "ip:a", store, windowStart);

        const nextWindow = await checkRateLimit(rule, "ip:a", store, windowStart + 60_000);
        expect(nextWindow.allowed).toBe(true);
        expect(nextWindow.remaining).toBe(2);
    });

    it("sets an expiry only when a window key is first created", async () => {
        const store: RateLimitStore = {
            incr: vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2),
            expire: vi.fn().mockResolvedValue(1),
        };

        await checkRateLimit(rule, "ip:a", store, windowStart);
        await checkRateLimit(rule, "ip:a", store, windowStart);

        expect(store.expire).toHaveBeenCalledTimes(1);
        expect(store.expire).toHaveBeenCalledWith(expect.stringContaining("ratelimit:test:ip:a:"), 65);
    });

    it("reports seconds until the window resets", async () => {
        const { store } = createMemoryStore();
        const result = await checkRateLimit(rule, "ip:a", store, windowStart + 45_500);
        expect(result.resetSeconds).toBe(15);
    });

    it("fails open when the store is unavailable", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        const store: RateLimitStore = {
            incr: vi.fn().mockRejectedValue(new Error("redis down")),
            expire: vi.fn(),
        };

        const result = await checkRateLimit(rule, "ip:a", store, windowStart);

        expect(result.allowed).toBe(true);
        expect(result.remaining).toBe(rule.limit);
    });
});

describe("getRateLimitIdentifier", () => {
    it("uses the user id for signed-in users", () => {
        expect(getRateLimitIdentifier(new Headers(), "user_42")).toBe("user:user_42");
    });

    it("hashes the first forwarded IP for anonymous users", () => {
        const a = getRateLimitIdentifier(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }));
        const b = getRateLimitIdentifier(new Headers({ "x-forwarded-for": "203.0.113.7" }));
        const c = getRateLimitIdentifier(new Headers({ "x-forwarded-for": "198.51.100.2" }));

        expect(a).toMatch(/^ip:[0-9a-f]{24}$/);
        expect(a).toBe(b);
        expect(a).not.toBe(c);
        expect(a).not.toContain("203.0.113.7");
    });

    it("ignores cookies, so rotating them does not reset the limit", () => {
        const withCookieA = new Headers({ "x-forwarded-for": "203.0.113.7", cookie: "rm_anon_id=aaa" });
        const withCookieB = new Headers({ "x-forwarded-for": "203.0.113.7", cookie: "rm_anon_id=bbb" });
        expect(getRateLimitIdentifier(withCookieA)).toBe(getRateLimitIdentifier(withCookieB));
    });
});

describe("rateLimitExceededResponse", () => {
    it("returns 429 with Retry-After and rate limit headers", async () => {
        const response = rateLimitExceededResponse({ allowed: false, limit: 20, remaining: 0, resetSeconds: 42 });

        expect(response.status).toBe(429);
        expect(response.headers.get("retry-after")).toBe("42");
        expect(response.headers.get("x-ratelimit-limit")).toBe("20");
        expect(response.headers.get("x-ratelimit-remaining")).toBe("0");
        expect(await response.json()).toEqual({
            error: "Too many requests. Please wait 42 seconds and try again.",
            code: "RATE_LIMITED",
        });
    });
});
