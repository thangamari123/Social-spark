import fs from "node:fs";
import path from "node:path";
import {
  createLead,
  createProject,
  createService,
  createTestimonial,
  deleteLead,
  deleteProject,
  deletePushSubscription,
  deleteService,
  deleteTestimonial,
  exportLeadsCsv,
  getDashboardSummary,
  getDb,
  getLead,
  getLeadStats,
  getNotificationSettings,
  getPublicContent,
  getSettings,
  listLeads,
  listNotifications,
  listProjects,
  listPushSubscriptions,
  listServices,
  listTestimonials,
  markAllNotificationsRead,
  markNotificationRead,
  reorderItems,
  savePushSubscription,
  updateLead,
  updateNotificationSettings,
  updateProject,
  updateService,
  updateSettings,
  updateTestimonial,
} from "./db.mjs";
import { readUploadedFile, saveValidatedImage } from "./uploads.mjs";
import { addSseClient, broadcastSseEvent } from "./realtime.mjs";
import { getVapidKeys, sendWebPushNotification } from "./webPush.mjs";
import { loadEnv } from "./env.mjs";
import {
  getFirebaseAdminStatus,
  saveLeadAndNotifyFirestore,
  sendFcmToAdminTokens,
  verifyAdminToken,
} from "./firebaseAdmin.mjs";

const LEAD_RATE_WINDOW_MS = 15 * 60 * 1000;
const LEAD_RATE_MAX = 15;
const leadRateMap = new Map();

function checkLeadRateLimit(req) {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = (typeof forwarded === "string" ? forwarded.split(",")[0].trim() : req.socket?.remoteAddress) || "unknown";
  const now = Date.now();
  const entry = leadRateMap.get(ip);

  if (!entry || now - entry.windowStart > LEAD_RATE_WINDOW_MS) {
    leadRateMap.set(ip, { windowStart: now, count: 1 });
    return;
  }

  entry.count += 1;
  if (entry.count > LEAD_RATE_MAX) {
    throw Object.assign(new Error("Too many enquiries submitted. Please wait a few minutes and try again."), {
      statusCode: 429,
    });
  }
}

const MIME_BY_EXT = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) {
      throw Object.assign(new Error("Request payload too large."), { statusCode: 413 });
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw Object.assign(new Error("Invalid JSON body."), { statusCode: 400 });
  }
}

/**
 * Production authentication gate for all /api/admin/* endpoints.
 * Verifies the Firebase ID token and ensures the user has the trusted `admin: true` custom claim.
 */
async function requireAdminAuth(req, res, url, projectRoot) {
  const status = getFirebaseAdminStatus(projectRoot);
  if (!status.configured) {
    sendJson(res, 503, {
      error: "Firebase Admin authentication is not configured on the server. Check your .env credentials.",
    });
    return null;
  }

  const authHeader = req.headers.authorization || "";
  let token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token && url.pathname === "/api/admin/events") {
    token = url.searchParams.get("token") || "";
  }

  try {
    return await verifyAdminToken(token, projectRoot);
  } catch (err) {
    sendJson(res, err.statusCode || 401, { error: err.message || "Unauthorized." });
    return null;
  }
}

export function createCmsHandler({ projectRoot }) {
  loadEnv(projectRoot);
  const dbPath = path.join(projectRoot, "server", "data", "cms.db");
  const uploadDir = path.join(projectRoot, "public", "uploads");

  async function dispatchPushToSubscribers(db, payloadObj) {
    const notifSettings = getNotificationSettings(db);
    if (!notifSettings.pushEnabled) return { sent: 0, failed: 0 };

    const subscriptions = listPushSubscriptions(db);
    if (!subscriptions.length) return { sent: 0, failed: 0 };

    const vapid = getVapidKeys(projectRoot);
    let sent = 0;
    let failed = 0;

    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          const result = await sendWebPushNotification(sub, payloadObj, vapid);
          if (result.ok) {
            sent += 1;
          } else {
            failed += 1;
            if (result.expired) {
              deletePushSubscription(db, sub.endpoint);
            }
          }
        } catch {
          failed += 1;
        }
      }),
    );
    return { sent, failed };
  }

  return async function handleCmsRequest(req, res) {
    const url = new URL(req.url || "/", "http://localhost");
    const pathname = url.pathname;

    // Serve uploaded files directly so newly uploaded images work immediately in dev/preview/prod.
    if (pathname.startsWith("/uploads/") && req.method === "GET") {
      const safeRel = path.basename(decodeURIComponent(pathname));
      const target = path.join(uploadDir, safeRel);
      if (fs.existsSync(target) && fs.statSync(target).isFile()) {
        const ext = path.extname(target).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_BY_EXT[ext] || "application/octet-stream",
          "Cache-Control": "public, max-age=31536000",
        });
        fs.createReadStream(target).pipe(res);
        return true;
      }
      return false;
    }

    if (!pathname.startsWith("/api/")) return false;

    const db = getDb(dbPath);

    try {
      if (req.method === "GET" && pathname === "/api/health") {
        sendJson(res, 200, { ok: true });
        return true;
      }

      if (req.method === "GET" && pathname === "/api/content") {
        sendJson(res, 200, getPublicContent(db));
        return true;
      }

      // --- Public Lead Submission (rate-limited, write-only; never exposes existing leads) ---
      if (req.method === "POST" && pathname === "/api/leads") {
        checkLeadRateLimit(req);
        const body = await readJsonBody(req);
        const created = createLead(db, body);

        // Persist to Cloud Firestore & send FCM push if Firebase Admin SDK is configured
        saveLeadAndNotifyFirestore(created.lead, created.notification, projectRoot).catch(() => {});

        broadcastSseEvent("new-lead", {
          lead: created.lead,
          notification: created.notification,
          unreadCount: created.unreadCount,
          leadCounts: created.leadCounts,
        });

        const notifSettings = getNotificationSettings(db);
        if (notifSettings.pushEnabled && notifSettings.notifyOnNewLead) {
          dispatchPushToSubscribers(db, {
            title: "New Website Lead",
            body: `${created.lead.name} — ${created.lead.service}`,
            url: `/admin/leads?leadId=${encodeURIComponent(created.lead.id)}`,
            leadId: created.lead.id,
          }).catch(() => {});
        }

        sendJson(res, 201, {
          success: true,
          leadId: created.lead.id,
          createdAt: created.lead.createdAt,
        });
        return true;
      }

      if (pathname.startsWith("/api/admin/")) {
        const adminUser = await requireAdminAuth(req, res, url, projectRoot);
        if (!adminUser) return true;
      }

      // --- Real-Time SSE Stream ---
      if (req.method === "GET" && pathname === "/api/admin/events") {
        const remove = addSseClient(res);
        req.on("close", remove);
        return true;
      }

      // --- Leads Management ---
      if (req.method === "GET" && pathname === "/api/admin/leads") {
        const filters = {
          search: url.searchParams.get("search") || "",
          status: url.searchParams.get("status") || "",
          service: url.searchParams.get("service") || "",
          date: url.searchParams.get("date") || "",
        };
        const items = listLeads(db, filters);
        const stats = getLeadStats(db);
        sendJson(res, 200, { items, ...stats });
        return true;
      }
      if (req.method === "GET" && pathname === "/api/admin/leads/export") {
        const filters = {
          search: url.searchParams.get("search") || "",
          status: url.searchParams.get("status") || "",
          service: url.searchParams.get("service") || "",
          date: url.searchParams.get("date") || "",
        };
        const csv = exportLeadsCsv(db, filters);
        res.writeHead(200, {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="social-spark-leads.csv"',
          "Cache-Control": "no-store",
        });
        res.end(csv);
        return true;
      }
      const leadMatch = pathname.match(/^\/api\/admin\/leads\/([^/]+)$/);
      if (leadMatch) {
        const id = decodeURIComponent(leadMatch[1]);
        if (req.method === "GET") {
          sendJson(res, 200, { item: getLead(db, id) });
          return true;
        }
        if (req.method === "PATCH") {
          const body = await readJsonBody(req);
          const updated = updateLead(db, id, body);
          const stats = getLeadStats(db);
          broadcastSseEvent("lead-updated", { lead: updated, leadCounts: stats.counts });
          sendJson(res, 200, { item: updated, leadCounts: stats.counts });
          return true;
        }
        if (req.method === "DELETE") {
          const result = deleteLead(db, id);
          const stats = getLeadStats(db);
          const notifData = listNotifications(db);
          broadcastSseEvent("lead-deleted", { id, leadCounts: stats.counts, unreadCount: notifData.unreadCount });
          sendJson(res, 200, { ...result, leadCounts: stats.counts });
          return true;
        }
      }

      // --- Notifications ---
      if (req.method === "GET" && pathname === "/api/admin/notifications") {
        sendJson(res, 200, listNotifications(db));
        return true;
      }
      if (req.method === "PATCH" && pathname === "/api/admin/notifications/read-all") {
        const data = markAllNotificationsRead(db);
        broadcastSseEvent("notifications-read", { unreadCount: data.unreadCount });
        sendJson(res, 200, data);
        return true;
      }
      const notifReadMatch = pathname.match(/^\/api\/admin\/notifications\/([^/]+)\/read$/);
      if (notifReadMatch && req.method === "PATCH") {
        const id = decodeURIComponent(notifReadMatch[1]);
        const data = markNotificationRead(db, id);
        broadcastSseEvent("notifications-read", { unreadCount: data.unreadCount });
        sendJson(res, 200, data);
        return true;
      }

      // --- Notification Settings & Web Push ---
      if (req.method === "GET" && pathname === "/api/admin/notification-settings") {
        sendJson(res, 200, { settings: getNotificationSettings(db) });
        return true;
      }
      if (req.method === "PUT" && pathname === "/api/admin/notification-settings") {
        const body = await readJsonBody(req);
        sendJson(res, 200, { settings: updateNotificationSettings(db, body) });
        return true;
      }
      if (req.method === "GET" && pathname === "/api/admin/push/vapid-key") {
        const { publicKey } = getVapidKeys(projectRoot);
        sendJson(res, 200, { publicKey });
        return true;
      }
      if (req.method === "GET" && pathname === "/api/admin/push/status") {
        const subs = listPushSubscriptions(db);
        sendJson(res, 200, { subscriptionCount: subs.length });
        return true;
      }
      if (req.method === "POST" && pathname === "/api/admin/push/subscribe") {
        const body = await readJsonBody(req);
        const result = savePushSubscription(db, {
          endpoint: body.endpoint,
          keys: body.keys,
          userAgent: req.headers["user-agent"] || "",
        });
        updateNotificationSettings(db, { pushEnabled: true });
        sendJson(res, 201, result);
        return true;
      }
      if (req.method === "POST" && pathname === "/api/admin/push/unsubscribe") {
        const body = await readJsonBody(req);
        const result = deletePushSubscription(db, body.endpoint);
        updateNotificationSettings(db, { pushEnabled: false });
        sendJson(res, 200, result);
        return true;
      }
      if (req.method === "POST" && pathname === "/api/admin/notifications/test") {
        const [pushResult, fcmResult] = await Promise.all([
          dispatchPushToSubscribers(db, {
            title: "Social Spark Test Notification",
            body: "Lead notifications are connected and working.",
            url: "/admin/leads",
            leadId: "",
          }),
          sendFcmToAdminTokens(
            {
              title: "Social Spark Test Notification",
              body: "Lead notifications are connected and working.",
              url: "/admin/leads",
              leadId: "",
            },
            projectRoot,
          ),
        ]);
        broadcastSseEvent("test-notification", {
          title: "Social Spark Test Notification",
          body: "Real-time & desktop notifications are active.",
          time: new Date().toISOString(),
        });
        sendJson(res, 200, { ok: true, pushResult, fcmResult });
        return true;
      }

      if (req.method === "GET" && pathname === "/api/admin/dashboard") {
        sendJson(res, 200, getDashboardSummary(db));
        return true;
      }

      // --- Image Upload ---
      if (req.method === "POST" && pathname === "/api/admin/upload") {
        const file = await readUploadedFile(req);
        const saved = saveValidatedImage(file, uploadDir);
        sendJson(res, 201, saved);
        return true;
      }

      // --- Services ---
      if (req.method === "GET" && pathname === "/api/admin/services") {
        sendJson(res, 200, { items: listServices(db) });
        return true;
      }
      if (req.method === "POST" && pathname === "/api/admin/services") {
        const body = await readJsonBody(req);
        sendJson(res, 201, { item: createService(db, body) });
        return true;
      }
      if (req.method === "PATCH" && pathname === "/api/admin/services/reorder") {
        const body = await readJsonBody(req);
        reorderItems(db, "services", body.orderedIds);
        sendJson(res, 200, { items: listServices(db) });
        return true;
      }
      const serviceMatch = pathname.match(/^\/api\/admin\/services\/([^/]+)$/);
      if (serviceMatch) {
        const id = decodeURIComponent(serviceMatch[1]);
        if (req.method === "PUT") {
          const body = await readJsonBody(req);
          sendJson(res, 200, { item: updateService(db, id, body) });
          return true;
        }
        if (req.method === "DELETE") {
          sendJson(res, 200, deleteService(db, id));
          return true;
        }
      }

      // --- Projects / Our Work ---
      if (req.method === "GET" && pathname === "/api/admin/projects") {
        sendJson(res, 200, { items: listProjects(db) });
        return true;
      }
      if (req.method === "POST" && pathname === "/api/admin/projects") {
        const body = await readJsonBody(req);
        sendJson(res, 201, { item: createProject(db, body) });
        return true;
      }
      if (req.method === "PATCH" && pathname === "/api/admin/projects/reorder") {
        const body = await readJsonBody(req);
        reorderItems(db, "projects", body.orderedIds);
        sendJson(res, 200, { items: listProjects(db) });
        return true;
      }
      const projectMatch = pathname.match(/^\/api\/admin\/projects\/([^/]+)$/);
      if (projectMatch) {
        const id = decodeURIComponent(projectMatch[1]);
        if (req.method === "PUT") {
          const body = await readJsonBody(req);
          sendJson(res, 200, { item: updateProject(db, id, body) });
          return true;
        }
        if (req.method === "DELETE") {
          sendJson(res, 200, deleteProject(db, id));
          return true;
        }
      }

      // --- Testimonials ---
      if (req.method === "GET" && pathname === "/api/admin/testimonials") {
        sendJson(res, 200, { items: listTestimonials(db) });
        return true;
      }
      if (req.method === "POST" && pathname === "/api/admin/testimonials") {
        const body = await readJsonBody(req);
        sendJson(res, 201, { item: createTestimonial(db, body) });
        return true;
      }
      if (req.method === "PATCH" && pathname === "/api/admin/testimonials/reorder") {
        const body = await readJsonBody(req);
        reorderItems(db, "testimonials", body.orderedIds);
        sendJson(res, 200, { items: listTestimonials(db) });
        return true;
      }
      const testimonialMatch = pathname.match(/^\/api\/admin\/testimonials\/([^/]+)$/);
      if (testimonialMatch) {
        const id = decodeURIComponent(testimonialMatch[1]);
        if (req.method === "PUT") {
          const body = await readJsonBody(req);
          sendJson(res, 200, { item: updateTestimonial(db, id, body) });
          return true;
        }
        if (req.method === "DELETE") {
          sendJson(res, 200, deleteTestimonial(db, id));
          return true;
        }
      }

      // --- Website Settings ---
      if (req.method === "GET" && pathname === "/api/admin/settings") {
        sendJson(res, 200, { settings: getSettings(db) });
        return true;
      }
      if (req.method === "PUT" && pathname === "/api/admin/settings") {
        const body = await readJsonBody(req);
        sendJson(res, 200, { settings: updateSettings(db, body) });
        return true;
      }

      sendJson(res, 404, { error: "API endpoint not found." });
      return true;
    } catch (error) {
      const status = error.statusCode || 500;
      sendJson(res, status, { error: error.message || "Internal server error." });
      return true;
    }
  };
}
