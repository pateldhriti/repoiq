import { describe, expect, it } from "vitest";
import { metadata as aboutMetadata } from "./about/page";
import { metadata as faqMetadata } from "./faq/page";
import { metadata as privacyMetadata } from "./privacy/page";
import { metadata as termsMetadata } from "./terms/page";
import { generateMetadata as generateComingSoonMetadata } from "./coming-soon/page";
import { getFirstOgImage, getRobots } from "@/test-utils/metadata";

describe("public information page metadata", () => {
    it("adds branded OG previews to the about page", () => {
        expect(aboutMetadata.title).toBe("About");
        expect(getFirstOgImage(aboutMetadata)?.url).toBe("/og/about.png");
    });

    it("adds branded OG previews to the FAQ page", () => {
        expect(faqMetadata.title).toBe("FAQ");
        expect(getFirstOgImage(faqMetadata)?.url).toBe("/og/faq.png");
    });

    it("adds branded OG previews to privacy and terms pages", () => {
        expect(privacyMetadata.title).toBe("Privacy Policy");
        expect(getFirstOgImage(privacyMetadata)?.url).toBe("/og/privacy.png");

        expect(termsMetadata.title).toBe("Terms of Service");
        expect(getFirstOgImage(termsMetadata)?.url).toBe("/og/terms.png");
    });

    it("builds a dynamic coming soon card for the requested feature", async () => {
        const metadata = await generateComingSoonMetadata({
            searchParams: Promise.resolve({ feature: "security-scanner" }),
        });

        expect(metadata.title).toBe("Security Scanner Coming Soon");
        expect(getRobots(metadata).index).toBe(false);
        expect(getFirstOgImage(metadata)?.url).toBe("/og/coming-soon.png");
    });
});
