import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, getDoc } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const colRef = collection(db, 'history_results');
  const snap = await getDocs(colRef);
  let found = false;
  snap.forEach(d => {
    const data = d.data();
    if (d.id.includes('874628') || d.id.includes('874629') || (data.registrationNumber && (data.registrationNumber === '874628' || data.registrationNumber === '874629'))) {
      console.log("history_results", d.id, "=>", data);
      found = true;
    }
  });
  if(!found) console.log("No history_results found for 874628 or 874629");
  process.exit(0);
}
run().catch(console.error);
