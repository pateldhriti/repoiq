import type { Metadata } from "next";

/**
 * Helpers for asserting on Next.js `Metadata` in tests.
 *
 * Next types many metadata fields as unions (`string | Robots`, `OGImage | OGImage[]`, ...),
 * so indexing them directly does not type-check. These helpers normalize the shapes the
 * app actually produces, keeping assertions short and `tsc --noEmit` clean.
 */

export interface NormalizedImage {
    url?: string;
    width?: number | string;
    height?: number | string;
    alt?: string;
}

type ImageInput = string | URL | { url: string | URL; width?: number | string; height?: number | string; alt?: string };

function toArray<T>(value: T | T[] | null | undefined): T[] {
    if (value === undefined || value === null) return [];
    return Array.isArray(value) ? value : [value];
}

function normalizeImage(image: ImageInput): NormalizedImage {
    if (typeof image === "string") return { url: image };
    if (image instanceof URL) return { url: image.toString() };
    return {
        url: String(image.url),
        width: image.width,
        height: image.height,
        alt: image.alt,
    };
}

/** First Open Graph image, normalized to `{ url, width, height, alt }`. */
export function getFirstOgImage(metadata: Metadata): NormalizedImage | undefined {
    const images = toArray(metadata.openGraph?.images as ImageInput | ImageInput[] | undefined);
    return images[0] ? normalizeImage(images[0]) : undefined;
}

/** URL of the first Twitter card image. */
export function getFirstTwitterImageUrl(metadata: Metadata): string | undefined {
    const images = toArray(metadata.twitter?.images as ImageInput | ImageInput[] | undefined);
    return images[0] ? normalizeImage(images[0]).url : undefined;
}

/** Robots directives as an object (an empty object when unset or given as a raw string). */
export function getRobots(metadata: Metadata): { index?: boolean; follow?: boolean } {
    const robots = metadata.robots;
    return robots && typeof robots === "object" ? robots : {};
}

/** Open Graph fields that only exist on specific `og:type` variants (e.g. article timestamps). */
export function getOpenGraphFields(metadata: Metadata): {
    type?: string;
    publishedTime?: string;
    modifiedTime?: string;
} {
    return (metadata.openGraph ?? {}) as { type?: string; publishedTime?: string; modifiedTime?: string };
}
