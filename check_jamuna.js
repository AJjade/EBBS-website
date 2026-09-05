import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, where } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const cgs = collection(db, 'offline_student_results');
  let q = query(cgs);
  let snap = await getDocs(q);
  snap.forEach(d => {
    let data = d.data();
    if (data.name && data.name.toLowerCase().includes('jamuna')) {
      console.log(d.id, data.registrationNumber, data.name);
    }
  });
  
  process.exit(0);
}
run().catch(console.error);
