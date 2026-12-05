const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX = 15;
const rateMap = new Map();

let cachedOAuth = { token: "", expiresAt: 0 };

function parseAllowedOrigins(env) {
  const raw =
    env.ALLOWED_ORIGINS ||
    "https://socialspark.digital,https://www.socialspark.digital,http://localhost:5173,http://localhost:4173";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = parseAllowedOrigins(env);
  const allowOrigin = !origin ? "*" : allowed.includes(origin) ? origin : allowed[0];

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function jsonResponse(data, status, request, env, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(request, env),
      ...extraHeaders,
    },
  });
}

function sanitizeText(value, maxLength = 2000) {
  return String(value ?? "")
    .replace(/\u0000/g, "")
    .trim()
    .slice(0, maxLength);
}

function generateLeadId() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const bytes = new Uint8Array(2);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `LEAD-${datePart}-${rand}`;
}

function checkRateLimit(request) {
  const ip =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown";
  const now = Date.now();
  const entry = rateMap.get(ip);

  if (!entry || now - entry.windowStart > RATE_WINDOW_MS) {
    rateMap.set(ip, { windowStart: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= RATE_MAX;
}

function base64UrlEncode(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemToPkcs8ArrayBuffer(pem) {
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

async function getGoogleAccessToken(env) {
  const nowSec = Math.floor(Date.now() / 1000);
  if (cachedOAuth.token && cachedOAuth.expiresAt - 120 > nowSec) {
    return cachedOAuth.token;
  }

  const projectId = String(env.FIREBASE_PROJECT_ID || "").trim();
  const clientEmail = String(env.FIREBASE_CLIENT_EMAIL || "").trim();
  const rawKey = String(env.FIREBASE_PRIVATE_KEY || "").trim();

  if (!projectId || !clientEmail || !rawKey) {
    throw new Error("Server Firebase Admin credentials are not configured.");
  }

  const privateKeyPem = rawKey.replace(/\\n/g, "\n");
  const keyData = pemToPkcs8ArrayBuffer(privateKeyPem);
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
    throw new Error("Failed to authenticate with Google Cloud Firestore.");
  }

  cachedOAuth = {
    token: tokenData.access_token,
    expiresAt: nowSec + Number(tokenData.expires_in || 3600),
  };
  return cachedOAuth.token;
}

function toFirestoreFields(obj) {
  const fields = {};
  for (const [key, val] of Object.entries(obj)) {
    if (typeof val === "boolean") {
      fields[key] = { booleanValue: val };
    } else if (typeof val === "number" && Number.isInteger(val)) {
      fields[key] = { integerValue: String(val) };
    } else {
      fields[key] = { stringValue: String(val ?? "") };
    }
  }
  return { fields };
}

async function createFirestoreDoc(projectId, accessToken, collection, docId, data) {
  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/${encodeURIComponent(collection)}?documentId=${encodeURIComponent(docId)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(toFirestoreFields(data)),
  });
  return res;
}

async function dispatchFcmNotifications(projectId, accessToken, lead) {
  try {
    const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
    const [settingsRes, tokensRes] = await Promise.all([
      fetch(`${base}/settings/notifications`, { headers: { Authorization: `Bearer ${accessToken}` } }),
      fetch(`${base}/admin_fcm_tokens`, { headers: { Authorization: `Bearer ${accessToken}` } }),
    ]);

    if (settingsRes.ok) {
      const sJson = await settingsRes.json();
      const pushEnabled = sJson.fields?.pushEnabled?.booleanValue;
      const notifyOnNewLead = sJson.fields?.notifyOnNewLead?.booleanValue;
      if (pushEnabled === false || notifyOnNewLead === false) return;
    }

    if (!tokensRes.ok) return;
    const tJson = await tokensRes.json();
    const docs = Array.isArray(tJson.documents) ? tJson.documents : [];
    const tokens = docs.map((d) => d.fields?.token?.stringValue).filter(Boolean);
    if (tokens.length === 0) return;

    const fcmEndpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/messages:send`;
    await Promise.allSettled(
      tokens.map((token) =>
        fetch(fcmEndpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: {
              token,
              notification: {
                title: "New Website Lead",
                body: `${lead.customerName} — ${lead.service}`,
              },
              data: {
                title: "New Website Lead",
                body: `${lead.customerName} — ${lead.service}`,
                url: `/admin/leads?leadId=${encodeURIComponent(lead.leadId)}`,
                leadId: lead.leadId,
              },
            },
          }),
        }),
      ),
    );
  } catch {
    // Non-fatal if FCM dispatch encounters an error
  }
}

export async function onRequestOptions({ request, env }) {
  return new Response(null, { status: 204, headers: corsHeaders(request, env) });
}

export async function onRequestPost({ request, env }) {
  try {
    if (!checkRateLimit(request)) {
      return jsonResponse(
        { error: "Too many enquiries submitted. Please wait a few minutes and try again." },
        429,
        request,
        env,
      );
    }

    let input;
    try {
      input = await request.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body." }, 400, request, env);
    }

    const name = sanitizeText(input?.name, 120);
    const email = sanitizeText(input?.email, 160);
    const phone = sanitizeText(input?.phone, 40);
    const company = sanitizeText(input?.company, 160);
    const service = sanitizeText(input?.service, 160);
    const serviceSlug = sanitizeText(input?.serviceSlug, 120);
    const details = sanitizeText(input?.details ?? input?.message, 4000);
    const formName = sanitizeText(input?.formName || "Website Contact Form", 120) || "Website Contact Form";
    const pageUrl = sanitizeText(input?.pageUrl || input?.sourcePage, 500);

    if (name.length < 2) {
      return jsonResponse({ error: "Please enter your full name (at least 2 characters)." }, 400, request, env);
    }
    if (!EMAIL_PATTERN.test(email)) {
      return jsonResponse({ error: "Please enter a valid email address." }, 400, request, env);
    }
    const compactPhone = phone.replace(/[\s()-]/g, "");
    if (!/^\+?\d{10,15}$/.test(compactPhone)) {
      return jsonResponse({ error: "Please enter a valid phone number (10-15 digits)." }, 400, request, env);
    }
    if (!service) {
      return jsonResponse({ error: "Please choose the service you are interested in." }, 400, request, env);
    }
    if (details.length < 10) {
      return jsonResponse(
        { error: "Please include more details about your enquiry (at least 10 characters)." },
        400,
        request,
        env,
      );
    }

    const projectId = String(env.FIREBASE_PROJECT_ID || "").trim();
    const accessToken = await getGoogleAccessToken(env);
    const timestamp = new Date().toISOString();

    let leadId = generateLeadId();
    let leadRecord = {
      leadId,
      customerName: name,
      phone,
      email,
      company,
      service,
      serviceSlug,
      message: details,
      formName,
      sourcePage: pageUrl,
      status: "New",
      adminNotes: "",
      isRead: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    let leadRes = await createFirestoreDoc(projectId, accessToken, "leads", leadId, leadRecord);
    if (leadRes.status === 409) {
      leadId = generateLeadId();
      leadRecord = { ...leadRecord, leadId };
      leadRes = await createFirestoreDoc(projectId, accessToken, "leads", leadId, leadRecord);
    }

    if (!leadRes.ok) {
      const errBody = await leadRes.text().catch(() => "");
      throw new Error(`Could not save enquiry to Firestore (${leadRes.status}). ${errBody}`.trim());
    }

    const notificationId = crypto.randomUUID();
    const notificationRecord = {
      notificationId,
      title: "New Website Lead",
      message: `${name} enquired about ${service}`,
      leadId,
      customerName: name,
      requestedService: service,
      type: "new_lead",
      isRead: false,
      createdAt: timestamp,
    };

    await createFirestoreDoc(projectId, accessToken, "notifications", notificationId, notificationRecord).catch(
      () => {},
    );
    await dispatchFcmNotifications(projectId, accessToken, leadRecord);

    return jsonResponse(
      {
        success: true,
        leadId,
        createdAt: timestamp,
      },
      201,
      request,
      env,
    );
  } catch (error) {
    return jsonResponse(
      { error: error?.message || "Could not submit your enquiry right now. Please try again." },
      500,
      request,
      env,
    );
  }
}

// Protect leads from public GET/PUT/PATCH/DELETE requests
export async function onRequest({ request, env }) {
  if (request.method === "OPTIONS") return onRequestOptions({ request, env });
  if (request.method === "POST") return onRequestPost({ request, env });
  return jsonResponse({ error: "Method Not Allowed." }, 405, request, env, { Allow: "POST, OPTIONS" });
}
