import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function scan() {
  const regNum = '147962'; // Mr. Sathyanathan L
  
  const cg = await getDocs(collection(db, 'consolidated_grades'));
  cg.forEach(d => { 
    if (d.data().registrationNumber === regNum) console.log("CG:", d.data());
  });
  
  const osr = await getDocs(collection(db, 'offline_student_results'));
  osr.forEach(d => { 
    if (d.data().registrationNumber === regNum) console.log("OSR:", d.data());
  });
  
  process.exit(0);
}
scan();
