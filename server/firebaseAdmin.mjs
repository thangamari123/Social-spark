import fs from "node:fs";
import path from "node:path";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { loadEnv } from "./env.mjs";

let adminApp = null;
let initAttempted = false;
let initError = null;

function resolveCredential(projectRoot) {
  loadEnv(projectRoot);

  // 1. Prioritize direct environment credentials when all three are configured
  const projectId = (process.env.FIREBASE_PROJECT_ID || "").trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || "").trim();
  const rawPrivateKey = (process.env.FIREBASE_PRIVATE_KEY || "").trim();

  if (projectId && clientEmail && rawPrivateKey) {
    const privateKey = rawPrivateKey.replace(/\\n/g, "\n");
    return {
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      projectId,
      storageBucket: (process.env.FIREBASE_STORAGE_BUCKET || `${projectId}.firebasestorage.app`).trim(),
    };
  }

  // 2. Optional fallback to a service account JSON file path
  const serviceAccountPath = (
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
    ""
  ).trim();

  if (serviceAccountPath && !serviceAccountPath.includes("BEGIN PRIVATE KEY")) {
    const resolved = path.isAbsolute(serviceAccountPath)
      ? serviceAccountPath
      : path.resolve(projectRoot, serviceAccountPath);
    if (!fs.existsSync(resolved)) {
      throw new Error(`Firebase service account file not found at: ${resolved}`);
    }
    const json = JSON.parse(fs.readFileSync(resolved, "utf8"));
    return {
      credential: cert(json),
      projectId: json.project_id,
      storageBucket: (process.env.FIREBASE_STORAGE_BUCKET || `${json.project_id}.firebasestorage.app`).trim(),
    };
  }

  return null;
}

export function initFirebaseAdmin(projectRoot = process.cwd()) {
  if (adminApp) return adminApp;
  if (initAttempted && initError) return null;
  initAttempted = true;

  try {
    if (getApps().length > 0) {
      adminApp = getApp();
      return adminApp;
    }

    const cfg = resolveCredential(projectRoot);
    if (!cfg) {
      initError = new Error(
        "Firebase Admin SDK credentials missing. Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY in .env.",
      );
      return null;
    }

    adminApp = initializeApp({
      credential: cfg.credential,
      projectId: cfg.projectId,
      storageBucket: cfg.storageBucket,
    });
    initError = null;
    return adminApp;
  } catch (error) {
    initError = error instanceof Error ? error : new Error("Failed to initialize Firebase Admin SDK.");
    return null;
  }
}

export function getFirebaseAdminStatus(projectRoot = process.cwd()) {
  const app = initFirebaseAdmin(projectRoot);
  return {
    configured: Boolean(app),
    error: initError ? initError.message : null,
  };
}

export function getAdminAuth(projectRoot = process.cwd()) {
  const app = initFirebaseAdmin(projectRoot);
  if (!app) throw initError || new Error("Firebase Admin SDK not initialized.");
  return getAuth(app);
}

export function getAdminFirestore(projectRoot = process.cwd()) {
  const app = initFirebaseAdmin(projectRoot);
  if (!app) throw initError || new Error("Firebase Admin SDK not initialized.");
  return getFirestore(app);
}

export function getAdminMessaging(projectRoot = process.cwd()) {
  const app = initFirebaseAdmin(projectRoot);
  if (!app) throw initError || new Error("Firebase Admin SDK not initialized.");
  return getMessaging(app);
}

export async function verifyAdminToken(token, projectRoot = process.cwd()) {
  if (!token) {
    throw Object.assign(new Error("Missing authentication token."), { statusCode: 401 });
  }

  const auth = getAdminAuth(projectRoot);
  let decoded;
  try {
    decoded = await auth.verifyIdToken(token, true);
  } catch (err) {
    const code = err?.code || "";
    if (code === "auth/id-token-revoked" || code === "auth/id-token-expired") {
      throw Object.assign(new Error("Your session has expired. Please sign in again."), { statusCode: 401 });
    }
    throw Object.assign(new Error("Invalid authentication token."), { statusCode: 401 });
  }

  if (decoded.admin !== true) {
    throw Object.assign(new Error("Forbidden: administrator privileges required."), { statusCode: 403 });
  }

  try {
    const db = getAdminFirestore(projectRoot);
    const adminSnap = await db.collection("admins").doc(decoded.uid).get();
    if (adminSnap.exists && adminSnap.data()?.isActive === false) {
      throw Object.assign(new Error("Forbidden: administrator account is deactivated."), { statusCode: 403 });
    }
  } catch (err) {
    if (err.statusCode === 403) throw err;
  }

  return decoded;
}

export async function saveLeadAndNotifyFirestore(lead, notification, projectRoot = process.cwd()) {
  const app = initFirebaseAdmin(projectRoot);
  if (!app) return null;

  const db = getAdminFirestore(projectRoot);
  const timestamp = lead.createdAt || new Date().toISOString();

  await db.collection("leads").doc(lead.id).set({
    leadId: lead.id,
    customerName: lead.customerName,
    phone: lead.phone,
    email: lead.email,
    company: lead.company || "",
    service: lead.requestedService,
    serviceSlug: lead.serviceSlug || "",
    message: lead.details,
    formName: lead.formName || "Website Contact Form",
    sourcePage: lead.pageUrl || "",
    status: lead.status || "New",
    adminNotes: lead.notes || "",
    isRead: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  if (notification) {
    await db.collection("notifications").doc(notification.id).set({
      notificationId: notification.id,
      title: "New Website Lead",
      message: `${lead.customerName} requested ${lead.requestedService}`,
      leadId: lead.id,
      customerName: lead.customerName,
      requestedService: lead.requestedService,
      type: "new_lead",
      isRead: false,
      createdAt: timestamp,
    });
  }

  // Send FCM push notifications to registered admin devices
  try {
    const notifSettingsSnap = await db.collection("settings").doc("notifications").get();
    const notifSettings = notifSettingsSnap.exists ? notifSettingsSnap.data() : { pushEnabled: true, notifyOnNewLead: true };
    if (notifSettings.pushEnabled !== false && notifSettings.notifyOnNewLead !== false) {
      await sendFcmToAdminTokens(
        {
          title: "New Website Lead",
          body: `${lead.customerName} — ${lead.requestedService}`,
          url: `/admin/leads?leadId=${encodeURIComponent(lead.id)}`,
          leadId: lead.id,
        },
        projectRoot,
      );
    }
  } catch {
    // Non-fatal if FCM tokens are not registered yet
  }

  return true;
}

export async function sendFcmToAdminTokens({ title, body, url = "/admin/leads", leadId = "" }, projectRoot = process.cwd()) {
  const app = initFirebaseAdmin(projectRoot);
  if (!app) return { sent: 0, failed: 0 };

  const db = getAdminFirestore(projectRoot);
  const tokensSnap = await db.collection("admin_fcm_tokens").get();
  if (tokensSnap.empty) return { sent: 0, failed: 0 };

  const docs = tokensSnap.docs.filter((d) => d.data()?.token);
  if (docs.length === 0) return { sent: 0, failed: 0 };

  const messaging = getAdminMessaging(projectRoot);
  const tokens = docs.map((d) => d.data().token);

  const response = await messaging.sendEachForMulticast({
    tokens,
    notification: { title, body },
    data: { title, body, url, leadId },
    webpush: {
      fcmOptions: { link: url },
    },
  });

  const invalidDeletes = [];
  response.responses.forEach((resp, idx) => {
    if (!resp.success) {
      const code = resp.error?.code || "";
      if (
        code === "messaging/registration-token-not-registered" ||
        code === "messaging/invalid-registration-token"
      ) {
        invalidDeletes.push(docs[idx].ref.delete());
      }
    }
  });
  if (invalidDeletes.length > 0) {
    await Promise.allSettled(invalidDeletes);
  }

  return { sent: response.successCount, failed: response.failureCount };
}
