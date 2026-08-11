import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function scan() {
  const cg = await getDocs(collection(db, 'consolidated_grades'));
  let studentMap = {};
  cg.forEach(d => { 
    const reg = d.data().registrationNumber;
    studentMap[reg] = (studentMap[reg] || 0) + 1;
  });
  console.log("cg distribution by student:", studentMap);
  
  // What about quiz_results?
  const qr = await getDocs(collection(db, 'quiz_results'));
  qr.forEach(d => {
      console.log("qr:", d.id, d.data().quizTitle, d.data().quizId, d.data().registrationNumber);
  });
  
  process.exit(0);
}
scan();
