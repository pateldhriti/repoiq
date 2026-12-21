import { describe, expect, it } from "vitest";
import { toSafeBlogImagePath } from "@/lib/blog-image-upload";

describe("toSafeBlogImagePath", () => {
    it("keeps simple image names under blog/", () => {
        expect(toSafeBlogImagePath("cover.png")).toEqual({ pathname: "blog/cover.png", contentType: "image/png" });
    });

    it("normalizes case, spaces and unsafe characters", () => {
        expect(toSafeBlogImagePath("My Cover (final)!.JPG")).toEqual({
            pathname: "blog/my-cover-final.jpg",
            contentType: "image/jpeg",
        });
    });

    it("strips directory traversal", () => {
        expect(toSafeBlogImagePath("../../etc/passwd.png")?.pathname).toBe("blog/passwd.png");
        expect(toSafeBlogImagePath("..\\..\\secret.webp")?.pathname).toBe("blog/secret.webp");
    });

    it("falls back to a default stem when nothing safe is left", () => {
        expect(toSafeBlogImagePath("???.gif")?.pathname).toBe("blog/image.gif");
    });

    it("rejects SVG, non-images and extensionless names", () => {
        expect(toSafeBlogImagePath("logo.svg")).toBeNull();
        expect(toSafeBlogImagePath("script.html")).toBeNull();
        expect(toSafeBlogImagePath("noextension")).toBeNull();
        expect(toSafeBlogImagePath(".png")).toBeNull();
    });
});
