import { describe, expect, it, vi } from "vitest";

vi.mock("./ChatPageClient", () => ({
    default: () => null,
}));

import { metadata } from "./page";
import { getFirstOgImage, getFirstTwitterImageUrl, getRobots } from "@/test-utils/metadata";

describe("chat metadata", () => {
    it("uses a generic, noindex chat preview card", () => {
        expect(metadata.title).toBe("Chat");
        expect(metadata.description).toContain("Paste a GitHub repository or developer profile");
        expect(getRobots(metadata).index).toBe(false);
        expect(getRobots(metadata).follow).toBe(true);
        expect(getFirstOgImage(metadata)?.url).toBe("/og/homepage.png");
        expect(getFirstTwitterImageUrl(metadata)).toBe("/og/homepage.png");
    });
});
