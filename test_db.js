import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function scan() {
  const offline = await getDocs(collection(db, 'offline_student_results'));
  const cg = await getDocs(collection(db, 'consolidated_grades'));
  
  console.log("offline_student_results:", offline.size);
  let firstOff = null;
  offline.forEach(d => { if (!firstOff) firstOff = d.data(); });
  console.log("sample offline:", firstOff);

  console.log("\nconsolidated_grades:", cg.size);
  let firstCG = null;
  cg.forEach(d => { if (!firstCG) firstCG = d.data(); });
  console.log("sample cg:", firstCG);
  process.exit(0);
}
scan();
