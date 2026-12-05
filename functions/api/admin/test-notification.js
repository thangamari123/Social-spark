// Authenticated Cloudflare Pages Function for POST /api/admin/test-notification
// Verifies Firebase ID token + admin === true custom claim and dispatches an FCM test push.

const GOOGLE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

let cachedOAuth = { token: "", expiresAt: 0 };

function jsonResponse(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function base64UrlToUint8Array(input) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(normalized + padding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function base64UrlEncode(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pkcs8PemToBuffer(pem) {
  const clean = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function verifyAdminIdToken(request, env) {
  const projectId = String(env.FIREBASE_PROJECT_ID || "").trim();
  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    throw Object.assign(new Error("Missing authentication token."), { status: 401 });
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 3) throw Object.assign(new Error("Malformed token."), { status: 401 });

  const header = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(parts[1])));
  if (header.alg !== "RS256" || !header.kid) throw Object.assign(new Error("Unsupported JWT."), { status: 401 });

  const jwksRes = await fetch(GOOGLE_JWKS_URL);
  if (!jwksRes.ok) throw new Error("Failed to fetch Google JWKS.");
  const { keys = [] } = await jwksRes.json();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) throw Object.assign(new Error("Unknown signing key."), { status: 401 });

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
  if (!valid) throw Object.assign(new Error("Invalid signature."), { status: 401 });

  const now = Math.floor(Date.now() / 1000);
  if (payload.iss !== `https://securetoken.google.com/${projectId}` || payload.aud !== projectId || payload.exp <= now) {
    throw Object.assign(new Error("Expired or mismatched token."), { status: 401 });
  }
  if (payload.admin !== true) {
    throw Object.assign(new Error("Forbidden: administrator privileges required."), { status: 403 });
  }
  return payload;
}

async function getGoogleAccessToken(env) {
  const nowSec = Math.floor(Date.now() / 1000);
  if (cachedOAuth.token && cachedOAuth.expiresAt - 120 > nowSec) return cachedOAuth.token;

  const clientEmail = String(env.FIREBASE_CLIENT_EMAIL || "").trim();
  const rawKey = String(env.FIREBASE_PRIVATE_KEY || "").trim();
  if (!clientEmail || !rawKey) throw new Error("Server Firebase credentials not configured.");

  const keyData = pkcs8PemToBuffer(rawKey.replace(/\\n/g, "\n"));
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
  const unsigned = `${header}.${claimSet}`;
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", signingKey, new TextEncoder().encode(unsigned));
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${base64UrlEncode(sig)}`,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) throw new Error("Failed to get Google access token.");
  cachedOAuth = { token: data.access_token, expiresAt: nowSec + Number(data.expires_in || 3600) };
  return cachedOAuth.token;
}

export async function onRequestPost({ request, env }) {
  try {
    await verifyAdminIdToken(request, env);
    const projectId = String(env.FIREBASE_PROJECT_ID || "").trim();
    const accessToken = await getGoogleAccessToken(env);

    const tokensRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/admin_fcm_tokens`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );
    const tJson = tokensRes.ok ? await tokensRes.json() : {};
    const docs = Array.isArray(tJson.documents) ? tJson.documents : [];
    const tokens = docs.map((d) => d.fields?.token?.stringValue).filter(Boolean);

    let sent = 0;
    let failed = 0;
    if (tokens.length > 0) {
      const fcmEndpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`;
      const results = await Promise.allSettled(
        tokens.map((token) =>
          fetch(fcmEndpoint, {
            method: "POST",
            headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              message: {
                token,
                notification: {
                  title: "Social Spark Test Notification",
                  body: "Lead notifications & FCM push are connected and working.",
                },
                data: {
                  title: "Social Spark Test Notification",
                  body: "Lead notifications & FCM push are connected and working.",
                  url: "/admin/leads",
                },
              },
            }),
          }),
        ),
      );
      for (const r of results) {
        if (r.status === "fulfilled" && r.value.ok) sent += 1;
        else failed += 1;
      }
    }

    return jsonResponse({ ok: true, pushResult: { sent, failed } }, 200);
  } catch (err) {
    return jsonResponse({ error: err.message || "Unauthorized." }, err.status || 500);
  }
}
