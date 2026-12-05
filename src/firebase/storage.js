import { deleteObject, getDownloadURL, getStorage, ref, uploadBytesResumable } from "firebase/storage";
import { getFirebaseApp, isFirebaseConfigured } from "./config";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const ALLOWED_FOLDERS = new Set(["services", "projects", "testimonials", "website"]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

let storageInstance = null;

export function getFirebaseStorage() {
  if (!storageInstance) {
    storageInstance = getStorage(getFirebaseApp());
  }
  return storageInstance;
}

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

export function uploadCmsImage(file, folder = "projects", onProgress) {
  if (!isFirebaseConfigured) {
    return Promise.reject(new Error("Firebase Storage is not configured."));
  }
  const validationError = validateImageFile(file);
  if (validationError) {
    return Promise.reject(new Error(validationError));
  }

  const targetFolder = ALLOWED_FOLDERS.has(folder) ? folder : "projects";
  const safeName = (file.name || "image")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const storagePath = `${targetFolder}/${uniquePrefix}-${safeName || "upload.webp"}`;

  const storage = getFirebaseStorage();
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
      cacheControl: "public, max-age=31536000",
    });

    task.on(
      "state_changed",
      (snapshot) => {
        if (snapshot.totalBytes > 0 && typeof onProgress === "function") {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        reject(new Error(error?.message || "Failed to upload image to Firebase Storage."));
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          if (typeof onProgress === "function") onProgress(100);
          resolve({
            url,
            path: storagePath,
            size: file.size,
            mimeType: file.type,
          });
        } catch (error) {
          reject(new Error(error?.message || "Image uploaded, but failed to retrieve download URL."));
        }
      },
    );
  });
}

export async function deleteStorageImageByUrl(url) {
  if (!url || !isFirebaseConfigured) return false;
  if (!url.includes("firebasestorage.googleapis.com") && !url.startsWith("gs://")) {
    return false;
  }
  try {
    const storage = getFirebaseStorage();
    const fileRef = ref(storage, url);
    await deleteObject(fileRef);
    return true;
  } catch {
    // Ignore if already deleted or external URL
    return false;
  }
}
