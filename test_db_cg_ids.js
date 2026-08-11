import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function scan() {
  const cg = await getDocs(collection(db, 'consolidated_grades'));
  let ids = new Set();
  cg.forEach(d => { 
    if (d.data().offlineQuizId) ids.add(d.data().offlineQuizId);
  });
  console.log(Array.from(ids));
  
  process.exit(0);
}
scan();
