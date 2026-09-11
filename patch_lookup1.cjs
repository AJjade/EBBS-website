const fs = require('fs');

const path = 'src/components/ResultLookup.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  "import { ConsolidatedGrade, QuizDefinition, OfflineStudentResult, OfflineTestSet, isCorrectAnswer, QuizAttempt } from '../types';",
  "import { ConsolidatedGrade, QuizDefinition, OfflineStudentResult, OfflineTestSet, isCorrectAnswer, isCorrectWrittenAnswer, QuizAttempt } from '../types';"
);

// Update handleDownloadStudentTestCSV
content = content.replace(
  "const ok = !isUnattended && isCorrectAnswer(marked, q.correctAnswer);",
  `const isWritten = selectedQuiz.testType === 'written';
      const ok = !isUnattended && (isWritten ? isCorrectWrittenAnswer(marked, q.correctAnswer) : isCorrectAnswer(marked, q.correctAnswer));`
);

content = content.replace(
  "const questionText = q.question.replace(/\\\"/g, '\"\"');",
  "const questionText = (q.question || q.text || '').replace(/\\\"/g, '\"\"');"
);

fs.writeFileSync(path, content);
console.log("lookup 1 patched");
