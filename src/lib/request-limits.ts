/**
 * Server-side bounds for chat API payloads.
 *
 * The browser already trims history (last 8–10 messages), but API routes are public and
 * every byte ends up in a paid model prompt, so the server must enforce limits itself.
 * Limits are deliberately generous: they stop abuse without affecting normal use.
 */

/** Maximum characters in a single user query (includes quoted reference text). */
export const MAX_QUERY_CHARS = 32_000;

/** Maximum number of prior messages forwarded to the model. */
export const MAX_HISTORY_MESSAGES = 10;

/** Maximum characters kept from each prior message. */
export const MAX_HISTORY_MESSAGE_CHARS = 16_000;

/** Matches GitHub's recursive tree API ceiling; larger trees are truncated by GitHub anyway. */
export const MAX_FILE_PATHS = 100_000;

/** Longest path we accept; real repository paths are far shorter. */
export const MAX_FILE_PATH_CHARS = 1_024;

/** Maximum Mermaid source size sent to the syntax fixer. */
export const MAX_MERMAID_CODE_CHARS = 20_000;

/** Maximum length of auxiliary short strings (syntax error text, diagram type, ...). */
export const MAX_AUX_TEXT_CHARS = 2_000;

export interface ChatHistoryMessage {
    role: "user" | "model";
    content: string;
}

export class PayloadTooLargeError extends Error {
    readonly code = "PAYLOAD_TOO_LARGE";
    readonly status = 413;

    constructor(message: string) {
        super(message);
        this.name = "PayloadTooLargeError";
    }
}

/**
 * Returns the query as a string, or throws `PayloadTooLargeError` when it exceeds the limit.
 * Non-string input becomes an empty string so callers keep their existing validation.
 */
export function normalizeChatQuery(value: unknown, maxChars = MAX_QUERY_CHARS): string {
    if (typeof value !== "string") return "";
    if (value.length > maxChars) {
        throw new PayloadTooLargeError(
            `Your message is too long (${value.length.toLocaleString("en-US")} characters). ` +
            `Please keep it under ${maxChars.toLocaleString("en-US")} characters.`
        );
    }
    return value;
}

/**
 * Keeps only well-formed `{ role, content }` entries, the most recent `maxMessages`,
 * each truncated to `maxChars`. Malformed entries are dropped instead of failing the request.
 */
export function sanitizeChatHistory(
    value: unknown,
    maxMessages = MAX_HISTORY_MESSAGES,
    maxChars = MAX_HISTORY_MESSAGE_CHARS
): ChatHistoryMessage[] {
    if (!Array.isArray(value)) return [];

    const valid: ChatHistoryMessage[] = [];
    for (const entry of value) {
        if (!entry || typeof entry !== "object") continue;
        const { role, content } = entry as { role?: unknown; content?: unknown };
        if ((role !== "user" && role !== "model") || typeof content !== "string") continue;
        valid.push({ role, content: content.length > maxChars ? content.slice(0, maxChars) : content });
    }

    return maxMessages > 0 ? valid.slice(-maxMessages) : [];
}

/**
 * Keeps string paths of reasonable length, de-duplicated, up to `maxPaths` entries.
 * Returns `undefined` when the input is not an array so callers can tell "absent" from "empty".
 */
export function sanitizeFilePaths(
    value: unknown,
    maxPaths = MAX_FILE_PATHS,
    maxPathChars = MAX_FILE_PATH_CHARS
): string[] | undefined {
    if (!Array.isArray(value)) return undefined;

    const seen = new Set<string>();
    const result: string[] = [];
    for (const path of value) {
        if (result.length >= maxPaths) break;
        if (typeof path !== "string" || path.length === 0 || path.length > maxPathChars) continue;
        if (seen.has(path)) continue;
        seen.add(path);
        result.push(path);
    }
    return result;
}

/** Returns a trimmed string capped at `maxChars`, or `undefined` for non-strings / blanks. */
export function boundedOptionalString(value: unknown, maxChars = MAX_AUX_TEXT_CHARS): string | undefined {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    return trimmed.length > maxChars ? trimmed.slice(0, maxChars) : trimmed;
}

export class BadRequestError extends Error {
    readonly code = "BAD_REQUEST";
    readonly status = 400;

    constructor(message: string) {
        super(message);
        this.name = "BadRequestError";
    }
}

/** Parses a JSON object body, throwing `BadRequestError` for malformed JSON or non-object payloads. */
export async function readJsonObject(req: Request): Promise<Record<string, unknown>> {
    let parsed: unknown;
    try {
        parsed = await req.json();
    } catch {
        throw new BadRequestError("Request body must be valid JSON.");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new BadRequestError("Request body must be a JSON object.");
    }
    return parsed as Record<string, unknown>;
}

/**
 * Maps request-validation errors to a JSON response with the right status code.
 * Returns `null` for anything else so callers can fall back to their generic 500 handling.
 */
export function requestErrorResponse(error: unknown): Response | null {
    if (error instanceof PayloadTooLargeError || error instanceof BadRequestError) {
        return Response.json({ error: error.message, code: error.code }, { status: error.status });
    }
    return null;
}
