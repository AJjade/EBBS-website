import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, where } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const cgs = collection(db, 'consolidated_grades');
  let q = query(cgs, where('registrationNumber', '==', '874628'));
  let snap = await getDocs(q);
  console.log("874628 in cgs:", snap.size);
  snap.forEach(d => console.log(d.id, d.data().registrationNumber));

  q = query(cgs, where('registrationNumber', '==', '874629'));
  snap = await getDocs(q);
  console.log("874629 in cgs:", snap.size);
  snap.forEach(d => console.log(d.id, d.data().registrationNumber));

  process.exit(0);
}
run().catch(console.error);
