/** Raster image types accepted for blog images. SVG is excluded because it can carry script. */
const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
};

export const MAX_BLOG_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Reduces a client-supplied filename to a safe `blog/<name>.<ext>` path:
 * strips directories, keeps `[a-z0-9-_]`, and enforces an allowed image extension.
 * Returns null when the extension is not an allowed image type.
 */
export function toSafeBlogImagePath(filename: string): { pathname: string; contentType: string } | null {
  const baseName = filename.split(/[\\/]/).pop() ?? "";
  const dotIndex = baseName.lastIndexOf(".");
  if (dotIndex <= 0) return null;

  const extension = baseName.slice(dotIndex + 1).toLowerCase();
  const contentType = ALLOWED_IMAGE_TYPES[extension];
  if (!contentType) return null;

  const stem = baseName
    .slice(0, dotIndex)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "image";

  return { pathname: `blog/${stem}.${extension}`, contentType };
}

export const ALLOWED_BLOG_IMAGE_EXTENSIONS = Object.keys(ALLOWED_IMAGE_TYPES);
