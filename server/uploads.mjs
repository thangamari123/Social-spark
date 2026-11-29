import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_TYPES = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const ALLOWED_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function hasValidImageMagic(buffer, ext) {
  if (buffer.length < 12) return false;
  if (ext === ".jpg" || ext === ".jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === ".png") {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (ext === ".webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

/**
 * Parses a multipart/form-data request body in pure Node and returns the first file part.
 */
export async function readUploadedFile(req) {
  const contentType = req.headers["content-type"] || "";
  const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!match) {
    throw new Error("Expected multipart/form-data upload.");
  }
  const boundary = match[1] || match[2];

  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_UPLOAD_BYTES + 65536) {
      const err = new Error("File size exceeds the 5 MB limit.");
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }

  const body = Buffer.concat(chunks);
  const boundaryBuf = Buffer.from(`--${boundary}`);
  const headerSep = Buffer.from("\r\n\r\n");

  let offset = body.indexOf(boundaryBuf);
  while (offset !== -1) {
    const start = offset + boundaryBuf.length;
    if (body.subarray(start, start + 2).toString() === "--") break;
    const headerStart = body[start] === 0x0d && body[start + 1] === 0x0a ? start + 2 : start;
    const headerEnd = body.indexOf(headerSep, headerStart);
    if (headerEnd === -1) break;

    const headersText = body.subarray(headerStart, headerEnd).toString("utf8");
    const nextBoundary = body.indexOf(boundaryBuf, headerEnd + 4);
    if (nextBoundary === -1) break;

    // Strip trailing \r\n before the next boundary.
    const fileDataEnd =
      body[nextBoundary - 2] === 0x0d && body[nextBoundary - 1] === 0x0a ? nextBoundary - 2 : nextBoundary;
    const fileBuffer = body.subarray(headerEnd + 4, fileDataEnd);

    const filenameMatch = headersText.match(/filename="([^"]*)"/i);
    if (filenameMatch) {
      const typeMatch = headersText.match(/content-type:\s*([^\r\n;]+)/i);
      return {
        filename: filenameMatch[1],
        mimeType: (typeMatch ? typeMatch[1] : "").trim().toLowerCase(),
        buffer: fileBuffer,
      };
    }

    offset = nextBoundary;
  }

  const err = new Error("No image file found in upload payload.");
  err.statusCode = 400;
  throw err;
}

export function saveValidatedImage({ filename, mimeType, buffer }, uploadDir) {
  if (!buffer || buffer.length === 0) {
    const err = new Error("Uploaded file is empty.");
    err.statusCode = 400;
    throw err;
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    const err = new Error("Image must be 5 MB or smaller.");
    err.statusCode = 413;
    throw err;
  }

  const rawExt = path.extname(filename || "").toLowerCase();
  const mappedExt = ALLOWED_TYPES[mimeType] || (ALLOWED_EXTS.has(rawExt) ? rawExt : "");
  const ext = mappedExt === ".jpeg" ? ".jpg" : mappedExt;

  if (!ext || (!ALLOWED_TYPES[mimeType] && !ALLOWED_EXTS.has(rawExt))) {
    const err = new Error("Only JPG, JPEG, PNG, and WebP images are allowed.");
    err.statusCode = 400;
    throw err;
  }

  if (!hasValidImageMagic(buffer, ext)) {
    const err = new Error("File contents do not match a valid JPG, PNG, or WebP image.");
    err.statusCode = 400;
    throw err;
  }

  fs.mkdirSync(uploadDir, { recursive: true });
  const safeBase = path
    .basename(filename || "image", rawExt)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "project";

  const storedName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeBase}${ext}`;
  const fullPath = path.join(uploadDir, storedName);
  fs.writeFileSync(fullPath, buffer);

  return {
    url: `/uploads/${storedName}`,
    filename: storedName,
    size: buffer.length,
    mimeType: mimeType || `image/${ext.slice(1)}`,
  };
}
