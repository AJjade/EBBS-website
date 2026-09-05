import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, where } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const cgs = collection(db, 'history_results');
  let q = query(cgs, where('registrationNumber', '==', '874628'));
  let snap = await getDocs(q);
  console.log("874628 records in history_results:", snap.size);
  snap.forEach(d => console.log(d.id));
  
  const cgs2 = collection(db, 'quiz_results');
  q = query(cgs2, where('registrationNumber', '==', '874628'));
  snap = await getDocs(q);
  console.log("874628 records in quiz_results:", snap.size);

  process.exit(0);
}
run().catch(console.error);
