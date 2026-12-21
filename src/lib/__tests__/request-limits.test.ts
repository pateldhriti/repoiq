import { describe, expect, it } from "vitest";
import {
    BadRequestError,
    MAX_HISTORY_MESSAGES,
    PayloadTooLargeError,
    boundedOptionalString,
    normalizeChatQuery,
    readJsonObject,
    requestErrorResponse,
    sanitizeChatHistory,
    sanitizeFilePaths,
} from "@/lib/request-limits";

describe("normalizeChatQuery", () => {
    it("returns strings within the limit unchanged", () => {
        expect(normalizeChatQuery("hello", 10)).toBe("hello");
    });

    it("coerces non-strings to an empty string", () => {
        expect(normalizeChatQuery(undefined)).toBe("");
        expect(normalizeChatQuery(42)).toBe("");
        expect(normalizeChatQuery({ text: "x" })).toBe("");
    });

    it("throws PayloadTooLargeError when over the limit", () => {
        expect(() => normalizeChatQuery("x".repeat(11), 10)).toThrow(PayloadTooLargeError);
    });
});

describe("sanitizeChatHistory", () => {
    it("returns an empty array for non-arrays", () => {
        expect(sanitizeChatHistory(undefined)).toEqual([]);
        expect(sanitizeChatHistory("nope")).toEqual([]);
    });

    it("drops entries with unknown roles or non-string content", () => {
        expect(
            sanitizeChatHistory([
                { role: "system", content: "x" },
                { role: "user", content: 5 },
                null,
                { role: "model", content: "ok" },
            ])
        ).toEqual([{ role: "model", content: "ok" }]);
    });

    it("keeps only the most recent messages", () => {
        const history = Array.from({ length: MAX_HISTORY_MESSAGES + 5 }, (_, i) => ({ role: "user", content: String(i) }));
        const result = sanitizeChatHistory(history);
        expect(result).toHaveLength(MAX_HISTORY_MESSAGES);
        expect(result[0].content).toBe("5");
    });

    it("truncates long messages", () => {
        expect(sanitizeChatHistory([{ role: "user", content: "abcdef" }], 10, 3)).toEqual([
            { role: "user", content: "abc" },
        ]);
    });

    it("strips extra properties from entries", () => {
        const [entry] = sanitizeChatHistory([{ role: "user", content: "hi", injected: true }]);
        expect(entry).toEqual({ role: "user", content: "hi" });
    });
});

describe("sanitizeFilePaths", () => {
    it("returns undefined when the input is not an array", () => {
        expect(sanitizeFilePaths(undefined)).toBeUndefined();
        expect(sanitizeFilePaths("src/a.ts")).toBeUndefined();
    });

    it("filters invalid entries and de-duplicates", () => {
        expect(sanitizeFilePaths(["a.ts", "", 3, "a.ts", "b.ts"])).toEqual(["a.ts", "b.ts"]);
    });

    it("enforces count and length limits", () => {
        expect(sanitizeFilePaths(["a", "b", "c"], 2)).toEqual(["a", "b"]);
        expect(sanitizeFilePaths(["short", "x".repeat(20)], 10, 10)).toEqual(["short"]);
    });
});

describe("boundedOptionalString", () => {
    it("trims, caps and drops blanks", () => {
        expect(boundedOptionalString("  hi  ")).toBe("hi");
        expect(boundedOptionalString("   ")).toBeUndefined();
        expect(boundedOptionalString(1)).toBeUndefined();
        expect(boundedOptionalString("abcdef", 3)).toBe("abc");
    });
});

describe("readJsonObject", () => {
    const post = (body: string) => new Request("http://localhost/", { method: "POST", body });

    it("parses JSON objects", async () => {
        await expect(readJsonObject(post('{"a":1}'))).resolves.toEqual({ a: 1 });
    });

    it("rejects malformed JSON and non-object payloads", async () => {
        await expect(readJsonObject(post("{"))).rejects.toBeInstanceOf(BadRequestError);
        await expect(readJsonObject(post("[1,2]"))).rejects.toBeInstanceOf(BadRequestError);
        await expect(readJsonObject(post("null"))).rejects.toBeInstanceOf(BadRequestError);
    });
});

describe("requestErrorResponse", () => {
    it("maps validation errors to status codes", async () => {
        const tooLarge = requestErrorResponse(new PayloadTooLargeError("big"));
        expect(tooLarge?.status).toBe(413);
        expect(await tooLarge?.json()).toEqual({ error: "big", code: "PAYLOAD_TOO_LARGE" });

        expect(requestErrorResponse(new BadRequestError("bad"))?.status).toBe(400);
    });

    it("returns null for other errors", () => {
        expect(requestErrorResponse(new Error("boom"))).toBeNull();
        expect(requestErrorResponse("boom")).toBeNull();
    });
});
