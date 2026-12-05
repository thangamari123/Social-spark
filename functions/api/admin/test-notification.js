// Authenticated Cloudflare Pages Function for POST /api/admin/test-notification
// Verifies Firebase ID token + admin === true custom claim and dispatches an FCM test push.

import { getGoogleAccessToken, jsonResponse, verifyAdminIdToken } from "../../_lib/firebaseEdge.js";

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
