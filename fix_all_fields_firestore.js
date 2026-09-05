import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, setDoc, doc } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function processCollection(colName) {
  const colRef = collection(db, colName);
  const snap = await getDocs(colRef);
  
  for (const d of snap.docs) {
    const data = d.data();
    let dataChanged = false;
    let modifiedData = { ...data };

    // Deep search and replace 874628 -> 874629 in strings
    const strData = JSON.stringify(modifiedData);
    if (strData.includes('874628')) {
      const newDataStr = strData.replace(/874628/g, '874629');
      modifiedData = JSON.parse(newDataStr);
      dataChanged = true;
    }

    if (dataChanged) {
      console.log(`[${colName}] Updating internal fields for doc ${d.id}`);
      await setDoc(doc(db, colName, d.id), modifiedData);
    }
  }
}

async function run() {
  const collections = ['quiz_attempts', 'history_results', 'consolidated_grades', 'offline_student_results', 'quiz_results'];
  for (const c of collections) {
    await processCollection(c);
  }
  process.exit(0);
}

run().catch(console.error);
