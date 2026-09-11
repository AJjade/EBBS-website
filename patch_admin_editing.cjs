const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

const targetEditUI = `
                         {(testSets.find(t=>t.id===selectedTestSetId)?.questions?.length || 0) > 0 && (
                           <td className="p-3">
                              <span className="font-bold text-[#b87333]">{res.offlineScore}</span> / {(testSets.find(t=>t.id===selectedTestSetId)?.maxScoreOverride || testSets.find(t=>t.id===selectedTestSetId)?.questions?.length || 0)}
                              {isEditing && (
                                <div className="mt-2 p-2 bg-[#f5f5f0] border border-[#1a1a1a]/10 max-h-32 overflow-y-auto font-mono text-[10px]">
                                  {Object.entries(editForm.answers).sort((a,b)=>parseInt(a[0].replace('Q',''))-parseInt(b[0].replace('Q',''))).map(([q, ans]) => (
                                     <div key={q} className="flex items-center justify-between mb-1">
                                       <span>{q}</span>
                                       <input 
                                         type="text"
                                         value={ans as string}
                                         onChange={e => {
                                            const isWritten = testSets.find(t => t.id === selectedTestSetId)?.testType === 'written';
                                            setEditForm({...editForm, answers: {...editForm.answers, [q]: isWritten ? e.target.value : e.target.value.toUpperCase()}})
                                         }}
                                         className={\`border px-1 \${testSets.find(t => t.id === selectedTestSetId)?.testType === 'written' ? 'w-24 text-left' : 'w-10 text-center uppercase'}\`}
                                         maxLength={testSets.find(t => t.id === selectedTestSetId)?.testType === 'written' ? undefined : 1}
                                       />
                                     </div>
                                  ))}
                                </div>
                              )}
                           </td>
                         )}
`;

const replaceEditUI = `
                         {((testSets.find(t=>t.id===selectedTestSetId)?.questions?.length || 0) > 0 || testSets.find(t=>t.id===selectedTestSetId)?.testType === 'pregraded_written') && (
                           <td className="p-3">
                              <span className="font-bold text-[#b87333]">{res.offlineScore}</span> / {res.maxScoreOverride || testSets.find(t=>t.id===selectedTestSetId)?.maxScoreOverride || testSets.find(t=>t.id===selectedTestSetId)?.questions?.length || 0}
                              {isEditing && testSets.find(t=>t.id===selectedTestSetId)?.testType === 'pregraded_written' && (
                                 <div className="mt-2 mb-2 flex items-center space-x-2 text-xs">
                                     <input type="number" value={editForm.offlineScore} onChange={e => {
                                        const newScore = parseFloat(e.target.value)||0;
                                        setEditForm({...editForm, offlineScore: newScore, totalScore: newScore + Object.values(editForm.internals || {}).reduce((s,v)=>s+(v||0),0)});
                                     }} className="w-16 border px-1" />
                                     <span>/</span>
                                     <input type="number" value={editForm.maxScoreOverride || ''} onChange={e => setEditForm({...editForm, maxScoreOverride: parseFloat(e.target.value)||undefined})} className="w-16 border px-1" />
                                 </div>
                              )}
                              {isEditing && (
                                <div className="mt-2 p-2 bg-[#f5f5f0] border border-[#1a1a1a]/10 max-h-48 overflow-y-auto font-mono text-[10px]">
                                  {Object.entries(editForm.answers).sort((a,b)=>parseInt(a[0].replace('Q',''))-parseInt(b[0].replace('Q',''))).map(([q, ans]) => {
                                     const testSet = testSets.find(t => t.id === selectedTestSetId);
                                     const isPreGraded = testSet?.testType === 'pregraded_written';
                                     const isWritten = testSet?.testType === 'written';
                                     return (
                                     <div key={q} className="flex items-center justify-between mb-1 space-x-1">
                                       <span>{q}</span>
                                       <input 
                                         type="text"
                                         value={ans as string}
                                         onChange={e => {
                                            setEditForm({...editForm, answers: {...editForm.answers, [q]: (isWritten || isPreGraded) ? e.target.value : e.target.value.toUpperCase()}})
                                         }}
                                         className={\`border px-1 \${(isWritten || isPreGraded) ? 'w-24 text-left' : 'w-10 text-center uppercase'}\`}
                                         maxLength={(isWritten || isPreGraded) ? undefined : 1}
                                         placeholder="Ans"
                                       />
                                       {isPreGraded && (
                                          <>
                                            <input 
                                                type="text" 
                                                value={(editForm.correctAnswers && editForm.correctAnswers[q]) || ''} 
                                                onChange={e => setEditForm({...editForm, correctAnswers: {...editForm.correctAnswers, [q]: e.target.value}})} 
                                                className="border px-1 w-24 text-left"
                                                placeholder="Key"
                                            />
                                            <input 
                                                type="text" 
                                                value={(editForm.answerStatuses && editForm.answerStatuses[q]) || ''} 
                                                onChange={e => setEditForm({...editForm, answerStatuses: {...editForm.answerStatuses, [q]: e.target.value}})} 
                                                className="border px-1 w-20 text-left"
                                                placeholder="Status"
                                            />
                                          </>
                                       )}
                                     </div>
                                     );
                                  })}
                                </div>
                              )}
                           </td>
                         )}
`;

content = content.replace(targetEditUI.trim(), replaceEditUI.trim());
fs.writeFileSync(path, content);
console.log("admin edit UI patched");
