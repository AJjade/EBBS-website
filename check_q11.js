import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, getDoc } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
  // Get latest quiz or quiz-1785328602108
  const quizDoc = await getDoc(doc(db, 'quiz_definitions', 'quiz-1785328602108'));
  const quizData = quizDoc.data();
  const q11 = quizData.questions[10]; // index 10 is Q11
  console.log("Quiz Title:", quizData.title);
  console.log("Q11 Correct Answer:", q11.correctAnswer);
  console.log("Q11 Question Text:", q11.text || q11.question);

  const snap = await getDocs(collection(db, 'quiz_attempts'));
  let correctList = [];
  snap.forEach(docSnap => {
    const data = docSnap.data();
    if (data.quizId === 'quiz-1785328602108' && data.isCompleted) {
      const studentAns = data.answers ? data.answers['10'] : undefined;
      // check correctness using similar logic to isCorrectAnswer
      const correctClean = String(q11.correctAnswer).trim().toUpperCase();
      const studentClean = studentAns ? String(studentAns).trim().toUpperCase() : '';
      let isCorr = false;
      if (studentClean === correctClean) isCorr = true;
      else {
        const accepted = correctClean.split(/[\s,;\-/|]+|or/gi).map(s => s.trim()).filter(s => s.length > 0);
        if (accepted.includes(studentClean)) isCorr = true;
      }
      if (isCorr) {
        correctList.push({ name: data.studentName, reg: data.registrationNumber, ans: studentClean });
      }
    }
  });

  console.log("Students who answered Q11 correctly:", correctList.length);
  correctList.forEach(s => console.log(`- ${s.name} (${s.reg}): Answered ${s.ans}`));
  process.exit(0);
}
run();
