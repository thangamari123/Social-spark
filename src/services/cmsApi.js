async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export function fetchPublicContent() {
  return requestJson("/api/content");
}

export function fetchDashboard() {
  return requestJson("/api/admin/dashboard");
}

// --- Services ---
export function fetchAdminServices() {
  return requestJson("/api/admin/services");
}

export function createAdminService(payload) {
  return requestJson("/api/admin/services", { method: "POST", body: JSON.stringify(payload) });
}

export function updateAdminService(id, payload) {
  return requestJson(`/api/admin/services/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(payload) });
}

export function reorderAdminServices(orderedIds) {
  return requestJson("/api/admin/services/reorder", { method: "PATCH", body: JSON.stringify({ orderedIds }) });
}

export function deleteAdminService(id) {
  return requestJson(`/api/admin/services/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// --- Projects / Our Work ---
export function fetchAdminProjects() {
  return requestJson("/api/admin/projects");
}

export function createAdminProject(payload) {
  return requestJson("/api/admin/projects", { method: "POST", body: JSON.stringify(payload) });
}

export function updateAdminProject(id, payload) {
  return requestJson(`/api/admin/projects/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify(payload) });
}

export function reorderAdminProjects(orderedIds) {
  return requestJson("/api/admin/projects/reorder", { method: "PATCH", body: JSON.stringify({ orderedIds }) });
}

export function deleteAdminProject(id) {
  return requestJson(`/api/admin/projects/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// --- Testimonials ---
export function fetchAdminTestimonials() {
  return requestJson("/api/admin/testimonials");
}

export function createAdminTestimonial(payload) {
  return requestJson("/api/admin/testimonials", { method: "POST", body: JSON.stringify(payload) });
}

export function updateAdminTestimonial(id, payload) {
  return requestJson(`/api/admin/testimonials/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function reorderAdminTestimonials(orderedIds) {
  return requestJson("/api/admin/testimonials/reorder", {
    method: "PATCH",
    body: JSON.stringify({ orderedIds }),
  });
}

export function deleteAdminTestimonial(id) {
  return requestJson(`/api/admin/testimonials/${encodeURIComponent(id)}`, { method: "DELETE" });
}

// --- Settings ---
export function fetchAdminSettings() {
  return requestJson("/api/admin/settings");
}

export function updateAdminSettings(payload) {
  return requestJson("/api/admin/settings", { method: "PUT", body: JSON.stringify(payload) });
}

// --- Public Lead Submission ---
export function submitWebsiteLead(payload) {
  return requestJson("/api/leads", { method: "POST", body: JSON.stringify(payload) });
}

// --- Admin Leads Management ---
export function fetchAdminLeads(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.status && filters.status !== "All") params.set("status", filters.status);
  if (filters.service && filters.service !== "All") params.set("service", filters.service);
  if (filters.date && filters.date !== "all") params.set("date", filters.date);
  const qs = params.toString();
  return requestJson(`/api/admin/leads${qs ? `?${qs}` : ""}`);
}

export function fetchAdminLead(id) {
  return requestJson(`/api/admin/leads/${encodeURIComponent(id)}`);
}

export function updateAdminLead(id, payload) {
  return requestJson(`/api/admin/leads/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteAdminLead(id) {
  return requestJson(`/api/admin/leads/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function getLeadsExportUrl(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.status && filters.status !== "All") params.set("status", filters.status);
  if (filters.service && filters.service !== "All") params.set("service", filters.service);
  if (filters.date && filters.date !== "all") params.set("date", filters.date);
  const qs = params.toString();
  return `/api/admin/leads/export${qs ? `?${qs}` : ""}`;
}

// --- Notifications & Web Push ---
export function fetchAdminNotifications() {
  return requestJson("/api/admin/notifications");
}

export function markNotificationRead(id) {
  return requestJson(`/api/admin/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" });
}

export function markAllNotificationsRead() {
  return requestJson("/api/admin/notifications/read-all", { method: "PATCH" });
}

export function fetchNotificationSettings() {
  return requestJson("/api/admin/notification-settings");
}

export function updateNotificationSettings(payload) {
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

// --- Image Upload (with real progress via XMLHttpRequest) ---
export function uploadProjectImage(file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");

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
