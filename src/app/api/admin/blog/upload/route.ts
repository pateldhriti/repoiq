import { put } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { auth } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin-auth";
import { ALLOWED_BLOG_IMAGE_EXTENSIONS, MAX_BLOG_IMAGE_BYTES, toSafeBlogImagePath } from "@/lib/blog-image-upload";

export async function POST(request: Request): Promise<NextResponse> {
  const session = await auth();

  // Security check: Only admins can upload blog images
  if (!isAdminUser(session)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filename = searchParams.get('filename');

  if (!filename) {
    return NextResponse.json({ error: "Filename is required" }, { status: 400 });
  }

  const target = toSafeBlogImagePath(filename);
  if (!target) {
    return NextResponse.json(
      { error: `Unsupported file type. Allowed: ${ALLOWED_BLOG_IMAGE_EXTENSIONS.join(", ")}` },
      { status: 415 }
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_BLOG_IMAGE_BYTES) {
    return NextResponse.json({ error: "Image is larger than 10 MB" }, { status: 413 });
  }

  if (!request.body) {
    return NextResponse.json({ error: "No file content provided" }, { status: 400 });
  }

  try {
    // Content-Length can be absent or wrong, so verify the actual size too.
    const data = await request.arrayBuffer();
    if (data.byteLength === 0) {
      return NextResponse.json({ error: "No file content provided" }, { status: 400 });
    }
    if (data.byteLength > MAX_BLOG_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image is larger than 10 MB" }, { status: 413 });
    }

    const blob = await put(target.pathname, data, {
      access: 'public',
      contentType: target.contentType,
      // Avoid clobbering (or failing on) an existing image with the same name.
      addRandomSuffix: true,
    });

    return NextResponse.json(blob);
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
