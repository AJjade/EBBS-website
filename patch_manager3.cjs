const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

// Ensure import includes isCorrectWrittenAnswer
if (!content.includes('isCorrectWrittenAnswer')) {
  content = content.replace(
    "import { OfflineTestSet, OfflineStudentResult, isCorrectAnswer } from '../types';",
    "import { OfflineTestSet, OfflineStudentResult, isCorrectAnswer, isCorrectWrittenAnswer } from '../types';"
  );
}

const newCalcScore = `
  const calculateScore = (answers: Record<string, string>, internals: Record<string, number>, testSet: OfflineTestSet) => {
    let offlineScore = 0;
    testSet.questions.forEach((q: any, idx) => {
       const qKey = \`Q\${q.qNum || (idx + 1)}\`;
       const rawAns = answers[qKey];
       
       if (testSet.testType === 'written') {
         if (rawAns && isCorrectWrittenAnswer(rawAns, q.correctAnswer)) {
           offlineScore++;
         }
       } else {
         const ans = rawAns?.toUpperCase();
         if (ans && isCorrectAnswer(ans, q.correctAnswer)) {
           offlineScore++;
         }
       }
    });

    const internalsTotal = Object.values(internals).reduce((sum, val) => sum + (val || 0), 0);
    return { offlineScore, totalScore: offlineScore + internalsTotal };
  };
`;

content = content.replace(
  /const calculateScore = \([\s\S]*?return \{ offlineScore, totalScore: offlineScore \+ internalsTotal \};\n  \};/,
  newCalcScore.trim()
);

fs.writeFileSync(path, content);
console.log("manager part 3 patched");
