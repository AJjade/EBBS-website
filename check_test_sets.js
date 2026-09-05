import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, setDoc, doc } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const colRef = collection(db, 'offline_test_sets');
  const snap = await getDocs(colRef);
  
  for (const d of snap.docs) {
    const data = d.data();
    if (JSON.stringify(data).includes('874628')) {
      console.log("Found 874628 in offline_test_sets:", d.id);
      let newData = JSON.parse(JSON.stringify(data).replace(/874628/g, '874629'));
      await setDoc(doc(db, 'offline_test_sets', d.id), newData);
    }
  }
  process.exit(0);
}

run().catch(console.error);
