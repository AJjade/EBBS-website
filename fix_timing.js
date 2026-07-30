import { initializeApp } from "firebase/app";
import { getFirestore, doc, updateDoc } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const attemptRef = doc(db, 'quiz_attempts', 'quiz-1785328602108_805840');
  await updateDoc(attemptRef, {
    lastUpdatedAt: new Date(1785388045422)
  });
  console.log("Updated successfully");
  process.exit(0);
}
run();
