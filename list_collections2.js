import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function scan() {
    const names = ['joshua_main', 'isaiah_main', 'torah_main', 'joshua_results', 'isaiah_results', 'torah_results'];
    for (const name of names) {
        const snap = await getDocs(collection(db, name));
        console.log(`${name}: ${snap.size}`);
    }
  process.exit(0);
}
scan();
