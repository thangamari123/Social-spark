import { getApp, getApps, initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY || "").trim(),
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "").trim(),
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID || "").trim(),
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "").trim(),
  messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "").trim(),
  appId: (import.meta.env.VITE_FIREBASE_APP_ID || "").trim(),
  measurementId: (import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "").trim() || undefined,
};

const REQUIRED_KEYS = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
const missingKeys = REQUIRED_KEYS.filter((key) => !firebaseConfig[key]);

export const isFirebaseConfigured = missingKeys.length === 0;
export const firebaseVapidKey = (import.meta.env.VITE_FIREBASE_VAPID_KEY || "").trim();

let appInstance = null;
let initError = null;

if (isFirebaseConfigured) {
  try {
    appInstance = getApps().length ? getApp() : initializeApp(firebaseConfig);
  } catch (error) {
    initError = error instanceof Error ? error : new Error("Failed to initialize Firebase.");
  }
} else {
  initError = new Error(
    `Firebase client environment variables missing: ${missingKeys.map((k) => `VITE_FIREBASE_${k.replace(/[A-Z]/g, (m) => `_${m}`).toUpperCase()}`).join(", ")}`,
  );
}

export const firebaseInitError = initError;

export function getFirebaseApp() {
  if (!appInstance) {
    throw firebaseInitError || new Error("Firebase is not configured.");
  }
  return appInstance;
}

export function getFirebaseClientConfig() {
  return { ...firebaseConfig };
}
