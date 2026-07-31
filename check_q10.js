import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, getDoc } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  const quizDoc = await getDoc(doc(db, 'quiz_definitions', 'quiz-1785328602108'));
  const quizData = quizDoc.data();
  const q10 = quizData.questions[9]; // index 9 is Q10
  console.log("Q10 Correct Answer:", q10.correctAnswer);

  const snap = await getDocs(collection(db, 'quiz_attempts'));
  let correctList = [];
  snap.forEach(docSnap => {
    const data = docSnap.data();
    if (data.quizId === 'quiz-1785328602108' && data.isCompleted) {
      const studentAns = data.answers ? data.answers['9'] : undefined;
      const correctClean = String(q10.correctAnswer).trim().toUpperCase();
      const studentClean = studentAns ? String(studentAns).trim().toUpperCase() : '';
      let isCorr = false;
      if (studentClean === correctClean) isCorr = true;
      else {
        const accepted = correctClean.split(/[\s,;\-/|]+|or/gi).map(s => s.trim()).filter(s => s.length > 0);
        if (accepted.includes(studentClean)) isCorr = true;
      }
      if (isCorr) {
        correctList.push(data.studentName);
      }
    }
  });

  console.log("Students who answered Q10 correctly (" + correctList.length + "):");
  correctList.sort().forEach(name => console.log(`- ${name}`));
  process.exit(0);
}
run();
