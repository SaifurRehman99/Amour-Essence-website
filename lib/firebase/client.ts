import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeFirestore, getFirestore, setLogLevel } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";
import firebaseConfig from "@/firebase-applet-config.json";

// Silence internal offline/timeout warnings from WebChannel long-polling monitors in iframe preview environments
try {
  setLogLevel('silent');
} catch (_) {}

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Force long-polling to eliminate streaming probe delays in iframe preview environments
let db: any;
try {
  db = initializeFirestore(app, {
    experimentalForceLongPolling: true,
  }, firebaseConfig.firestoreDatabaseId);
} catch (e) {
  // If already initialized, retrieve existing Firestore instance
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

const storage = getStorage(app);
const auth = getAuth(app);

export { app, db, storage, auth };

