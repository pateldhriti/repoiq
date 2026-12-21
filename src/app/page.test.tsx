import { describe, expect, it, vi } from "vitest";

vi.mock("./HomeClient", () => ({
    default: () => null,
}));

import { metadata } from "./page";
import { getFirstOgImage, getFirstTwitterImageUrl } from "@/test-utils/metadata";

describe("home page metadata", () => {
    it("uses intent-led metadata for repository analysis workflows", () => {
        expect(metadata.title).toBe("GitHub Repository Analysis, Code Review & Security Scanning");
        expect(metadata.description).toContain("Analyze GitHub repositories and developer profiles with Agentic AI");
        expect(metadata.openGraph?.title).toBe("GitHub Repository Analysis, Code Review & Security Scanning | RepoIQ");
        expect(metadata.twitter?.title).toBe("GitHub Repository Analysis, Code Review & Security Scanning | RepoIQ");
        expect(getFirstOgImage(metadata)?.url).toBe("/og/homepage.png");
        expect(getFirstOgImage(metadata)?.width).toBe(1200);
        expect(getFirstOgImage(metadata)?.height).toBe(630);
        expect(getFirstTwitterImageUrl(metadata)).toBe("/og/homepage.png");
        expect(metadata.twitter?.creator).toBe("@_sam2903");
        expect(metadata.twitter?.site).toBe("@_sam2903");
    });
});
