import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const d = await getDoc(doc(db, 'quiz_definitions', 'quiz-1785328602108'));
  const data = d.data();
  delete data.questions;
  console.log(data);
  process.exit(0);
}
run();
