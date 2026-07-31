import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";
import fs from "fs";

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const snap = await getDocs(collection(db, 'quiz_attempts'));
  let list = [];
  snap.forEach(doc => {
    const data = doc.data();
    if (data.quizId === 'quiz-1785328602108' && data.isCompleted) {
      const end = data.lastUpdatedAt ? (data.lastUpdatedAt.toMillis ? data.lastUpdatedAt.toMillis() : new Date(data.lastUpdatedAt).getTime()) : 0;
      const start = data.startTime || 0;
      const diff = end - start;
      const mins = Math.floor(diff / 60000);
      list.push({
        reg: data.registrationNumber,
        name: data.studentName,
        mins: mins,
        startStr: new Date(start).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata'}),
        endStr: new Date(end).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata'})
      });
    }
  });
  list.sort((a, b) => b.mins - a.mins);
  list.forEach(item => {
    if (item.mins > 60) {
      console.log(`WARN: ${item.name} (${item.reg}) took ${item.mins} mins. Start: ${item.startStr}, End: ${item.endStr}`);
    } else {
      console.log(`OK: ${item.name} (${item.reg}) took ${item.mins} mins`);
    }
  });
  process.exit(0);
}
run();
