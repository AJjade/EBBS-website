import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function scan() {
    // Can't list collections directly in web SDK, so we'll just check common names
    const names = ['consolidated_grades', 'offline_student_results', 'quiz_results', 'isaiah_grades', 'torah_grades', 'joshua_grades', 'grades'];
    for (const name of names) {
        const snap = await getDocs(collection(db, name));
        console.log(`${name}: ${snap.size}`);
    }
  process.exit(0);
}
scan();
