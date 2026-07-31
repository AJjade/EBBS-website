import { initializeApp } from "firebase/app";
import { getFirestore, doc, updateDoc } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const attemptRef = doc(db, 'quiz_attempts', 'quiz-1785328602108_399136');
  // Original end time: 1785349825287 (30/7/2026, 12:00:25 am)
  await updateDoc(attemptRef, {
    lastUpdatedAt: new Date(1785349825287)
  });
  console.log("Banumathi's timing updated successfully");
  process.exit(0);
}
run();
