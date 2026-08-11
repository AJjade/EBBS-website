import { initializeApp } from 'firebase/app';
import { getFirestore, getDocs, collection, deleteDoc } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
    const cgSnapshot = await getDocs(collection(db, 'consolidated_grades'));
    let count = 0;
    for (const d of cgSnapshot.docs) {
        await deleteDoc(d.ref);
        count++;
    }
    console.log(`Deleted ${count} documents from consolidated_grades`);
    process.exit(0);
}
run();
