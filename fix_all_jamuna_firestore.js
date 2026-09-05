import { initializeApp } from "firebase/app";
import { getFirestore, collection, query, where, getDocs, setDoc, deleteDoc, doc } from "firebase/firestore";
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
    let needsUpdate = false;
    let newId = d.id;

    if (d.id.includes('874628')) {
      newId = d.id.replace('874628', '874629');
      needsUpdate = true;
    }

    let modifiedData = { ...data };
    let dataChanged = false;

    if (modifiedData.registrationNumber === '874628' || modifiedData.registrationNumber === 874628) {
      modifiedData.registrationNumber = '874629';
      dataChanged = true;
    }
    
    if (modifiedData.student && (modifiedData.student.id === '874628' || modifiedData.student.id === 874628)) {
      modifiedData.student.id = 874629;
      dataChanged = true;
    }

    if (needsUpdate || dataChanged) {
      console.log(`[${colName}] Updating doc ${d.id} -> ${newId}`);
      if (newId !== d.id) {
        await setDoc(doc(db, colName, newId), modifiedData);
        await deleteDoc(doc(db, colName, d.id));
      } else {
        await setDoc(doc(db, colName, d.id), modifiedData);
      }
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
