// Protect /api/admin/* endpoints on Cloudflare Pages against unauthenticated access.
// Admin CMS reads/writes run through authenticated Cloud Firestore & R2 Worker APIs.

export async function onRequest({ request }) {
  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Missing authentication token." }), {
      status: 401,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  return new Response(
    JSON.stringify({
      error: "Admin CMS operations are served via authenticated Cloud Firestore and the R2 Media Worker.",
    }),
    {
      status: 403,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    },
  );
}
