import { initializeApp } from 'firebase/app';
import { getFirestore, getDocs, collection, updateDoc, doc, Timestamp } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
    const snapshot = await getDocs(collection(db, 'offline_student_results'));
    const targetDate = Timestamp.fromDate(new Date("2026-07-21T00:00:00Z"));
    
    let count = 0;
    for (const d of snapshot.docs) {
        const data = d.data();
        if (data.testSetId === 'quiz-isaiah-main') {
            await updateDoc(d.ref, {
                createdAt: targetDate
            });
            count++;
        }
    }
    
    console.log(`Updated ${count} Isaiah records with date 21st July 2026.`);
    process.exit(0);
}
run();
