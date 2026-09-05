import { initializeApp } from "firebase/app";
import { getFirestore, collection, query, where, getDocs, updateDoc, doc, setDoc, deleteDoc } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const oldReg = '874628';
  const newReg = '874629';
  
  const q = query(collection(db, 'quiz_attempts'), where('registrationNumber', '==', oldReg));
  const snap = await getDocs(q);
  
  if (snap.empty) {
    console.log("No attempts found for", oldReg);
  } else {
    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      const newDocId = docSnap.id.replace(oldReg, newReg);
      
      console.log(`Copying ${docSnap.id} to ${newDocId} and updating registrationNumber to ${newReg}...`);
      data.registrationNumber = newReg;
      // also if the user is embedded in other fields, e.g. student object
      if (data.student && data.student.id === parseInt(oldReg)) {
          data.student.id = parseInt(newReg);
      }
      
      await setDoc(doc(db, 'quiz_attempts', newDocId), data);
      await deleteDoc(doc(db, 'quiz_attempts', docSnap.id));
      console.log(`Replaced doc ${docSnap.id} -> ${newDocId}`);
    }
  }
  process.exit(0);
}
run().catch(console.error);
