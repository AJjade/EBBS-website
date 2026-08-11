import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

const targetStr = `                {expandedSection && !selectedQuiz && (
                   <div className="p-4 text-center text-xs text-stone-500 italic">No Answer Key Definitions Found in Database.</div>
                )}
              </div>
            </div>`;

const historyUI = `
              <div className="w-full text-left bg-white border border-[#1a1a1a]/10 mt-6">
                <button
                  onClick={() => {
                    if (!showHistory) {
                      loadHistory(lookupValue.trim());
                    } else {
                      setShowHistory(false);
                    }
                  }}
                  className="w-full py-4 px-6 bg-[#1a1a1a] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-between transition-colors hover:bg-[#b87333]"
                >
                  <span>{showHistory ? 'Hide Exam History' : 'View Full Exam History'}</span>
                  <ChevronDown className={\`h-4 w-4 transition-transform duration-200 \${showHistory ? 'rotate-180' : ''}\`} />
                </button>
                {showHistory && (
                  <div className="overflow-x-auto p-4 sm:p-6 bg-white">
                    {loadingHistory ? (
                      <div className="text-center text-xs text-[#5a5a40] py-4">Loading history...</div>
                    ) : historyRecords.length === 0 ? (
                      <div className="text-center text-xs text-[#5a5a40] py-4 italic">No exam history found for this student.</div>
                    ) : (
                      <table className="w-full border-collapse text-xs text-left">
                        <thead>
                          <tr className="bg-stone-50 border-b border-[#1a1a1a]/10 text-[#5a5a40] text-[9px] uppercase tracking-widest">
                            <th className="py-2 px-3 font-bold">Date</th>
                            <th className="py-2 px-3 font-bold">Exam Title</th>
                            <th className="py-2 px-3 font-bold">Type</th>
                            <th className="py-2 px-3 font-bold">Score</th>
                            {currentUser?.role === 'admin' && <th className="py-2 px-3 font-bold text-right">Actions</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {historyRecords.map((rec, i) => (
                            <tr key={\`\${rec.type}-\${rec.id}-\${i}\`} className="hover:bg-stone-50 transition-colors">
                              <td className="py-3 px-3 whitespace-nowrap text-[#5a5a40]">
                                {rec.date ? new Date(rec.date).toLocaleDateString('en-GB') : 'N/A'}
                              </td>
                              <td className="py-3 px-3 font-medium text-[#1a1a1a]">
                                {rec.title}
                                {rec.internals && Object.keys(rec.internals).length > 0 && (
                                  <div className="text-[10px] text-[#b87333] mt-0.5">
                                    + {Object.keys(rec.internals).length} internal(s)
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3">
                                <span className={\`inline-block px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest \${rec.type === 'online' ? 'bg-[#e3f2e1] text-[#2d6b2a]' : 'bg-[#f0f0f0] text-[#5a5a40]'}\`}>
                                  {rec.type}
                                </span>
                              </td>
                              <td className="py-3 px-3 font-mono font-bold">
                                {rec.score} <span className="text-[#5a5a40] font-normal text-[10px]">/ {rec.maxScore}</span>
                              </td>
                              {currentUser?.role === 'admin' && (
                                <td className="py-3 px-3 text-right">
                                  <button
                                    onClick={() => handleDeleteHistoryRecord(rec)}
                                    className="text-[#8a2020] hover:bg-[#fbf0f0] p-1.5 rounded transition-colors inline-block"
                                    title="Delete Record"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            </div>`;

if (content.includes("No Answer Key Definitions Found in Database.")) {
  const replacement = `                {expandedSection && !selectedQuiz && (
                   <div className="p-4 text-center text-xs text-stone-500 italic">No Answer Key Definitions Found in Database.</div>
                )}
              </div>` + historyUI;
  content = content.replace(targetStr, replacement);
  fs.writeFileSync('src/components/ResultLookup.tsx', content);
  console.log("Success");
} else {
  console.log("Could not find anchor");
}
