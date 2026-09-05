import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, where } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const cgs = collection(db, 'registration_helpline_logs');
  let snap = await getDocs(cgs);
  snap.forEach(d => {
    let data = d.data();
    if (JSON.stringify(data).includes('Jamuna') || JSON.stringify(data).includes('874628') || JSON.stringify(data).includes('874629')) {
      console.log(d.id, data);
    }
  });
  
  process.exit(0);
}
run().catch(console.error);
