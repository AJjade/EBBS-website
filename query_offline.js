import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, where } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const cgs = collection(db, 'offline_student_results');
  let q = query(cgs, where('registrationNumber', '==', '874629'));
  let snap = await getDocs(q);
  console.log("Docs for 874629:", snap.size);
  snap.forEach(d => console.log(d.id, d.data().registrationNumber));

  q = query(cgs, where('registrationNumber', '==', '874628'));
  snap = await getDocs(q);
  console.log("Docs for 874628:", snap.size);
  snap.forEach(d => console.log(d.id, d.data().registrationNumber));
  
  process.exit(0);
}
run().catch(console.error);
