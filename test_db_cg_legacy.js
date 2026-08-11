import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function scan() {
  const cg = await getDocs(collection(db, 'consolidated_grades'));
  cg.forEach(d => { 
    const data = d.data();
    if (data.quiz1Mark !== undefined || data.quiz2Mark !== undefined || data.offlineExamMark !== undefined || data.joshua !== undefined || data.isaiah !== undefined || data.torah !== undefined) {
        console.log(d.id, "q1:", data.quiz1Mark, "q2:", data.quiz2Mark, "offline:", data.offlineExamMark, "joshua:", data.joshua, "isaiah:", data.isaiah, "torah:", data.torah);
    }
  });
  
  process.exit(0);
}
scan();
