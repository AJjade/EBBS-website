import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, Timestamp, getDocs, collection } from 'firebase/firestore';
import fs from 'fs';

const configPath = './firebase-applet-config.json';
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function run() {
    const csv = fs.readFileSync('isaiah_main.csv', 'utf8');
    const lines = csv.split('\n');
    const headers = lines[0].split(',');
    
    const key = JSON.parse(fs.readFileSync('isaiah_key.json', 'utf8'));
    
    const quizId = 'quiz-isaiah-main';
    
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const parts = line.split(',');
        const regNo = parts[2];
        const name = parts[1];
        
        if (!regNo) continue;
        
        let internals = {};
        let offlineAnswers = {};
        let offlineScore = 0;
        
        for (let j = 3; j < headers.length; j++) {
            const val = parts[j];
            if (!val) continue;
            
            const header = headers[j].trim();
            if (header.startsWith('Internal')) {
                const numVal = parseFloat(val.split('/')[0]);
                if (!isNaN(numVal)) internals[header] = numVal;
            } else if (header.startsWith('Q')) {
                offlineAnswers[header] = val;
                if (key[header] === val.toUpperCase()) {
                    offlineScore++;
                }
            }
        }
        
        const internalsTotal = Object.values(internals).reduce((sum, val) => sum + (val || 0), 0);
        
        const cgRef = doc(db, 'consolidated_grades', regNo + "_isaiah");
        await setDoc(cgRef, {
            id: regNo + "_isaiah",
            registrationNumber: regNo,
            name: name,
            offlineQuizId: quizId,
            internals,
            offlineAnswers,
            offlineScore: offlineScore,
            totalScore: offlineScore + internalsTotal,
            createdAt: Timestamp.now(),
            group: 'Unknown' // or map it
        });
        
        console.log("Uploaded and scored", name, offlineScore);
    }
    process.exit(0);
}
run();
