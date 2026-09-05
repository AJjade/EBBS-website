import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, getDoc } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const cgs = collection(db, 'consolidated_grades');
  const snap = await getDocs(cgs);
  snap.forEach(d => {
    if(d.id.includes('874628') || d.id.includes('874629')) {
      console.log('consolidated_grades', d.id, d.data());
    }
  });

  const ofr = collection(db, 'offline_student_results');
  const ofrsnap = await getDocs(ofr);
  ofrsnap.forEach(d => {
    const data = d.data();
    if(d.id.includes('874628') || d.id.includes('874629') || data.registrationNumber === '874628' || data.registrationNumber === '874629') {
      console.log('offline_student_results', d.id, data);
    }
  });

  process.exit(0);
}
run().catch(console.error);
