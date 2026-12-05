import { isFirebaseConfigured } from "../firebase/config";
import { getAdminAuthHeaders } from "../firebase/auth";
import {
  createFirestoreProject,
  createFirestoreService,
  createFirestoreTestimonial,
  deleteFirestoreLead,
  deleteFirestoreProject,
  deleteFirestoreService,
  deleteFirestoreTestimonial,
  fetchFirestoreDashboardSummary,
  fetchFirestorePublicContent,
  getFirestoreLead,
  getFirestoreNotificationSettings,
  getFirestoreSettings,
  listFirestoreLeads,
  listFirestoreNotifications,
  listFirestoreProjects,
  listFirestoreServices,
  listFirestoreTestimonials,
  markAllFirestoreNotificationsRead,
  markFirestoreNotificationRead,
  reorderFirestoreCollection,
  updateFirestoreLead,
  updateFirestoreNotificationSettings,
  updateFirestoreProject,
  updateFirestoreService,
  updateFirestoreSettings,
  updateFirestoreTestimonial,
} from "../firebase/firestore";
import { isR2MediaConfigured, uploadCmsImage } from "./r2Media";

async function requestJson(url, options = {}) {
  const isAdminApi = url.startsWith("/api/admin/");
  const authHeaders = isAdminApi ? await getAdminAuthHeaders() : {};

  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

// --- Public Content ---
export async function fetchPublicContent() {
  if (isFirebaseConfigured) {
    try {
      const data = await fetchFirestorePublicContent();
      if (data.services.length > 0 || data.projects.length > 0 || data.testimonials.length > 0) {
        return data;
      }
    } catch {
      // Fallback to server /api/content if Firestore rules/seed are still pending
    }
  }
  return requestJson("/api/content");
}

// --- Dashboard ---
export function fetchDashboard() {
  if (isFirebaseConfigured) {
    return fetchFirestoreDashboardSummary();
  }
  return requestJson("/api/admin/dashboard");
}

// --- Services ---
export async function fetchAdminServices() {
  if (isFirebaseConfigured) {
    return { items: await listFirestoreServices() };
  }
  return requestJson("/api/admin/services");
}

export async function createAdminService(payload) {
  if (isFirebaseConfigured) {
    return { item: await createFirestoreService(payload) };
  }
  return requestJson("/api/admin/services", { method: "POST", body: JSON.stringify(payload) });
}

export async function updateAdminService(id, payload) {
  if (isFirebaseConfigured) {
    return { item: await updateFirestoreService(id, payload) };
  }
  return requestJson(`/api/admin/services/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(payload) });
}

export async function reorderAdminServices(orderedIds) {
  if (isFirebaseConfigured) {
    await reorderFirestoreCollection("services", orderedIds);
    return { items: await listFirestoreServices() };
  }
  return requestJson("/api/admin/services/reorder", { method: "PATCH", body: JSON.stringify({ orderedIds }) });
}

export function deleteAdminService(id) {
  if (isFirebaseConfigured) {
    return deleteFirestoreService(id);
  }
  return requestJson(`/api/admin/services/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// --- Projects / Our Work ---
export async function fetchAdminProjects() {
  if (isFirebaseConfigured) {
    return { items: await listFirestoreProjects() };
  }
  return requestJson("/api/admin/projects");
}

export async function createAdminProject(payload) {
  if (isFirebaseConfigured) {
    return { item: await createFirestoreProject(payload) };
  }
  return requestJson("/api/admin/projects", { method: "POST", body: JSON.stringify(payload) });
}

export async function updateAdminProject(id, payload) {
  if (isFirebaseConfigured) {
    return { item: await updateFirestoreProject(id, payload) };
  }
  return requestJson(`/api/admin/projects/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(payload) });
}

export async function reorderAdminProjects(orderedIds) {
  if (isFirebaseConfigured) {
    await reorderFirestoreCollection("projects", orderedIds);
    return { items: await listFirestoreProjects() };
  }
  return requestJson("/api/admin/projects/reorder", { method: "PATCH", body: JSON.stringify({ orderedIds }) });
}

export function deleteAdminProject(id) {
  if (isFirebaseConfigured) {
    return deleteFirestoreProject(id);
  }
  return requestJson(`/api/admin/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// --- Testimonials ---
export async function fetchAdminTestimonials() {
  if (isFirebaseConfigured) {
    return { items: await listFirestoreTestimonials() };
  }
  return requestJson("/api/admin/testimonials");
}

export async function createAdminTestimonial(payload) {
  if (isFirebaseConfigured) {
    return { item: await createFirestoreTestimonial(payload) };
  }
  return requestJson("/api/admin/testimonials", { method: "POST", body: JSON.stringify(payload) });
}

export async function updateAdminTestimonial(id, payload) {
  if (isFirebaseConfigured) {
    return { item: await updateFirestoreTestimonial(id, payload) };
  }
  return requestJson(`/api/admin/testimonials/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function reorderAdminTestimonials(orderedIds) {
  if (isFirebaseConfigured) {
    await reorderFirestoreCollection("testimonials", orderedIds);
    return { items: await listFirestoreTestimonials() };
  }
  return requestJson("/api/admin/testimonials/reorder", {
    method: "PATCH",
    body: JSON.stringify({ orderedIds }),
  });
}

export function deleteAdminTestimonial(id) {
  if (isFirebaseConfigured) {
    return deleteFirestoreTestimonial(id);
  }
  return requestJson(`/api/admin/testimonials/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// --- Settings ---
export async function fetchAdminSettings() {
  if (isFirebaseConfigured) {
    return { settings: await getFirestoreSettings() };
  }
  return requestJson("/api/admin/settings");
}

export async function updateAdminSettings(payload) {
  if (isFirebaseConfigured) {
    return { settings: await updateFirestoreSettings(payload) };
  }
  return requestJson("/api/admin/settings", { method: "PUT", body: JSON.stringify(payload) });
}

// --- Public Lead Submission (always goes through validated, rate-limited backend) ---
export function submitWebsiteLead(payload) {
  return requestJson("/api/leads", { method: "POST", body: JSON.stringify(payload) });
}

// --- Admin Leads Management ---
export function fetchAdminLeads(filters = {}) {
  if (isFirebaseConfigured) {
    return listFirestoreLeads(filters);
  }
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.status && filters.status !== "All") params.set("status", filters.status);
  if (filters.service && filters.service !== "All") params.set("service", filters.service);
  if (filters.date && filters.date !== "all") params.set("date", filters.date);
  const qs = params.toString();
  return requestJson(`/api/admin/leads${qs ? `?${qs}` : ""}`);
}

export async function fetchAdminLead(id) {
  if (isFirebaseConfigured) {
    return { item: await getFirestoreLead(id) };
  }
  return requestJson(`/api/admin/leads/${encodeURIComponent(id)}`);
}

export async function updateAdminLead(id, payload) {
  if (isFirebaseConfigured) {
    return { item: await updateFirestoreLead(id, payload) };
  }
  return requestJson(`/api/admin/leads/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteAdminLead(id) {
  if (isFirebaseConfigured) {
    return deleteFirestoreLead(id);
  }
  return requestJson(`/api/admin/leads/${encodeURIComponent(id)}`, { method: "DELETE" });
}

function csvCell(value) {
  const s = String(value ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

export async function downloadLeadsCsv(filters = {}, preloadedRows = null) {
  let rows = preloadedRows;
  if (!rows) {
    const res = await fetchAdminLeads(filters);
    rows = res.items || [];
  }

  const header = [
    "Lead ID",
    "Customer Name",
    "Phone",
    "Email",
    "Company",
    "Requested Service",
    "Enquiry Message",
    "Status",
    "Notes",
    "Submitted Date",
    "Source Page",
  ];

  const lines = [
    header.map(csvCell).join(","),
    ...rows.map((r) =>
      [
        r.id,
        r.customerName,
        r.phone,
        r.email,
        r.company,
        r.requestedService,
        r.details,
        r.status,
        r.notes,
        r.createdAt,
        r.pageUrl,
      ]
        .map(csvCell)
        .join(","),
    ),
  ];

  const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `social-spark-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

// --- Notifications & Push ---
export function fetchAdminNotifications() {
  if (isFirebaseConfigured) {
    return listFirestoreNotifications();
  }
  return requestJson("/api/admin/notifications");
}

export function markNotificationRead(id) {
  if (isFirebaseConfigured) {
    return markFirestoreNotificationRead(id);
  }
  return requestJson(`/api/admin/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" });
}

export function markAllNotificationsRead() {
  if (isFirebaseConfigured) {
    return markAllFirestoreNotificationsRead();
  }
  return requestJson("/api/admin/notifications/read-all", { method: "PATCH" });
}

export async function fetchNotificationSettings() {
  if (isFirebaseConfigured) {
    return { settings: await getFirestoreNotificationSettings() };
  }
  return requestJson("/api/admin/notification-settings");
}

export async function updateNotificationSettings(payload) {
  if (isFirebaseConfigured) {
    return { settings: await updateFirestoreNotificationSettings(payload) };
  }
  return requestJson("/api/admin/notification-settings", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function fetchVapidPublicKey() {
  return requestJson("/api/admin/push/vapid-key");
}

export function fetchPushStatus() {
  return requestJson("/api/admin/push/status");
}

export function subscribeWebPush(subscription) {
  return requestJson("/api/admin/push/subscribe", {
    method: "POST",
    body: JSON.stringify(subscription),
  });
}

export function unsubscribeWebPush(endpoint) {
  return requestJson("/api/admin/push/unsubscribe", {
    method: "POST",
    body: JSON.stringify({ endpoint }),
  });
}

export function sendTestNotification() {
  return requestJson("/api/admin/notifications/test", { method: "POST" });
}

// --- Image Upload (Cloudflare R2 Worker when configured, authenticated backend fallback otherwise) ---
export async function uploadProjectImage(file, onProgress, folder = "projects") {
  if (isR2MediaConfigured) {
    return uploadCmsImage(file, folder, onProgress);
  }

  const authHeaders = await getAdminAuthHeaders();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    if (authHeaders.Authorization) {
      xhr.setRequestHeader("Authorization", authHeaders.Authorization);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === "function") {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        // ignore parse error
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        if (typeof onProgress === "function") onProgress(100);
        resolve(data);
      } else {
        reject(new Error(data.error || `Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error while uploading image."));

    const formData = new FormData();
    formData.append("image", file);
    xhr.send(formData);
  });
}
