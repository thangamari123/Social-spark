const GOOGLE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

const oauthCache = new Map();

export const REQUIRED_FIREBASE_ENV_KEYS = [
  "FIREBASE_PROJECT_ID",
  "FIREBASE_CLIENT_EMAIL",
  "FIREBASE_PRIVATE_KEY",
];

export function getFirebaseAdminEnvStatus(env = {}) {
  return {
    FIREBASE_PROJECT_ID: String(env.FIREBASE_PROJECT_ID || "").trim() ? "PRESENT" : "MISSING",
    FIREBASE_CLIENT_EMAIL: String(env.FIREBASE_CLIENT_EMAIL || "").trim() ? "PRESENT" : "MISSING",
    FIREBASE_PRIVATE_KEY: String(env.FIREBASE_PRIVATE_KEY || "").trim() ? "PRESENT" : "MISSING",
  };
}

export function getMissingFirebaseAdminEnvKeys(env = {}, keys = REQUIRED_FIREBASE_ENV_KEYS) {
  const status = getFirebaseAdminEnvStatus(env);
  return keys.filter((key) => status[key] !== "PRESENT");
}

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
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

function base64UrlEncode(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pkcs8PemToBuffer(pem) {
  const clean = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function verifyAdminIdToken(request, env = {}) {
  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    throw Object.assign(new Error("Missing authentication token."), { status: 401 });
  }

  const token = authHeader.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw Object.assign(new Error("Malformed authentication token."), { status: 401 });
  }

  let header;
  let payload;
  try {
    header = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(parts[1])));
  } catch {
    throw Object.assign(new Error("Malformed authentication token."), { status: 401 });
  }

  if (header.alg !== "RS256" || !header.kid) {
    throw Object.assign(new Error("Unsupported authentication token."), { status: 401 });
  }

  const projectId = String(env.FIREBASE_PROJECT_ID || "").trim();
  if (!projectId) {
    throw Object.assign(
      new Error("Server Firebase Admin credentials are not configured. Missing: FIREBASE_PROJECT_ID."),
      { status: 500 },
    );
  }

  const jwksRes = await fetch(GOOGLE_JWKS_URL);
  if (!jwksRes.ok) {
    throw Object.assign(new Error("Failed to fetch Google JWKS."), { status: 502 });
  }
  const { keys = [] } = await jwksRes.json();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    throw Object.assign(new Error("Unknown token signing key."), { status: 401 });
  }

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    base64UrlToUint8Array(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
  );
  if (!valid) {
    throw Object.assign(new Error("Invalid authentication signature."), { status: 401 });
  }

  const now = Math.floor(Date.now() / 1000);
  if (payload.iss !== `https://securetoken.google.com/${projectId}` || payload.aud !== projectId || payload.exp <= now) {
    throw Object.assign(new Error("Expired or mismatched authentication token."), { status: 401 });
  }
  if (payload.admin !== true) {
    throw Object.assign(new Error("Forbidden: administrator privileges required."), { status: 403 });
  }

  return payload;
}

export async function getGoogleAccessToken(env = {}) {
  const missing = getMissingFirebaseAdminEnvKeys(env);
  if (missing.length > 0) {
    throw Object.assign(
      new Error(
        `Server Firebase Admin credentials are not configured. Missing Cloudflare Pages environment variable(s): ${missing.join(", ")}.`,
      ),
      { status: 500, missingEnv: missing },
    );
  }

  const projectId = String(env.FIREBASE_PROJECT_ID).trim();
  const clientEmail = String(env.FIREBASE_CLIENT_EMAIL).trim();
  const rawKey = String(env.FIREBASE_PRIVATE_KEY).trim();

  const cacheKey = `${projectId}:${clientEmail}`;
  const nowSec = Math.floor(Date.now() / 1000);
  const cached = oauthCache.get(cacheKey);
  if (cached && cached.expiresAt - 120 > nowSec) {
    return cached.token;
  }

  let keyData;
  try {
    const privateKeyPem = rawKey.replace(/^"|"$/g, "").replace(/\\n/g, "\n");
    keyData = pkcs8PemToBuffer(privateKeyPem);
  } catch {
    throw Object.assign(
      new Error("Server FIREBASE_PRIVATE_KEY is malformed and could not be decoded."),
      { status: 500 },
    );
  }

  const signingKey = await crypto.subtle.importKey(
    "pkcs8",
    keyData,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );

  const unsignedJwt = `${header}.${claimSet}`;
  const sigBuffer = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    signingKey,
    new TextEncoder().encode(unsignedJwt),
  );
  const assertion = `${unsignedJwt}.${base64UrlEncode(sigBuffer)}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData.access_token) {
    throw Object.assign(
      new Error("Failed to authenticate with Google Cloud Firestore using server credentials."),
      { status: 502 },
    );
  }

  oauthCache.set(cacheKey, {
    token: tokenData.access_token,
    expiresAt: nowSec + Number(tokenData.expires_in || 3600),
  });
  return tokenData.access_token;
}
