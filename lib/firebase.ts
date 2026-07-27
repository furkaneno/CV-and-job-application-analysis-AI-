import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  type Auth,
  type User
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  type Firestore
} from "firebase/firestore";
import type { TemplateMetadata, HistoryEntry } from "@/lib/types";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

function ensureInitialized() {
  if (!isFirebaseConfigured()) return;
  if (!app) {
    app = getApps().length ? getApps()[0]! : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
}

/**
 * Resolves once an anonymous Firebase user is available. If Firebase
 * hasn't been configured yet (fresh clone before .env is filled in),
 * resolves to null instead of throwing so the app still runs.
 */
export function ensureAnonymousUser(): Promise<User | null> {
  ensureInitialized();
  if (!auth) return Promise.resolve(null);
  const currentAuth = auth;

  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(currentAuth, (user) => {
      unsubscribe();
      if (user) {
        resolve(user);
      } else {
        signInAnonymously(currentAuth)
          .then((cred) => resolve(cred.user))
          .catch(() => resolve(null));
      }
    });
  });
}

export async function saveTemplateMetadata(
  uid: string,
  template: TemplateMetadata
): Promise<void> {
  ensureInitialized();
  if (!db) return;
  await setDoc(doc(db, "users", uid, "templates", template.hash), template);
}

export async function loadTemplateMetadata(
  uid: string,
  hash: string
): Promise<TemplateMetadata | null> {
  ensureInitialized();
  if (!db) return null;
  const snap = await getDoc(doc(db, "users", uid, "templates", hash));
  return snap.exists() ? (snap.data() as TemplateMetadata) : null;
}

export async function saveMasterCv(
  uid: string,
  data: { pdfBase64: string; summary: string; skills: string[]; hash: string }
): Promise<void> {
  ensureInitialized();
  if (!db) return;
  await setDoc(doc(db, "users", uid, "masterCv", "current"), {
    ...data,
    updatedAt: Date.now()
  });
}

export async function loadMasterCv(
  uid: string
): Promise<{ pdfBase64: string; summary: string; skills: string[]; hash: string } | null> {
  ensureInitialized();
  if (!db) return null;
  const snap = await getDoc(doc(db, "users", uid, "masterCv", "current"));
  return snap.exists() ? (snap.data() as any) : null;
}

export async function addHistoryEntry(
  uid: string,
  entry: Omit<HistoryEntry, "id">
): Promise<void> {
  ensureInitialized();
  if (!db) return;
  await addDoc(collection(db, "users", uid, "history"), {
    ...entry,
    createdAtServer: serverTimestamp()
  });
}

export async function loadRecentHistory(uid: string, max = 10): Promise<HistoryEntry[]> {
  ensureInitialized();
  if (!db) return [];
  const q = query(
    collection(db, "users", uid, "history"),
    orderBy("createdAt", "desc"),
    limit(max)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HistoryEntry, "id">) }));
}

export { isFirebaseConfigured };
