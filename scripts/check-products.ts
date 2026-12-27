import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, setDoc, query, where, deleteDoc } from "firebase/firestore";
import config from "../firebase-applet-config.json";

async function main() {
  console.log("Connecting to Firestore with database:", config.firestoreDatabaseId);
  const app = initializeApp(config);
  
  // Try with named database ID first, then default if needed
  let db = getFirestore(app, config.firestoreDatabaseId);
  
  try {
    console.log("Checking products collection...");
    const snap = await getDocs(collection(db, "products"));
    console.log(`Found ${snap.size} products in named db ${config.firestoreDatabaseId}`);
    snap.docs.forEach(d => console.log(d.id, d.data().name, d.data().image_url));
  } catch (err: any) {
    console.warn("Named DB query error:", err.message);
    console.log("Trying default DB...");
    db = getFirestore(app);
    const snap2 = await getDocs(collection(db, "products"));
    console.log(`Found ${snap2.size} products in default db`);
    snap2.docs.forEach(d => console.log(d.id, d.data().name, d.data().image_url));
  }
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
