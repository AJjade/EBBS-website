const fs = require('fs');

const path = 'src/components/ResultLookup.tsx';
let content = fs.readFileSync(path, 'utf8');

const targetCSVStr = `
      const isUnattended = marked.startsWith('—');
      const isWritten = selectedQuiz.testType === 'written';
      const ok = !isUnattended && (isWritten ? isCorrectWrittenAnswer(marked, q.correctAnswer) : isCorrectAnswer(marked, q.correctAnswer));
      const status = ok ? 'Correct' : (isUnattended ? 'Unattended' : 'Incorrect');
      
      const questionText = (q.question || q.text || '').replace(/\\"/g, '""');
      
      return \`"\${qNum}","\${marked.replace(/\\"/g, '""')}","\${q.correctAnswer.replace(/\\"/g, '""')}","\${status}","\${questionText}"\`;
`;

const replaceCSVStr = `
      const isUnattended = marked.startsWith('—');
      const isWritten = selectedQuiz.testType === 'written';
      const isPreGraded = selectedQuiz.testType === 'pregraded_written';
      
      let status = '';
      let key = q.correctAnswer || '';
      
      if (isPreGraded) {
          status = student.answerStatuses?.[\`Q\${qNum}\`] || (isUnattended ? 'Unattended' : 'Incorrect');
          key = student.correctAnswers?.[\`Q\${qNum}\`] || '';
      } else {
          const ok = !isUnattended && (isWritten ? isCorrectWrittenAnswer(marked, q.correctAnswer) : isCorrectAnswer(marked, q.correctAnswer));
          status = ok ? 'Correct' : (isUnattended ? 'Unattended' : 'Incorrect');
      }
      
      const questionText = (q.question || q.text || '').replace(/\\"/g, '""');
      
      return \`"\${qNum}","\${marked.replace(/\\"/g, '""')}","\${key.replace(/\\"/g, '""')}","\${status}","\${questionText}"\`;
`;
content = content.replace(targetCSVStr.trim(), replaceCSVStr.trim());

const targetRenderStr = `
                          const isWritten = selectedQuiz.testType === 'written';
                          const isUnattended = marked.startsWith('—');
                          const ok = !isUnattended && (isWritten ? isCorrectWrittenAnswer(marked, q.correctAnswer) : isCorrectAnswer(marked, q.correctAnswer));
                          const correctAnswers = q.correctAnswer ? q.correctAnswer.split(/[\\s,;/|]+|or/gi).map((s: string) => s.trim().toUpperCase()).filter(Boolean) : [];
                          const displayCorrectAnswer = isWritten ? q.correctAnswer.split('|').join(' / ') : q.correctAnswer;
                          
                          return (
                            <tr key={idx} className={\`hover:bg-[#f5f5f0]/50 transition-colors \${!ok ? 'bg-[#fbf0f0]/30' : ''}\`}>
                              <td className="py-3 px-4 font-mono font-bold text-[#1a1a1a] align-top">Q{qNum}</td>
                              <td className={\`py-3 px-4 font-medium align-top \${ok ? 'text-[#2d6b2a]' : (isUnattended ? 'text-[#5a5a40]' : 'text-[#8a2020]')}\`}>
                                <span className="font-bold">{marked}</span>
                                {!isWritten && q.options && q.options[marked as 'A'|'B'|'C'|'D'] ? <div className="text-[10px] mt-0.5 opacity-80">{q.options[marked as 'A'|'B'|'C'|'D']}</div> : null}
                              </td>
                              <td className="py-3 px-4 font-mono text-[#5a5a40] align-top">
                                <span className="font-bold">{displayCorrectAnswer}</span>
                                {!isWritten && q.options && correctAnswers.length > 0 ? (
                                  <div className="text-[10px] mt-0.5 font-sans opacity-80">
                                    {correctAnswers.map((ca: string) => q.options && q.options[ca as 'A'|'B'|'C'|'D']).filter(Boolean).join(' / ')}
                                  </div>
                                ) : null}
                              </td>
                              <td className="py-3 px-4 text-center align-top">
                                {ok ? <Check className="h-4 w-4 text-[#2d6b2a] mx-auto" /> : (isUnattended ? <span className="text-[#5a5a40] text-[10px] uppercase font-bold tracking-widest">—</span> : <X className="h-4 w-4 text-[#8a2020] mx-auto" />)}
                              </td>
`;

const replaceRenderStr = `
                          const isWritten = selectedQuiz.testType === 'written';
                          const isPreGraded = selectedQuiz.testType === 'pregraded_written';
                          const isUnattended = marked.startsWith('—') || (isPreGraded && student.answerStatuses?.[\`Q\${qNum}\`]?.toLowerCase() === 'blank');
                          
                          let ok = false;
                          let statusStr = '';
                          let displayCorrectAnswer = '';

                          if (isPreGraded) {
                              statusStr = student.answerStatuses?.[\`Q\${qNum}\`] || (isUnattended ? 'Unattended' : 'Incorrect');
                              ok = statusStr.toLowerCase() === 'correct';
                              displayCorrectAnswer = student.correctAnswers?.[\`Q\${qNum}\`] || '';
                          } else {
                              ok = !isUnattended && (isWritten ? isCorrectWrittenAnswer(marked, q.correctAnswer) : isCorrectAnswer(marked, q.correctAnswer));
                              displayCorrectAnswer = isWritten ? q.correctAnswer.split('|').join(' / ') : q.correctAnswer;
                              statusStr = ok ? 'Correct' : (isUnattended ? 'Unattended' : 'Incorrect');
                          }
                          
                          const correctAnswers = q.correctAnswer ? q.correctAnswer.split(/[\\s,;/|]+|or/gi).map((s: string) => s.trim().toUpperCase()).filter(Boolean) : [];
                          
                          return (
                            <tr key={idx} className={\`hover:bg-[#f5f5f0]/50 transition-colors \${!ok ? 'bg-[#fbf0f0]/30' : ''}\`}>
                              <td className="py-3 px-4 font-mono font-bold text-[#1a1a1a] align-top">Q{qNum}</td>
                              <td className={\`py-3 px-4 font-medium align-top \${ok ? 'text-[#2d6b2a]' : (isUnattended ? 'text-[#5a5a40]' : 'text-[#8a2020]')}\`}>
                                <span className="font-bold">{marked}</span>
                                {!(isWritten || isPreGraded) && q.options && q.options[marked as 'A'|'B'|'C'|'D'] ? <div className="text-[10px] mt-0.5 opacity-80">{q.options[marked as 'A'|'B'|'C'|'D']}</div> : null}
                              </td>
                              <td className="py-3 px-4 font-mono text-[#5a5a40] align-top">
                                <span className="font-bold">{displayCorrectAnswer}</span>
                                {!(isWritten || isPreGraded) && q.options && correctAnswers.length > 0 ? (
                                  <div className="text-[10px] mt-0.5 font-sans opacity-80">
                                    {correctAnswers.map((ca: string) => q.options && q.options[ca as 'A'|'B'|'C'|'D']).filter(Boolean).join(' / ')}
                                  </div>
                                ) : null}
                              </td>
                              <td className="py-3 px-4 text-center align-top">
                                {ok ? <Check className="h-4 w-4 text-[#2d6b2a] mx-auto" /> : ((isUnattended || statusStr.toLowerCase() === 'blank') ? <span className="text-[#5a5a40] text-[10px] uppercase font-bold tracking-widest">—</span> : <X className="h-4 w-4 text-[#8a2020] mx-auto" />)}
                              </td>
`;

content = content.replace(targetRenderStr.trim(), replaceRenderStr.trim());

content = content.replace(
  /{!isWritten && q.options && \(/g,
  "{!(isWritten || isPreGraded) && q.options && ("
);

fs.writeFileSync(path, content);
console.log("Lookup display patched");
