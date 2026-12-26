import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, initializeFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// ignoreUndefinedProperties: optional fields (e.g. a task's `drill`) may be
// undefined; without this, Firestore throws on write and breaks sync.
// experimentalAutoDetectLongPolling: Safari/ITP and some proxies break
// Firestore's default WebChannel transport, leaving requests hanging; this
// auto-falls back to long polling.
export const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
  experimentalAutoDetectLongPolling: true,
});

// Local development and tests can point at the emulators: Auth at e.g.
// http://127.0.0.1:9099, Firestore at 127.0.0.1:8080. Unset in every deploy.
if (import.meta.env.VITE_FIREBASE_AUTH_EMULATOR) {
  connectAuthEmulator(auth, import.meta.env.VITE_FIREBASE_AUTH_EMULATOR, { disableWarnings: true });
}
if (import.meta.env.VITE_FIRESTORE_EMULATOR) {
  const [host, port] = import.meta.env.VITE_FIRESTORE_EMULATOR.split(":");
  connectFirestoreEmulator(db, host, Number(port));
}
