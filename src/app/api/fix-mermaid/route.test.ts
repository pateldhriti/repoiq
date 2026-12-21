import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { fixMermaidSyntaxMock } = vi.hoisted(() => ({
    fixMermaidSyntaxMock: vi.fn(),
}));

vi.mock("@/lib/gemini", () => ({
    fixMermaidSyntax: fixMermaidSyntaxMock,
}));

const { checkRateLimitMock } = vi.hoisted(() => ({
    checkRateLimitMock: vi.fn().mockResolvedValue({ allowed: true, limit: 20, remaining: 19, resetSeconds: 60 }),
}));

vi.mock("@/lib/rate-limit", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
    checkRateLimit: checkRateLimitMock,
}));

import { POST } from "@/app/api/fix-mermaid/route";

describe("POST /api/fix-mermaid", () => {
    beforeEach(() => {
        fixMermaidSyntaxMock.mockReset();
    });

    it("accepts legacy payload with only code", async () => {
        fixMermaidSyntaxMock.mockResolvedValue("flowchart TD\nA-->B");

        const request = new NextRequest("http://localhost/api/fix-mermaid", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ code: "flowchart TD\nA-->B" }),
        });

        const response = await POST(request);
        const body = await response.json();

        expect(response.status).toBe(200);
        expect(body).toEqual({ fixed: "flowchart TD\nA-->B" });
        expect(fixMermaidSyntaxMock).toHaveBeenCalledWith("flowchart TD\nA-->B", {
            syntaxError: undefined,
            diagramType: undefined,
        });
    });

    it("forwards syntaxError and diagramType when provided", async () => {
        fixMermaidSyntaxMock.mockResolvedValue("classDiagram\nclass Repo");

        const request = new NextRequest("http://localhost/api/fix-mermaid", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
                code: "classDiagram\nclass Repo",
                syntaxError: "Parse error on line 2",
                diagramType: "classDiagram",
            }),
        });

        const response = await POST(request);
        const body = await response.json();

        expect(response.status).toBe(200);
        expect(body).toEqual({ fixed: "classDiagram\nclass Repo" });
        expect(fixMermaidSyntaxMock).toHaveBeenCalledWith("classDiagram\nclass Repo", {
            syntaxError: "Parse error on line 2",
            diagramType: "classDiagram",
        });
    });

    it("returns 400 when code is missing", async () => {
        const request = new NextRequest("http://localhost/api/fix-mermaid", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ syntaxError: "Parse error" }),
        });

        const response = await POST(request);
        const body = await response.json();

        expect(response.status).toBe(400);
        expect(body).toEqual({ error: "Missing code parameter" });
        expect(fixMermaidSyntaxMock).not.toHaveBeenCalled();
    });

    it("rejects oversized diagrams without calling the model", async () => {
        const request = new NextRequest("http://localhost/api/fix-mermaid", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ code: "flowchart TD\n" + "A-->B\n".repeat(5_000) }),
        });

        const response = await POST(request);

        expect(response.status).toBe(413);
        expect(fixMermaidSyntaxMock).not.toHaveBeenCalled();
    });

    it("returns 400 for malformed JSON", async () => {
        const request = new NextRequest("http://localhost/api/fix-mermaid", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "{",
        });

        const response = await POST(request);

        expect(response.status).toBe(400);
        expect(fixMermaidSyntaxMock).not.toHaveBeenCalled();
    });

    it("hides provider error details from the client", async () => {
        fixMermaidSyntaxMock.mockRejectedValue(new Error("API key invalid: sk-live-123"));
        const request = new NextRequest("http://localhost/api/fix-mermaid", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ code: "flowchart TD\nA-->B" }),
        });

        const response = await POST(request);

        expect(response.status).toBe(500);
        expect(await response.json()).toEqual({ error: "Internal server error" });
    });

    it("returns 429 without calling the model when rate limited", async () => {
        checkRateLimitMock.mockResolvedValueOnce({ allowed: false, limit: 20, remaining: 0, resetSeconds: 5 });
        const request = new NextRequest("http://localhost/api/fix-mermaid", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ code: "flowchart TD\nA-->B" }),
        });

        const response = await POST(request);

        expect(response.status).toBe(429);
        expect(fixMermaidSyntaxMock).not.toHaveBeenCalled();
    });
});
