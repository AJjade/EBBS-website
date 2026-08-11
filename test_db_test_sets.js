import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function scan() {
  const ts = await getDocs(collection(db, 'offline_test_sets'));
  ts.forEach(d => { 
    console.log(d.id, d.data().title);
  });
  
  process.exit(0);
}
scan();
