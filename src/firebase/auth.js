import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  getIdTokenResult,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { getFirebaseApp, isFirebaseConfigured } from "./config";

let authInstance = null;

export function getFirebaseAuth() {
  if (!authInstance) {
    authInstance = getAuth(getFirebaseApp());
  }
  return authInstance;
}

export function formatFirebaseAuthError(error) {
  const code = error?.code || "";
  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/user-disabled":
      return "This administrator account has been disabled.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Invalid email or password. Please check your credentials and try again.";
    case "auth/too-many-requests":
      return "Too many failed login attempts. Please wait a few minutes before retrying.";
    case "auth/network-request-failed":
      return "Network error while contacting Firebase Authentication.";
    case "auth/requires-recent-login":
      return "Your session expired. Please sign in again.";
    default:
      return error?.message || "Authentication failed.";
  }
}

export async function verifyAdminTokenClaims(user, forceRefresh = false) {
  if (!user) return { isAdmin: false, claims: {} };
  const result = await getIdTokenResult(user, forceRefresh);
  return {
    isAdmin: result.claims?.admin === true,
    claims: result.claims || {},
    token: result.token,
  };
}

export async function loginAdmin(email, password, remember = true) {
  if (!isFirebaseConfigured) {
    throw new Error("Firebase is not configured. Add VITE_FIREBASE_* variables to your .env file.");
  }
  const auth = getFirebaseAuth();
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const { isAdmin, claims } = await verifyAdminTokenClaims(credential.user, true);

  if (!isAdmin) {
    await signOut(auth);
    throw Object.assign(new Error("Access denied. This account does not have administrator privileges."), {
      code: "auth/unauthorized-admin",
    });
  }

  return { user: credential.user, claims };
}

export async function sendAdminPasswordReset(email) {
  if (!isFirebaseConfigured) {
    throw new Error("Firebase is not configured.");
  }
  const auth = getFirebaseAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutAdmin() {
  if (!isFirebaseConfigured) return;
  const auth = getFirebaseAuth();
  await signOut(auth);
}

export function subscribeAdminAuth(onState) {
  if (!isFirebaseConfigured) {
    onState({ status: "unconfigured", user: null, isAdmin: false, claims: null });
    return () => {};
  }

  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      onState({ status: "unauthenticated", user: null, isAdmin: false, claims: null });
      return;
    }

    try {
      const { isAdmin, claims } = await verifyAdminTokenClaims(user, false);
      if (!isAdmin) {
        onState({ status: "unauthorized", user, isAdmin: false, claims });
        return;
      }
      onState({ status: "authenticated", user, isAdmin: true, claims });
    } catch {
      onState({ status: "unauthenticated", user: null, isAdmin: false, claims: null });
    }
  });
}

export async function getAdminIdToken(forceRefresh = false) {
  if (!isFirebaseConfigured) return null;
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) return null;
  return user.getIdToken(forceRefresh);
}

export async function getAdminAuthHeaders(forceRefresh = false) {
  const token = await getAdminIdToken(forceRefresh);
  return token ? { Authorization: `Bearer ${token}` } : {};
}
