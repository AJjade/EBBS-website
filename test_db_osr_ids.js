import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function scan() {
  const osr = await getDocs(collection(db, 'offline_student_results'));
  let ids = new Set();
  osr.forEach(d => { 
    if (d.data().testSetId) ids.add(d.data().testSetId);
  });
  console.log(Array.from(ids));
  
  process.exit(0);
}
scan();
