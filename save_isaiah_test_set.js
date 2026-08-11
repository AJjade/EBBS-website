import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, Timestamp } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
    const questions = JSON.parse(fs.readFileSync('isaiah_key.json', 'utf8'));
    const testSetId = 'quiz-isaiah-main';
    
    await setDoc(doc(db, 'offline_test_sets', testSetId), {
        id: testSetId,
        title: 'Isaiah Main',
        questions: questions,
        createdAt: Timestamp.now(),
        createdBy: 'admin'
    });
    console.log("Isaiah Test Set saved successfully.");
    process.exit(0);
}
run();
