import { getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import { firebaseVapidKey, getFirebaseApp, getFirebaseClientConfig, isFirebaseConfigured } from "./config";

let messagingInstance = null;

export async function isFcmSupported() {
  if (!isFirebaseConfigured || typeof window === "undefined") return false;
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return false;
  try {
    return await isSupported();
  } catch {
    return false;
  }
}

async function getFirebaseMessagingInstance() {
  const supported = await isFcmSupported();
  if (!supported) return null;
  if (!messagingInstance) {
    messagingInstance = getMessaging(getFirebaseApp());
  }
  return messagingInstance;
}

export async function registerFcmServiceWorker() {
  if (!("serviceWorker" in navigator)) return null;
  const config = getFirebaseClientConfig();
  const params = new URLSearchParams({
    apiKey: config.apiKey,
    authDomain: config.authDomain,
    projectId: config.projectId,
    storageBucket: config.storageBucket,
    messagingSenderId: config.messagingSenderId,
    appId: config.appId,
  });
  return navigator.serviceWorker.register(`/firebase-messaging-sw.js?${params.toString()}`, {
    scope: "/",
  });
}

export async function requestFcmToken() {
  const messaging = await getFirebaseMessagingInstance();
  if (!messaging) {
    throw new Error("Firebase Cloud Messaging is not supported in this browser.");
  }
  if (!firebaseVapidKey) {
    throw new Error("VITE_FIREBASE_VAPID_KEY is not configured in .env.");
  }

  const registration = await registerFcmServiceWorker();
  const token = await getToken(messaging, {
    vapidKey: firebaseVapidKey,
    serviceWorkerRegistration: registration,
  });
  if (!token) {
    throw new Error("Could not obtain an FCM registration token.");
  }
  return token;
}

export async function subscribeForegroundFcmMessages(handler) {
  const messaging = await getFirebaseMessagingInstance();
  if (!messaging) return () => {};
  return onMessage(messaging, (payload) => {
    handler?.(payload);
  });
}
