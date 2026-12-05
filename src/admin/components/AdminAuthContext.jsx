import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  formatFirebaseAuthError,
  loginAdmin,
  logoutAdmin,
  sendAdminPasswordReset,
  subscribeAdminAuth,
} from "../../firebase/auth";
import { firebaseInitError, isFirebaseConfigured } from "../../firebase/config";
import { syncAdminLoginMetadata } from "../../firebase/firestore";

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [state, setState] = useState({
    status: isFirebaseConfigured ? "loading" : "unconfigured",
    user: null,
    isAdmin: false,
    claims: null,
  });
  const [adminProfile, setAdminProfile] = useState(null);

  useEffect(() => {
    const unsubscribe = subscribeAdminAuth(async (nextState) => {
      if (nextState.status === "authenticated" && nextState.user) {
        try {
          const profile = await syncAdminLoginMetadata(nextState.user);
          setAdminProfile(profile);
          setState(nextState);
        } catch {
          await logoutAdmin();
          setAdminProfile(null);
          setState({ status: "unauthorized", user: null, isAdmin: false, claims: null });
        }
      } else {
        setAdminProfile(null);
        setState(nextState);
      }
    });
    return () => unsubscribe();
  }, []);

  const signIn = useCallback(async (email, password, remember = true) => {
    try {
      const result = await loginAdmin(email, password, remember);
      try {
        const profile = await syncAdminLoginMetadata(result.user);
        setAdminProfile(profile);
      } catch (profileErr) {
        await logoutAdmin();
        throw profileErr;
      }
      return result;
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  }, []);

  const resetPassword = useCallback(async (email) => {
    try {
      await sendAdminPasswordReset(email);
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  }, []);

  const signOut = useCallback(async () => {
    await logoutAdmin();
    setAdminProfile(null);
    setState({
      status: isFirebaseConfigured ? "unauthenticated" : "unconfigured",
      user: null,
      isAdmin: false,
      claims: null,
    });
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        ...state,
        adminProfile,
        isFirebaseConfigured,
        firebaseInitError,
        signIn,
        resetPassword,
        signOut,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  }
  return ctx;
}
