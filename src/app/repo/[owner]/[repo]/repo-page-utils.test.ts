import { describe, expect, it } from "vitest";
import { normalizeReadmeForPreview } from "./repo-page-utils";

describe("normalizeReadmeForPreview", () => {
    it("returns an empty string for nullish input", () => {
        expect(normalizeReadmeForPreview(null)).toBe("");
        expect(normalizeReadmeForPreview(undefined)).toBe("");
    });

    it("moves badges that appear inline with the h1 to the next paragraph", () => {
        const readme = "# RepoIQ [![build](https://img.shields.io/badge/build-passing-brightgreen)]\ntext";
        const normalized = normalizeReadmeForPreview(readme);

        expect(normalized).toContain("# RepoIQ\n\n[![build]");
    });

    it("keeps markdown unchanged when there is no inline badge pattern", () => {
        const readme = "# RepoIQ\n\nSome plain description.";
        expect(normalizeReadmeForPreview(readme)).toBe(readme);
    });
});
