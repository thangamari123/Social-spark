import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getFirebaseApp } from "./config";
import { deleteMediaImageByUrl } from "../services/r2Media";
import { parseYouTubeUrl } from "../utils/youtube";

let dbInstance = null;

export function getFirebaseDb() {
  if (!dbInstance) {
    dbInstance = getFirestore(getFirebaseApp());
  }
  return dbInstance;
}

function nowIso() {
  return new Date().toISOString();
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toIso(val) {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (typeof val?.toDate === "function") return val.toDate().toISOString();
  return String(val);
}

// --- Mappers between Firestore schema (Phase 4) and existing UI fields ---

export function mapServiceDoc(snap) {
  const data = snap.data() || {};
  const imageUrl = data.imageUrl || data.image || "";
  const features = Array.isArray(data.features)
    ? data.features
    : Array.isArray(data.deliverables)
      ? data.deliverables
      : [];
  const iconName = data.icon || data.iconName || "Sparkles";
  const isActive = data.isActive !== undefined ? Boolean(data.isActive) : data.enabled !== false;

  return {
    id: snap.id,
    slug: data.slug || snap.id,
    title: data.title || "",
    iconName,
    icon: iconName,
    image: imageUrl,
    imageUrl,
    short: data.short || data.description || "",
    description: data.description || data.short || "",
    deliverables: features,
    features,
    ctaText: data.ctaText || "Start a Project",
    ctaLink: data.ctaLink || `/?service=${data.slug || snap.id}#contact`,
    displayOrder: Number(data.displayOrder ?? 1),
    enabled: isActive,
    isActive,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export function mapProjectDoc(snap) {
  const data = snap.data() || {};
  const imageUrl = data.imageUrl || data.image || "";
  const isActive = data.isActive !== undefined ? Boolean(data.isActive) : data.enabled !== false;
  const results = Array.isArray(data.results) ? data.results : [];

  return {
    id: snap.id,
    slug: data.slug || snap.id,
    client: data.client || data.title || "",
    category: data.category || "Social Media",
    title: data.title || "",
    short: data.short || data.description || "",
    description: data.description || data.short || "",
    image: imageUrl,
    imageUrl,
    projectUrl: data.projectUrl || "",
    size: data.size || "square",
    challenge: data.challenge || "",
    solution: data.solution || "",
    results,
    displayOrder: Number(data.displayOrder ?? 1),
    enabled: isActive,
    isActive,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export function mapTestimonialDoc(snap) {
  const data = snap.data() || {};
  const customerName = data.customerName || data.name || "";
  const designation = data.designation || data.role || "";
  const companyName = data.companyName || data.company || "";
  const description = data.description || data.quote || "";
  const youtubeVideoId = data.youtubeVideoId || data.youtubeId || "";
  const thumbnailUrl = data.thumbnailUrl || data.poster || "";
  const isActive = data.isActive !== undefined ? Boolean(data.isActive) : data.enabled !== false;

  return {
    id: snap.id,
    name: customerName,
    customerName,
    role: designation,
    designation,
    company: companyName,
    companyName,
    title: data.title || "",
    quote: description,
    description,
    youtubeUrl: data.youtubeUrl || "",
    youtubeId: youtubeVideoId,
    youtubeVideoId,
    embedUrl: data.embedUrl || (youtubeVideoId ? `https://www.youtube.com/embed/${youtubeVideoId}?rel=0` : ""),
    thumbnailUrl,
    poster: thumbnailUrl,
    video: data.video || "",
    displayOrder: Number(data.displayOrder ?? 1),
    enabled: isActive,
    isActive,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export function mapLeadDoc(snap) {
  const data = snap.data() || {};
  const leadId = data.leadId || snap.id;
  const customerName = data.customerName || data.name || "";
  const service = data.service || data.requestedService || "";
  const message = data.message || data.details || "";
  const adminNotes = data.adminNotes ?? data.notes ?? "";
  const sourcePage = data.sourcePage || data.pageUrl || "";

  return {
    id: leadId,
    leadId,
    customerName,
    name: customerName,
    phone: data.phone || "",
    email: data.email || "",
    company: data.company || "",
    requestedService: service,
    service,
    serviceSlug: data.serviceSlug || "",
    details: message,
    message,
    extraFields: data.extraFields || {},
    formName: data.formName || "Website Contact Form",
    pageUrl: sourcePage,
    sourcePage,
    status: data.status || "New",
    notes: adminNotes,
    adminNotes,
    isRead: Boolean(data.isRead),
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export function mapNotificationDoc(snap) {
  const data = snap.data() || {};
  return {
    id: snap.id,
    notificationId: data.notificationId || snap.id,
    title: data.title || "New Website Lead",
    message: data.message || "",
    leadId: data.leadId || "",
    customerName: data.customerName || "",
    requestedService: data.requestedService || "",
    type: data.type || "new_lead",
    isRead: Boolean(data.isRead),
    createdAt: toIso(data.createdAt),
  };
}

// --- Admin Record Verification ---

export async function syncAdminLoginMetadata(user) {
  if (!user) return null;
  const db = getFirebaseDb();
  const refDoc = doc(db, "admins", user.uid);
  try {
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      return null;
    }
    const adminData = snap.data();
    if (adminData.isActive === false) {
      throw new Error("This administrator account is currently deactivated.");
    }
    await updateDoc(refDoc, { lastLoginAt: nowIso() });
    return { ...adminData, lastLoginAt: nowIso() };
  } catch (err) {
    if (err?.message?.includes("deactivated")) throw err;
    return null;
  }
}

// --- Public Content Read (active items only) ---

export async function fetchFirestorePublicContent() {
  const db = getFirebaseDb();
  // Query only single-field `isActive == true` and sort by `displayOrder` client-side
  // so public reads never fail with `failed-precondition` if composite indexes are not deployed.
  const sortByOrder = (a, b) => Number(a.displayOrder ?? 1) - Number(b.displayOrder ?? 1);
  const [servicesSnap, projectsSnap, testimonialsSnap, settingsSnap] = await Promise.all([
    getDocs(query(collection(db, "services"), where("isActive", "==", true))),
    getDocs(query(collection(db, "projects"), where("isActive", "==", true))),
    getDocs(query(collection(db, "testimonials"), where("isActive", "==", true))),
    getDoc(doc(db, "settings", "site")),
  ]);

  return {
    services: servicesSnap.docs.map(mapServiceDoc).sort(sortByOrder),
    projects: projectsSnap.docs.map(mapProjectDoc).sort(sortByOrder),
    testimonials: testimonialsSnap.docs.map(mapTestimonialDoc).sort(sortByOrder),
    settings: settingsSnap.exists() ? settingsSnap.data() : {},
  };
}

// --- Admin Services CRUD ---

export async function listFirestoreServices() {
  const db = getFirebaseDb();
  const snap = await getDocs(query(collection(db, "services"), orderBy("displayOrder", "asc")));
  return snap.docs.map(mapServiceDoc);
}

export async function createFirestoreService(payload) {
  const db = getFirebaseDb();
  const title = String(payload.title || "").trim();
  const slug = slugify(payload.slug || title) || `service-${Date.now()}`;
  const existing = await getDoc(doc(db, "services", slug));
  const docId = existing.exists() ? `${slug}-${Date.now().toString(36)}` : slug;
  const timestamp = nowIso();
  const features = Array.isArray(payload.deliverables || payload.features)
    ? (payload.deliverables || payload.features).map((d) => String(d).trim()).filter(Boolean)
    : [];
  const imageUrl = String(payload.image || payload.imageUrl || "").trim();
  const icon = payload.iconName || payload.icon || "Sparkles";

  const record = {
    title,
    slug: docId,
    short: String(payload.short || payload.description || "").trim(),
    description: String(payload.description || payload.short || "").trim(),
    imageUrl,
    features,
    icon,
    ctaText: String(payload.ctaText || "Start a Project").trim(),
    ctaLink: String(payload.ctaLink || `/?service=${docId}#contact`).trim(),
    displayOrder: Number(payload.displayOrder ?? 1),
    isActive: payload.enabled !== false && payload.isActive !== false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await setDoc(doc(db, "services", docId), record);
  const createdSnap = await getDoc(doc(db, "services", docId));
  return mapServiceDoc(createdSnap);
}

export async function updateFirestoreService(id, payload) {
  const db = getFirebaseDb();
  const refDoc = doc(db, "services", id);
  const currentSnap = await getDoc(refDoc);
  if (!currentSnap.exists()) throw new Error("Service not found.");
  const current = mapServiceDoc(currentSnap);

  const nextImageUrl =
    payload.image !== undefined || payload.imageUrl !== undefined
      ? String(payload.image ?? payload.imageUrl ?? "").trim()
      : current.imageUrl;

  if (current.imageUrl && nextImageUrl !== current.imageUrl) {
    await deleteMediaImageByUrl(current.imageUrl);
  }

  const features = Array.isArray(payload.deliverables || payload.features)
    ? (payload.deliverables || payload.features).map((d) => String(d).trim()).filter(Boolean)
    : current.features;

  const updates = {
    title: payload.title !== undefined ? String(payload.title).trim() : current.title,
    slug: payload.slug !== undefined ? slugify(payload.slug) || current.slug : current.slug,
    short: payload.short !== undefined ? String(payload.short).trim() : current.short,
    description: payload.description !== undefined ? String(payload.description).trim() : current.description,
    imageUrl: nextImageUrl,
    features,
    icon: payload.iconName || payload.icon || current.iconName,
    ctaText: payload.ctaText !== undefined ? String(payload.ctaText).trim() : current.ctaText,
    ctaLink: payload.ctaLink !== undefined ? String(payload.ctaLink).trim() : current.ctaLink,
    displayOrder: payload.displayOrder !== undefined ? Number(payload.displayOrder) : current.displayOrder,
    isActive:
      payload.enabled !== undefined
        ? Boolean(payload.enabled)
        : payload.isActive !== undefined
          ? Boolean(payload.isActive)
          : current.isActive,
    updatedAt: nowIso(),
  };

  await updateDoc(refDoc, updates);
  const updatedSnap = await getDoc(refDoc);
  return mapServiceDoc(updatedSnap);
}

export async function deleteFirestoreService(id) {
  const db = getFirebaseDb();
  const refDoc = doc(db, "services", id);
  const snap = await getDoc(refDoc);
  if (snap.exists()) {
    const data = snap.data();
    if (data?.imageUrl) await deleteMediaImageByUrl(data.imageUrl);
    await deleteDoc(refDoc);
  }
  return { deleted: true, id };
}

// --- Admin Projects / Our Work CRUD ---

export async function listFirestoreProjects() {
  const db = getFirebaseDb();
  const snap = await getDocs(query(collection(db, "projects"), orderBy("displayOrder", "asc")));
  return snap.docs.map(mapProjectDoc);
}

export async function createFirestoreProject(payload) {
  const db = getFirebaseDb();
  const title = String(payload.title || "").trim();
  const slug = slugify(payload.slug || `${payload.client || ""}-${title}`) || `project-${Date.now()}`;
  const existing = await getDoc(doc(db, "projects", slug));
  const docId = existing.exists() ? `${slug}-${Date.now().toString(36)}` : slug;
  const timestamp = nowIso();
  const imageUrl = String(payload.image || payload.imageUrl || "").trim();
  const results = Array.isArray(payload.results)
    ? payload.results.map((r) => String(r).trim()).filter(Boolean)
    : [];

  const record = {
    title,
    slug: docId,
    client: String(payload.client || title).trim(),
    category: String(payload.category || "Social Media").trim(),
    short: String(payload.short || payload.description || "").trim(),
    description: String(payload.description || payload.short || "").trim(),
    imageUrl,
    projectUrl: String(payload.projectUrl || "").trim(),
    size: String(payload.size || "square").trim(),
    challenge: String(payload.challenge || "").trim(),
    solution: String(payload.solution || "").trim(),
    results,
    displayOrder: Number(payload.displayOrder ?? 1),
    isActive: payload.enabled !== false && payload.isActive !== false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await setDoc(doc(db, "projects", docId), record);
  const createdSnap = await getDoc(doc(db, "projects", docId));
  return mapProjectDoc(createdSnap);
}

export async function updateFirestoreProject(id, payload) {
  const db = getFirebaseDb();
  const refDoc = doc(db, "projects", id);
  const currentSnap = await getDoc(refDoc);
  if (!currentSnap.exists()) throw new Error("Project not found.");
  const current = mapProjectDoc(currentSnap);

  const nextImageUrl =
    payload.image !== undefined || payload.imageUrl !== undefined
      ? String(payload.image ?? payload.imageUrl ?? "").trim()
      : current.imageUrl;

  if (current.imageUrl && nextImageUrl !== current.imageUrl) {
    await deleteMediaImageByUrl(current.imageUrl);
  }

  const results = Array.isArray(payload.results)
    ? payload.results.map((r) => String(r).trim()).filter(Boolean)
    : current.results;

  const updates = {
    title: payload.title !== undefined ? String(payload.title).trim() : current.title,
    slug: payload.slug !== undefined ? slugify(payload.slug) || current.slug : current.slug,
    client: payload.client !== undefined ? String(payload.client).trim() : current.client,
    category: payload.category !== undefined ? String(payload.category).trim() : current.category,
    short: payload.short !== undefined ? String(payload.short).trim() : current.short,
    description: payload.description !== undefined ? String(payload.description).trim() : current.description,
    imageUrl: nextImageUrl,
    projectUrl: payload.projectUrl !== undefined ? String(payload.projectUrl).trim() : current.projectUrl,
    size: payload.size !== undefined ? String(payload.size).trim() : current.size,
    challenge: payload.challenge !== undefined ? String(payload.challenge).trim() : current.challenge,
    solution: payload.solution !== undefined ? String(payload.solution).trim() : current.solution,
    results,
    displayOrder: payload.displayOrder !== undefined ? Number(payload.displayOrder) : current.displayOrder,
    isActive:
      payload.enabled !== undefined
        ? Boolean(payload.enabled)
        : payload.isActive !== undefined
          ? Boolean(payload.isActive)
          : current.isActive,
    updatedAt: nowIso(),
  };

  await updateDoc(refDoc, updates);
  const updatedSnap = await getDoc(refDoc);
  return mapProjectDoc(updatedSnap);
}

export async function deleteFirestoreProject(id) {
  const db = getFirebaseDb();
  const refDoc = doc(db, "projects", id);
  const snap = await getDoc(refDoc);
  if (snap.exists()) {
    const data = snap.data();
    if (data?.imageUrl) await deleteMediaImageByUrl(data.imageUrl);
    await deleteDoc(refDoc);
  }
  return { deleted: true, id };
}

// --- Admin Testimonials CRUD ---

export async function listFirestoreTestimonials() {
  const db = getFirebaseDb();
  const snap = await getDocs(query(collection(db, "testimonials"), orderBy("displayOrder", "asc")));
  return snap.docs.map(mapTestimonialDoc);
}

export async function createFirestoreTestimonial(payload) {
  const db = getFirebaseDb();
  const docId = `testimonial-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const timestamp = nowIso();
  const parsed = payload.youtubeUrl ? parseYouTubeUrl(payload.youtubeUrl) : null;
  const youtubeVideoId = parsed?.videoId || payload.youtubeVideoId || payload.youtubeId || "";
  const embedUrl = parsed?.embedUrl || payload.embedUrl || "";
  const thumbnailUrl = parsed?.thumbnailUrl || payload.thumbnailUrl || payload.poster || "";

  const record = {
    customerName: String(payload.name || payload.customerName || "").trim(),
    designation: String(payload.role || payload.designation || "").trim(),
    companyName: String(payload.company || payload.companyName || "").trim(),
    title: String(payload.title || "").trim(),
    description: String(payload.quote || payload.description || "").trim(),
    youtubeUrl: String(payload.youtubeUrl || "").trim(),
    youtubeVideoId,
    embedUrl,
    thumbnailUrl,
    video: String(payload.video || "").trim(),
    displayOrder: Number(payload.displayOrder ?? 1),
    isActive: payload.enabled !== false && payload.isActive !== false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await setDoc(doc(db, "testimonials", docId), record);
  const createdSnap = await getDoc(doc(db, "testimonials", docId));
  return mapTestimonialDoc(createdSnap);
}

export async function updateFirestoreTestimonial(id, payload) {
  const db = getFirebaseDb();
  const refDoc = doc(db, "testimonials", id);
  const currentSnap = await getDoc(refDoc);
  if (!currentSnap.exists()) throw new Error("Testimonial not found.");
  const current = mapTestimonialDoc(currentSnap);

  const nextYoutubeUrl = payload.youtubeUrl !== undefined ? String(payload.youtubeUrl).trim() : current.youtubeUrl;
  const parsed = nextYoutubeUrl ? parseYouTubeUrl(nextYoutubeUrl) : null;

  const updates = {
    customerName:
      payload.name !== undefined || payload.customerName !== undefined
        ? String(payload.name ?? payload.customerName ?? "").trim()
        : current.customerName,
    designation:
      payload.role !== undefined || payload.designation !== undefined
        ? String(payload.role ?? payload.designation ?? "").trim()
        : current.designation,
    companyName:
      payload.company !== undefined || payload.companyName !== undefined
        ? String(payload.company ?? payload.companyName ?? "").trim()
        : current.companyName,
    title: payload.title !== undefined ? String(payload.title).trim() : current.title,
    description:
      payload.quote !== undefined || payload.description !== undefined
        ? String(payload.quote ?? payload.description ?? "").trim()
        : current.description,
    youtubeUrl: nextYoutubeUrl,
    youtubeVideoId: parsed?.videoId ?? (nextYoutubeUrl ? current.youtubeVideoId : ""),
    embedUrl: parsed?.embedUrl ?? (nextYoutubeUrl ? current.embedUrl : ""),
    thumbnailUrl: parsed?.thumbnailUrl ?? (payload.thumbnailUrl ?? current.thumbnailUrl),
    displayOrder: payload.displayOrder !== undefined ? Number(payload.displayOrder) : current.displayOrder,
    isActive:
      payload.enabled !== undefined
        ? Boolean(payload.enabled)
        : payload.isActive !== undefined
          ? Boolean(payload.isActive)
          : current.isActive,
    updatedAt: nowIso(),
  };

  await updateDoc(refDoc, updates);
  const updatedSnap = await getDoc(refDoc);
  return mapTestimonialDoc(updatedSnap);
}

export async function deleteFirestoreTestimonial(id) {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "testimonials", id));
  return { deleted: true, id };
}

export async function reorderFirestoreCollection(collectionName, orderedIds) {
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) return;
  const db = getFirebaseDb();
  const batch = writeBatch(db);
  const timestamp = nowIso();
  orderedIds.forEach((id, index) => {
    batch.update(doc(db, collectionName, id), {
      displayOrder: index + 1,
      updatedAt: timestamp,
    });
  });
  await batch.commit();
}

// --- Settings ---

export async function getFirestoreSettings() {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, "settings", "site"));
  return snap.exists() ? snap.data() : {};
}

export async function updateFirestoreSettings(payload) {
  const db = getFirebaseDb();
  const refDoc = doc(db, "settings", "site");
  const snap = await getDoc(refDoc);
  const current = snap.exists() ? snap.data() : {};
  const next = {
    ...current,
    ...payload,
    socials: { ...(current.socials || {}), ...(payload.socials || {}) },
    seo: { ...(current.seo || {}), ...(payload.seo || {}) },
    updatedAt: nowIso(),
  };
  await setDoc(refDoc, next, { merge: true });
  return next;
}

export async function getFirestoreNotificationSettings() {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, "settings", "notifications"));
  return snap.exists()
    ? snap.data()
    : {
        desktopEnabled: false,
        pushEnabled: false,
        soundEnabled: true,
        notifyOnNewLead: true,
      };
}

export async function updateFirestoreNotificationSettings(payload) {
  const db = getFirebaseDb();
  const refDoc = doc(db, "settings", "notifications");
  const current = await getFirestoreNotificationSettings();
  const next = {
    ...current,
    ...payload,
    updatedAt: nowIso(),
  };
  await setDoc(refDoc, next, { merge: true });
  return next;
}

// --- Leads Management & Real-time Listeners ---

export function filterLeadsList(items, filters = {}) {
  const q = String(filters.search || "").trim().toLowerCase();
  const status = filters.status && filters.status !== "All" ? filters.status : "";
  const service = filters.service && filters.service !== "All" ? filters.service : "";
  const dateFilter = filters.date && filters.date !== "all" ? filters.date : "";

  const now = Date.now();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  return items.filter((lead) => {
    if (status && lead.status !== status) return false;
    if (service && lead.requestedService !== service) return false;

    if (dateFilter) {
      const createdMs = new Date(lead.createdAt).getTime();
      if (dateFilter === "today" && createdMs < todayStart.getTime()) return false;
      else if (dateFilter === "7d" && createdMs < now - 7 * 86400000) return false;
      else if (dateFilter === "30d" && createdMs < now - 30 * 86400000) return false;
      else if (/^\d{4}-\d{2}-\d{2}$/.test(dateFilter) && !lead.createdAt.startsWith(dateFilter)) return false;
    }

    if (q) {
      const haystack = [lead.id, lead.customerName, lead.phone, lead.email, lead.requestedService, lead.company]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

export function computeLeadStats(items) {
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const counts = {
    total: items.length,
    newCount: 0,
    contactedCount: 0,
    interestedCount: 0,
    convertedCount: 0,
    notInterestedCount: 0,
    todayCount: 0,
    unreadCount: 0,
  };
  const serviceSet = new Set();

  for (const item of items) {
    if (item.status === "New") counts.newCount += 1;
    else if (item.status === "Contacted") counts.contactedCount += 1;
    else if (item.status === "Interested") counts.interestedCount += 1;
    else if (item.status === "Converted") counts.convertedCount += 1;
    else if (item.status === "Not Interested") counts.notInterestedCount += 1;

    if (item.createdAt?.startsWith(todayPrefix)) counts.todayCount += 1;
    if (!item.isRead) counts.unreadCount += 1;
    if (item.requestedService) serviceSet.add(item.requestedService);
  }

  return {
    counts,
    servicesUsed: Array.from(serviceSet).sort(),
  };
}

export async function listFirestoreLeads(filters = {}) {
  const db = getFirebaseDb();
  const snap = await getDocs(query(collection(db, "leads"), orderBy("createdAt", "desc")));
  const allLeads = snap.docs.map(mapLeadDoc);
  const stats = computeLeadStats(allLeads);
  return {
    items: filterLeadsList(allLeads, filters),
    ...stats,
  };
}

export async function getFirestoreLead(id) {
  const db = getFirebaseDb();
  const snap = await getDoc(doc(db, "leads", id));
  if (!snap.exists()) throw new Error("Lead not found.");
  return mapLeadDoc(snap);
}

export async function updateFirestoreLead(id, payload) {
  const db = getFirebaseDb();
  const refDoc = doc(db, "leads", id);
  const snap = await getDoc(refDoc);
  if (!snap.exists()) throw new Error("Lead not found.");

  const updates = { updatedAt: nowIso() };
  if (payload.status !== undefined) updates.status = payload.status;
  if (payload.notes !== undefined || payload.adminNotes !== undefined) {
    updates.adminNotes = String(payload.notes ?? payload.adminNotes ?? "");
  }
  if (payload.isRead !== undefined) updates.isRead = Boolean(payload.isRead);

  await updateDoc(refDoc, updates);
  const updatedSnap = await getDoc(refDoc);
  return mapLeadDoc(updatedSnap);
}

export async function deleteFirestoreLead(id) {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "leads", id));
  // Clean up any associated notifications for that lead
  const notifSnap = await getDocs(query(collection(db, "notifications"), where("leadId", "==", id)));
  if (!notifSnap.empty) {
    const batch = writeBatch(db);
    notifSnap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  return { deleted: true, id };
}

export function subscribeFirestoreLeads(onUpdate, onError) {
  const db = getFirebaseDb();
  const q = query(collection(db, "leads"), orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map(mapLeadDoc);
      const stats = computeLeadStats(items);
      onUpdate({ items, ...stats, snapshot });
    },
    (error) => onError?.(error),
  );
}

// --- Notifications & FCM Tokens ---

export async function listFirestoreNotifications() {
  const db = getFirebaseDb();
  const snap = await getDocs(query(collection(db, "notifications"), orderBy("createdAt", "desc"), limit(50)));
  const items = snap.docs.map(mapNotificationDoc);
  const unreadCount = items.filter((n) => !n.isRead).length;
  return { items, unreadCount };
}

export async function markFirestoreNotificationRead(id) {
  const db = getFirebaseDb();
  await updateDoc(doc(db, "notifications", id), { isRead: true });
  return listFirestoreNotifications();
}

export async function markAllFirestoreNotificationsRead() {
  const db = getFirebaseDb();
  const snap = await getDocs(query(collection(db, "notifications"), where("isRead", "==", false)));
  if (!snap.empty) {
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.update(d.ref, { isRead: true }));
    await batch.commit();
  }
  return listFirestoreNotifications();
}

export function subscribeFirestoreNotifications(onUpdate, onError) {
  const db = getFirebaseDb();
  const q = query(collection(db, "notifications"), orderBy("createdAt", "desc"), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map(mapNotificationDoc);
      const unreadCount = items.filter((n) => !n.isRead).length;
      onUpdate({ items, unreadCount, snapshot });
    },
    (error) => onError?.(error),
  );
}

export async function saveAdminFcmToken(token, uid) {
  if (!token) return;
  const db = getFirebaseDb();
  const id = btoa(token).replace(/[^a-zA-Z0-9]/g, "").slice(0, 40);
  await setDoc(
    doc(db, "admin_fcm_tokens", id),
    {
      token,
      uid: uid || "",
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
      updatedAt: nowIso(),
    },
    { merge: true },
  );
}

export async function removeAdminFcmToken(token) {
  if (!token) return;
  const db = getFirebaseDb();
  const id = btoa(token).replace(/[^a-zA-Z0-9]/g, "").slice(0, 40);
  await deleteDoc(doc(db, "admin_fcm_tokens", id));
}

export async function countAdminFcmTokens() {
  const db = getFirebaseDb();
  const snap = await getDocs(collection(db, "admin_fcm_tokens"));
  return snap.size;
}

export async function fetchFirestoreDashboardSummary() {
  const [services, projects, testimonials, leadsRes, notifRes] = await Promise.all([
    listFirestoreServices(),
    listFirestoreProjects(),
    listFirestoreTestimonials(),
    listFirestoreLeads(),
    listFirestoreNotifications(),
  ]);

  return {
    counts: {
      services: { total: services.length, active: services.filter((s) => s.enabled).length },
      projects: { total: projects.length, active: projects.filter((p) => p.enabled).length },
      testimonials: { total: testimonials.length, active: testimonials.filter((t) => t.enabled).length },
    },
    leadCounts: leadsRes.counts,
    unreadNotifications: notifRes.unreadCount,
    recentLeads: leadsRes.items.slice(0, 5),
    recentActivity: [],
  };
}
