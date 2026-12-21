import { describe, expect, it } from "vitest";
import { normalizeGitHubInput } from "../utils";

describe("normalizeGitHubInput", () => {
    it("handles blank and whitespace-only inputs", () => {
        expect(normalizeGitHubInput("")).toBe("");
        expect(normalizeGitHubInput("   ")).toBe("");
    });

    it("normalizes HTTPS and schemeless GitHub URLs", () => {
        expect(normalizeGitHubInput("https://github.com/vercel/next.js")).toBe("vercel/next.js");
        expect(normalizeGitHubInput("https://www.github.com/vercel/next.js/tree/canary")).toBe("vercel/next.js");
        expect(normalizeGitHubInput("https://github.com/vercel/next.js.git")).toBe("vercel/next.js");
        expect(normalizeGitHubInput("https://github.com/vercel/next.js?tab=readme-ov-file#top")).toBe("vercel/next.js");
        expect(normalizeGitHubInput("github.com/facebook/react/")).toBe("facebook/react");
        expect(normalizeGitHubInput("https://github.com/torvalds/")).toBe("torvalds");
    });

    it("normalizes SSH clone URLs", () => {
        expect(normalizeGitHubInput("git@github.com:facebook/react.git")).toBe("facebook/react");
        expect(normalizeGitHubInput("git@github.com:vercel/next.js")).toBe("vercel/next.js");
    });

    it("normalizes owner/repo shorthand and preserves usernames", () => {
        expect(normalizeGitHubInput("facebook/react/")).toBe("facebook/react");
        expect(normalizeGitHubInput("facebook/react.git")).toBe("facebook/react");
        expect(normalizeGitHubInput("facebook/react?foo=bar")).toBe("facebook/react");
        expect(normalizeGitHubInput("  torvalds  ")).toBe("torvalds");
    });

    it("does not treat spoofed hostnames as github.com URLs", () => {
        const spoofed = "https://evil-github.com/owner/repo";
        expect(normalizeGitHubInput(spoofed)).toBe(spoofed);
    });
});
