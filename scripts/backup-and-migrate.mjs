#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import {
  getDb,
  getNotificationSettings,
  getSettings,
  listLeads,
  listNotifications,
  listProjects,
  listServices,
  listTestimonials,
} from "../server/db.mjs";
import { loadEnv } from "../server/env.mjs";
import { getAdminFirestore, getFirebaseAdminStatus } from "../server/firebaseAdmin.mjs";

function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

async function main() {
  const projectRoot = path.resolve(process.cwd());
  loadEnv(projectRoot);
  const backupOnly = process.argv.includes("--backup-only");
  const dbPath = path.join(projectRoot, "server", "data", "cms.db");
  const backupDir = path.join(projectRoot, "backups");

  if (!fs.existsSync(dbPath)) {
    console.error(`[Error] Local SQLite database not found at ${dbPath}`);
    process.exit(1);
  }

  const sqlite = getDb(dbPath);
  const snapshot = {
    exportedAt: new Date().toISOString(),
    source: "server/data/cms.db",
    services: listServices(sqlite),
    projects: listProjects(sqlite),
    testimonials: listTestimonials(sqlite),
    leads: listLeads(sqlite),
    notifications: listNotifications(sqlite).items,
    settings: getSettings(sqlite),
    notificationSettings: getNotificationSettings(sqlite),
  };

  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupFile = path.join(backupDir, `cms-backup-${stamp}.json`);
  fs.writeFileSync(backupFile, JSON.stringify(snapshot, null, 2), "utf8");

  console.log(`[Backup] Saved complete local snapshot to: ${backupFile}`);
  console.log(
    `[Backup Counts] services=${snapshot.services.length}, projects=${snapshot.projects.length}, testimonials=${snapshot.testimonials.length}, leads=${snapshot.leads.length}, notifications=${snapshot.notifications.length}`,
  );

  if (backupOnly) {
    console.log("[Done] --backup-only flag set; skipping Firestore upload.");
    return;
  }

  const fbStatus = getFirebaseAdminStatus(projectRoot);
  if (!fbStatus.configured) {
    console.error(`[Error] ${fbStatus.error}`);
    console.error("Local backup succeeded safely. Configure Firebase Admin credentials in .env to run migration.");
    process.exit(1);
  }

  const firestore = getAdminFirestore(projectRoot);
  const writes = [];

  for (const s of snapshot.services) {
    const docId = s.slug || s.id;
    writes.push({
      ref: firestore.collection("services").doc(docId),
      data: {
        title: s.title,
        slug: s.slug || docId,
        short: s.short || s.description || "",
        description: s.description || s.short || "",
        imageUrl: s.image || "",
        features: Array.isArray(s.deliverables) ? s.deliverables : [],
        icon: s.iconName || "Sparkles",
        ctaText: s.ctaText || "Start a Project",
        ctaLink: s.ctaLink || `/?service=${docId}#contact`,
        displayOrder: Number(s.displayOrder ?? 1),
        isActive: s.enabled !== false,
        createdAt: s.createdAt || snapshot.exportedAt,
        updatedAt: s.updatedAt || snapshot.exportedAt,
      },
    });
  }

  for (const p of snapshot.projects) {
    const docId = p.slug || p.id;
    writes.push({
      ref: firestore.collection("projects").doc(docId),
      data: {
        title: p.title,
        slug: p.slug || docId,
        client: p.client || p.title,
        short: p.short || p.description || "",
        description: p.short || "",
        category: p.category || "Social Media",
        imageUrl: p.image || "",
        projectUrl: p.projectUrl || "",
        size: p.size || "square",
        challenge: p.challenge || "",
        solution: p.solution || "",
        results: Array.isArray(p.results) ? p.results : [],
        displayOrder: Number(p.displayOrder ?? 1),
        isActive: p.enabled !== false,
        createdAt: p.createdAt || snapshot.exportedAt,
        updatedAt: p.updatedAt || snapshot.exportedAt,
      },
    });
  }

  for (const t of snapshot.testimonials) {
    const docId = t.id;
    writes.push({
      ref: firestore.collection("testimonials").doc(docId),
      data: {
        customerName: t.name || "",
        designation: t.role || "",
        companyName: t.company || "",
        title: t.title || "",
        description: t.quote || "",
        youtubeUrl: t.youtubeUrl || "",
        youtubeVideoId: t.youtubeId || "",
        embedUrl: t.embedUrl || "",
        thumbnailUrl: t.thumbnailUrl || t.poster || "",
        video: t.video || "",
        displayOrder: Number(t.displayOrder ?? 1),
        isActive: t.enabled !== false,
        createdAt: t.createdAt || snapshot.exportedAt,
        updatedAt: t.updatedAt || snapshot.exportedAt,
      },
    });
  }

  for (const l of snapshot.leads) {
    const docId = l.id;
    writes.push({
      ref: firestore.collection("leads").doc(docId),
      data: {
        leadId: docId,
        customerName: l.customerName || "",
        phone: l.phone || "",
        email: l.email || "",
        company: l.company || "",
        service: l.requestedService || "",
        serviceSlug: l.serviceSlug || "",
        message: l.details || "",
        formName: l.formName || "Website Contact Form",
        sourcePage: l.pageUrl || "",
        status: l.status || "New",
        adminNotes: l.notes || "",
        isRead: Boolean(l.isRead),
        createdAt: l.createdAt || snapshot.exportedAt,
        updatedAt: l.updatedAt || snapshot.exportedAt,
      },
    });
  }

  for (const n of snapshot.notifications) {
    const docId = n.id;
    writes.push({
      ref: firestore.collection("notifications").doc(docId),
      data: {
        notificationId: docId,
        title: "New Website Lead",
        message: n.message || `${n.customerName} requested ${n.requestedService}`,
        leadId: n.leadId || "",
        customerName: n.customerName || "",
        requestedService: n.requestedService || "",
        type: "new_lead",
        isRead: Boolean(n.isRead),
        createdAt: n.createdAt || snapshot.exportedAt,
      },
    });
  }

  writes.push({
    ref: firestore.collection("settings").doc("site"),
    data: { ...snapshot.settings, updatedAt: snapshot.exportedAt },
  });
  writes.push({
    ref: firestore.collection("settings").doc("notifications"),
    data: { ...snapshot.notificationSettings, updatedAt: snapshot.exportedAt },
  });

  // Firestore batch limit is 500 writes per batch
  for (const chunk of chunkArray(writes, 400)) {
    const batch = firestore.batch();
    for (const op of chunk) {
      batch.set(op.ref, op.data, { merge: true });
    }
    await batch.commit();
  }

  console.log(`[Firestore] Successfully migrated/merged ${writes.length} documents without duplicates.`);
}

main().catch((err) => {
  console.error("[Migration Failed]", err.message || err);
  process.exit(1);
});
