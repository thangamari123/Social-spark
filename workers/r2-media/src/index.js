const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const ALLOWED_FOLDERS = new Set(["services", "projects", "testimonials", "website"]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

function parseAllowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = parseAllowedOrigins(env);
  const allowOrigin = allowed.length === 0 ? "*" : allowed.includes(origin) ? origin : allowed[0];

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function jsonResponse(data, status, request, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(request, env),
    },
  });
}

function base64UrlToUint8Array(input) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(normalized + padding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJwtPart(segment) {
  const bytes = base64UrlToUint8Array(segment);
  return JSON.parse(new TextDecoder().decode(bytes));
}

function pemToDer(pem) {
  const body = pem
    .replace(/-----BEGIN CERTIFICATE-----/g, "")
    .replace(/-----END CERTIFICATE-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Extract SubjectPublicKeyInfo (SPKI) from an X.509 DER certificate for Web Crypto RSA-PKCS1-v1.5 verification
function extractSpkiFromX509Cert(certBuffer) {
  const bytes = new Uint8Array(certBuffer);
  let offset = 0;

  function readLength() {
    let len = bytes[offset++];
    if (len & 0x80) {
      const count = len & 0x7f;
      len = 0;
      for (let i = 0; i < count; i += 1) {
        len = (len << 8) | bytes[offset++];
      }
    }
    return len;
  }

  function skipElement() {
    offset += 1; // tag
    const len = readLength();
    offset += len;
  }

  // Outer Certificate SEQUENCE
  offset += 1;
  readLength();
  // tbsCertificate SEQUENCE
  offset += 1;
  readLength();
  // Optional version [0] EXPLICIT
  if (bytes[offset] === 0xa0) skipElement();
  skipElement(); // serialNumber
  skipElement(); // signature algorithm
  skipElement(); // issuer
  skipElement(); // validity
  skipElement(); // subject

  // subjectPublicKeyInfo SEQUENCE
  const spkiStart = offset;
  offset += 1;
  const spkiLen = readLength();
  const spkiEnd = offset + spkiLen;
  return certBuffer.slice(spkiStart, spkiEnd);
}

async function getGooglePublicCerts() {
  const cache = caches.default;
  const cacheReq = new Request(GOOGLE_CERTS_URL);
  let res = await cache.match(cacheReq);
  if (!res) {
    res = await fetch(GOOGLE_CERTS_URL);
    if (!res.ok) throw new Error("Failed to fetch Google public certificates.");
    const clone = res.clone();
    await cache.put(cacheReq, clone);
  }
  return res.json();
}

async function verifyFirebaseAdminToken(request, env) {
  const projectId = String(env.FIREBASE_PROJECT_ID || "").trim();
  if (!projectId) {
    throw Object.assign(new Error("Worker FIREBASE_PROJECT_ID is not configured."), { status: 500 });
  }

  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    throw Object.assign(new Error("Missing Bearer authentication token."), { status: 401 });
  }

  const token = authHeader.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw Object.assign(new Error("Malformed authentication token."), { status: 401 });
  }

  let header;
  let payload;
  try {
    header = decodeJwtPart(parts[0]);
    payload = decodeJwtPart(parts[1]);
  } catch {
    throw Object.assign(new Error("Invalid JWT encoding."), { status: 401 });
  }

  if (header.alg !== "RS256" || !header.kid) {
    throw Object.assign(new Error("Unsupported JWT algorithm or missing key ID."), { status: 401 });
  }

  const certs = await getGooglePublicCerts();
  const pem = certs[header.kid];
  if (!pem) {
    throw Object.assign(new Error("Unknown token signing key."), { status: 401 });
  }

  const spki = extractSpkiFromX509Cert(pemToDer(pem));
  const cryptoKey = await crypto.subtle.importKey(
    "spki",
    spki,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );

  const signedData = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = base64UrlToUint8Array(parts[2]);
  const validSig = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, signature, signedData);
  if (!validSig) {
    throw Object.assign(new Error("Invalid token signature."), { status: 401 });
  }

  const now = Math.floor(Date.now() / 1000);
  if (payload.iss !== `https://securetoken.google.com/${projectId}` || payload.aud !== projectId) {
    throw Object.assign(new Error("Invalid token issuer or audience."), { status: 401 });
  }
  if (!payload.sub || typeof payload.exp !== "number" || payload.exp <= now) {
    throw Object.assign(new Error("Authentication token has expired."), { status: 401 });
  }
  if (typeof payload.iat === "number" && payload.iat > now + 60) {
    throw Object.assign(new Error("Invalid token issued-at timestamp."), { status: 401 });
  }

  if (payload.admin !== true) {
    throw Object.assign(new Error("Forbidden: administrator custom claim required."), { status: 403 });
  }

  return payload;
}

function hasValidImageMagicBytes(bytes, mimeType) {
  if (bytes.length < 12) return false;
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (mimeType === "image/webp") {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

function extForMime(mimeType) {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  return "jpg";
}

function sanitizeKey(rawKey) {
  const cleaned = String(rawKey || "")
    .replace(/^\/+/, "")
    .replace(/\.\./g, "");
  const [folder, ...rest] = cleaned.split("/");
  if (!ALLOWED_FOLDERS.has(folder) || rest.length === 0) return "";
  const filename = rest.join("/").replace(/[^a-zA-Z0-9._-]+/g, "-");
  return `${folder}/${filename}`;
}

function extractKeyFromInput(input, env) {
  const raw = String(input || "").trim();
  if (!raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    try {
      const parsed = new URL(raw);
      const customBase = String(env.PUBLIC_ASSETS_BASE_URL || "").trim().replace(/\/+$/, "");
      if (customBase && raw.startsWith(customBase)) {
        return sanitizeKey(parsed.pathname);
      }
      if (parsed.pathname.startsWith("/assets/")) {
        return sanitizeKey(parsed.pathname.slice("/assets/".length));
      }
      return sanitizeKey(parsed.pathname);
    } catch {
      return "";
    }
  }
  return sanitizeKey(raw);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    if (request.method === "GET" && pathname === "/health") {
      return jsonResponse({ ok: true, bucket: "social-spark-assets" }, 200, request, env);
    }

    // Public read only for published image folders (never lists bucket contents)
    if (request.method === "GET" && pathname.startsWith("/assets/")) {
      const key = sanitizeKey(decodeURIComponent(pathname.slice("/assets/".length)));
      if (!key) {
        return jsonResponse({ error: "Invalid asset path." }, 400, request, env);
      }
      const object = await env.ASSETS.get(key);
      if (!object) {
        return jsonResponse({ error: "Asset not found." }, 404, request, env);
      }
      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set("ETag", object.httpEtag);
      headers.set("Cache-Control", headers.get("Cache-Control") || "public, max-age=31536000, immutable");
      headers.set("X-Content-Type-Options", "nosniff");
      for (const [k, v] of Object.entries(corsHeaders(request, env))) {
        headers.set(k, v);
      }
      return new Response(object.body, { status: 200, headers });
    }

    // Authenticated Admin Upload -> POST /upload
    if (request.method === "POST" && pathname === "/upload") {
      let adminUser;
      try {
        adminUser = await verifyFirebaseAdminToken(request, env);
      } catch (err) {
        return jsonResponse({ error: err.message }, err.status || 401, request, env);
      }

      const contentTypeHeader = request.headers.get("Content-Type") || "";
      if (!contentTypeHeader.includes("multipart/form-data")) {
        return jsonResponse({ error: "Expected multipart/form-data upload." }, 400, request, env);
      }

      const formData = await request.formData();
      const file = formData.get("file") || formData.get("image");
      if (!file || typeof file === "string") {
        return jsonResponse({ error: "No image file provided." }, 400, request, env);
      }

      const mimeType = String(file.type || "").toLowerCase();
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        return jsonResponse({ error: "Only JPG, JPEG, PNG, and WebP images are supported." }, 400, request, env);
      }
      if (file.size <= 0) {
        return jsonResponse({ error: "Uploaded file is empty." }, 400, request, env);
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return jsonResponse({ error: "Image file size must be 5 MB or smaller." }, 413, request, env);
      }

      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      if (!hasValidImageMagicBytes(bytes, mimeType)) {
        return jsonResponse({ error: "File contents do not match a valid JPG, PNG, or WebP image." }, 400, request, env);
      }

      const requestedFolder = String(formData.get("folder") || "projects").trim().toLowerCase();
      const folder = ALLOWED_FOLDERS.has(requestedFolder) ? requestedFolder : "projects";
      const baseName = String(file.name || "image")
        .replace(/\.[^.]+$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48);
      const unique = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
      const key = `${folder}/${unique}-${baseName || "asset"}.${extForMime(mimeType)}`;

      await env.ASSETS.put(key, buffer, {
        httpMetadata: {
          contentType: mimeType === "image/jpg" ? "image/jpeg" : mimeType,
          cacheControl: "public, max-age=31536000, immutable",
        },
        customMetadata: {
          uploadedBy: adminUser.uid || adminUser.sub || "",
          uploadedAt: new Date().toISOString(),
        },
      });

      const customBase = String(env.PUBLIC_ASSETS_BASE_URL || "").trim().replace(/\/+$/, "");
      const publicUrl = customBase ? `${customBase}/${key}` : `${url.origin}/assets/${key}`;

      return jsonResponse(
        {
          url: publicUrl,
          key,
          path: key,
          size: file.size,
          mimeType,
        },
        201,
        request,
        env,
      );
    }

    // Authenticated Admin Delete -> DELETE /delete or DELETE /assets/<key>
    if (request.method === "DELETE" && (pathname === "/delete" || pathname.startsWith("/assets/"))) {
      try {
        await verifyFirebaseAdminToken(request, env);
      } catch (err) {
        return jsonResponse({ error: err.message }, err.status || 401, request, env);
      }

      let rawTarget = pathname.startsWith("/assets/")
        ? decodeURIComponent(pathname.slice("/assets/".length))
        : url.searchParams.get("key") || "";

      if (!rawTarget) {
        try {
          const body = await request.json();
          rawTarget = body?.key || body?.url || "";
        } catch {
          rawTarget = "";
        }
      }

      const key = extractKeyFromInput(rawTarget, env);
      if (!key) {
        return jsonResponse({ error: "Valid asset key or URL is required." }, 400, request, env);
      }

      await env.ASSETS.delete(key);
      return jsonResponse({ deleted: true, key }, 200, request, env);
    }

    return jsonResponse({ error: "Not found." }, 404, request, env);
  },
};
