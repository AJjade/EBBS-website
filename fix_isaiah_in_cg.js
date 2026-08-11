import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDocs, collection, deleteDoc } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
    const questions = JSON.parse(fs.readFileSync('isaiah_key.json', 'utf8'));
    
    // fetch all consolidated_grades
    const cgSnapshot = await getDocs(collection(db, 'consolidated_grades'));
    for (const d of cgSnapshot.docs) {
        const data = d.data();
        if (data.offlineQuizId === 'quiz-isaiah-main') {
            let offlineScore = 0;
            let internalsTotal = 0;
            if (data.internals) {
                internalsTotal = Object.values(data.internals).reduce((s, v) => s + v, 0);
            }
            if (data.offlineAnswers) {
                for (let i = 0; i < questions.length; i++) {
                    const qKey = `Q${questions[i].qNum}`;
                    if (data.offlineAnswers[qKey] === questions[i].correctAnswer) {
                        offlineScore++;
                    }
                }
            }
            // Now, we can move this to offline_student_results instead, since we now have a test set!
            // ID format: quiz-isaiah-main_RegNo
            const resultId = `quiz-isaiah-main_${data.registrationNumber}`;
            await setDoc(doc(db, 'offline_student_results', resultId), {
                id: resultId,
                testSetId: 'quiz-isaiah-main',
                registrationNumber: data.registrationNumber,
                name: data.name,
                internals: data.internals || {},
                answers: data.offlineAnswers || {},
                offlineScore: offlineScore,
                totalScore: offlineScore + internalsTotal,
            });
            console.log(`Moved and scored ${data.name} to offline_student_results: ${offlineScore}`);
            
            // Delete from consolidated_grades
            await deleteDoc(d.ref);
        }
    }
    
    process.exit(0);
}
run();
