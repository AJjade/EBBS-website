const fs = require('fs');

const path = 'src/components/ResultLookup.tsx';
let content = fs.readFileSync(path, 'utf8');

const targetStr = `
                          const isUnattended = marked.startsWith('—');
                          const ok = !isUnattended && isCorrectAnswer(marked, q.correctAnswer);
                          const correctAnswers = q.correctAnswer ? q.correctAnswer.split(/[\\s,;/|]+|or/gi).map((s: string) => s.trim().toUpperCase()).filter(Boolean) : [];
`;

const replaceStr = `
                          const isWritten = selectedQuiz.testType === 'written';
                          const isUnattended = marked.startsWith('—');
                          const ok = !isUnattended && (isWritten ? isCorrectWrittenAnswer(marked, q.correctAnswer) : isCorrectAnswer(marked, q.correctAnswer));
                          const correctAnswers = q.correctAnswer ? q.correctAnswer.split(/[\\s,;/|]+|or/gi).map((s: string) => s.trim().toUpperCase()).filter(Boolean) : [];
                          const displayCorrectAnswer = isWritten ? q.correctAnswer.split('|').join(' / ') : q.correctAnswer;
`;

content = content.replace(targetStr.trim(), replaceStr.trim());

// Now fix the display column for Key:
//   <span className="font-bold">{q.correctAnswer}</span>
// -> <span className="font-bold">{displayCorrectAnswer}</span>
content = content.replace(
  '<span className="font-bold">{q.correctAnswer}</span>',
  '<span className="font-bold">{displayCorrectAnswer}</span>'
);

// We need to hide options if it's written
// Replace {q.options && ...} with {!isWritten && q.options && ...}
content = content.replace(
  '{q.options && q.options[marked as \'A\'|\'B\'|\'C\'|\'D\'] ? <div className="text-[10px] mt-0.5 opacity-80">{q.options[marked as \'A\'|\'B\'|\'C\'|\'D\']}</div> : null}',
  '{!isWritten && q.options && q.options[marked as \'A\'|\'B\'|\'C\'|\'D\'] ? <div className="text-[10px] mt-0.5 opacity-80">{q.options[marked as \'A\'|\'B\'|\'C\'|\'D\']}</div> : null}'
);

content = content.replace(
  '{q.options && correctAnswers.length > 0 ? (',
  '{!isWritten && q.options && correctAnswers.length > 0 ? ('
);

content = content.replace(
  '{q.options && (',
  '{!isWritten && q.options && ('
);

fs.writeFileSync(path, content);
console.log("lookup part 2 patched");
