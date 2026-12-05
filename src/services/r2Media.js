import { getAdminIdToken } from "../firebase/auth";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const ALLOWED_FOLDERS = new Set(["services", "projects", "testimonials", "website"]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

const mediaWorkerUrl = (import.meta.env.VITE_MEDIA_WORKER_URL || "").trim().replace(/\/+$/, "");
const mediaPublicBaseUrl = (import.meta.env.VITE_MEDIA_PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");

export const isR2MediaConfigured = Boolean(mediaWorkerUrl);

export function validateImageFile(file) {
  if (!file) return "Please choose an image file.";
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return "Only JPG, JPEG, PNG, and WebP images are supported.";
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) {
    return "Image file size must be 5 MB or smaller.";
  }
  return "";
}

export async function uploadCmsImage(file, folder = "projects", onProgress) {
  if (!mediaWorkerUrl) {
    throw new Error("Cloudflare R2 media Worker URL (VITE_MEDIA_WORKER_URL) is not configured.");
  }

  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const idToken = await getAdminIdToken(false);
  if (!idToken) {
    throw new Error("Administrator session required before uploading images.");
  }

  const targetFolder = ALLOWED_FOLDERS.has(folder) ? folder : "projects";

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${mediaWorkerUrl}/upload`);
    xhr.setRequestHeader("Authorization", `Bearer ${idToken}`);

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
        // ignore JSON parse errors
      }
      if (xhr.status >= 200 && xhr.status < 300 && data.url) {
        if (typeof onProgress === "function") onProgress(100);
        resolve(data);
      } else {
        reject(new Error(data.error || `R2 upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error while uploading image to R2 Worker."));

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", targetFolder);
    xhr.send(formData);
  });
}

function isManagedR2Url(url) {
  if (!url) return false;
  if (mediaWorkerUrl && url.startsWith(`${mediaWorkerUrl}/assets/`)) return true;
  if (mediaPublicBaseUrl && url.startsWith(`${mediaPublicBaseUrl}/`)) return true;
  return false;
}

export async function deleteMediaImageByUrl(url) {
  if (!url || !mediaWorkerUrl || !isManagedR2Url(url)) return false;

  try {
    const idToken = await getAdminIdToken(false);
    if (!idToken) return false;

    const response = await fetch(`${mediaWorkerUrl}/delete`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ url }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
