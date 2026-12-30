import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  Auth,
} from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};

let app: FirebaseApp | undefined;
let auth: Auth | undefined;

export function getFirebaseApp(): FirebaseApp | null {
  if (typeof window === "undefined") return null;
  if (!firebaseConfig.apiKey) {
    console.warn("Firebase configuration is missing NEXT_PUBLIC_FIREBASE_API_KEY.");
    return null;
  }
  if (!app) {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  return app;
}

export function getFirebaseAuth(): Auth | null {
  if (typeof window === "undefined") return null;
  const currentApp = getFirebaseApp();
  if (!currentApp) return null;
  if (!auth) {
    auth = getAuth(currentApp);
  }
  return auth;
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope("email");
googleProvider.addScope("profile");
googleProvider.setCustomParameters({ prompt: "select_account" });

export function formatFirebaseAuthError(error: unknown): string {
  if (!error || typeof error !== "object") return "Google sign-in failed.";
  const errObj = error as { code?: string; message?: string };
  const code = errObj.code || "";
  switch (code) {
    case "auth/popup-closed-by-user":
      return "Google sign-in popup was closed before completing.";
    case "auth/popup-blocked":
      return "Google sign-in popup was blocked by your browser. Please allow popups for this site.";
    case "auth/cancelled-popup-request":
      return "A Google sign-in request is already in progress.";
    case "auth/unauthorized-domain":
      return "Domain not authorized in Firebase. Please add your current domain (e.g. localhost) in Firebase Console > Authentication > Settings > Authorized domains.";
    case "auth/operation-not-allowed":
      return "Google sign-in is not enabled in Firebase Console. Go to Firebase Console > Authentication > Sign-in method and enable Google.";
    case "auth/network-request-failed":
      return "Network connection to Google failed. Check your internet connection or ad blocker.";
    case "auth/user-disabled":
      return "This Google account has been disabled.";
    case "auth/invalid-api-key":
      return "Firebase API Key is invalid. Check NEXT_PUBLIC_FIREBASE_API_KEY.";
    default:
      return errObj.message || "Failed to sign in with Google.";
  }
}

export async function signInWithGooglePopup() {
  if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
    throw new Error(
      "Firebase is not configured. Please add NEXT_PUBLIC_FIREBASE_API_KEY and Firebase credentials to your .env.local file."
    );
  }

  const firebaseAuth = getFirebaseAuth();
  if (!firebaseAuth) {
    throw new Error("Firebase Authentication could not be initialized on the client.");
  }

  try {
    const result = await signInWithPopup(firebaseAuth, googleProvider);
    const user = result.user;
    const idToken = await user.getIdToken();

    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      idToken,
    };
  } catch (err: unknown) {
    // If popup was blocked (common on mobile browsers), try redirect flow
    if (typeof err === "object" && err !== null && "code" in err && (err as { code?: string }).code === "auth/popup-blocked") {
      try {
        await signInWithRedirect(firebaseAuth, googleProvider);
        return null;
      } catch (redirectErr) {
        throw redirectErr;
      }
    }
    throw err;
  }
}

export async function checkRedirectResult() {
  const firebaseAuth = getFirebaseAuth();
  if (!firebaseAuth) return null;
  try {
    const result = await getRedirectResult(firebaseAuth);
    if (!result || !result.user) return null;
    const user = result.user;
    const idToken = await user.getIdToken();
    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      idToken,
    };
  } catch (err) {
    console.error("Firebase redirect result error:", err);
    return null;
  }
}
