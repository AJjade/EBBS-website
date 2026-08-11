import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function scan() {
  const cg = await getDocs(collection(db, 'consolidated_grades'));
  let i = 0;
  cg.forEach(d => { 
    if (i < 5) console.log(d.id, d.data());
    i++;
  });
  
  process.exit(0);
}
scan();
