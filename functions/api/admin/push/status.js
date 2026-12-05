import {
  getFirebaseAdminEnvStatus,
  getGoogleAccessToken,
  getMissingFirebaseAdminEnvKeys,
  jsonResponse,
  verifyAdminIdToken,
} from "../../../_lib/firebaseEdge.js";

function readBooleanField(fields, name, fallback) {
  const val = fields?.[name]?.booleanValue;
  return typeof val === "boolean" ? val : fallback;
}

export async function onRequestGet({ request, env }) {
  try {
    await verifyAdminIdToken(request, env);

    const envStatus = getFirebaseAdminEnvStatus(env);
    const missingEnv = getMissingFirebaseAdminEnvKeys(env);
    const projectId = String(env.FIREBASE_PROJECT_ID || "").trim();

    if (missingEnv.length > 0) {
      return jsonResponse({
        ok: true,
        subscriptionCount: 0,
        settings: null,
        envStatus,
        missingEnv,
        warning: `Missing Cloudflare Pages environment variable(s): ${missingEnv.join(", ")}.`,
      });
    }

    const accessToken = await getGoogleAccessToken(env);
    const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;

    const [tokensRes, settingsRes] = await Promise.all([
      fetch(`${base}/admin_fcm_tokens`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
      fetch(`${base}/settings/notifications`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      }),
    ]);

    const tJson = tokensRes.ok ? await tokensRes.json().catch(() => ({})) : {};
    const docs = Array.isArray(tJson.documents) ? tJson.documents : [];
    const tokens = docs.map((d) => d.fields?.token?.stringValue).filter(Boolean);

    let settings = {
      desktopEnabled: false,
      pushEnabled: false,
      soundEnabled: true,
      notifyOnNewLead: true,
    };

    if (settingsRes.ok) {
      const sJson = await settingsRes.json().catch(() => ({}));
      const fields = sJson.fields || {};
      settings = {
        desktopEnabled: readBooleanField(fields, "desktopEnabled", false),
        pushEnabled: readBooleanField(fields, "pushEnabled", false),
        soundEnabled: readBooleanField(fields, "soundEnabled", true),
        notifyOnNewLead: readBooleanField(fields, "notifyOnNewLead", true),
      };
    }

    return jsonResponse({
      ok: true,
      subscriptionCount: tokens.length,
      settings,
      envStatus,
    });
  } catch (err) {
    return jsonResponse({ error: err?.message || "Unauthorized." }, err?.status || 500);
  }
}

export async function onRequest({ request, env }) {
  if (request.method === "GET") return onRequestGet({ request, env });
  return jsonResponse({ error: "Method Not Allowed." }, 405, { Allow: "GET" });
}
