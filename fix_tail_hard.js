import fs from 'fs';
let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

// Find the index of "</tbody>"
const tbodyIndex = content.lastIndexOf('</tbody>');
const before = content.substring(0, tbodyIndex);

const correctTail = `</tbody>
                      </table>
                    )}
                  </div>
                )}
                
                {editingRecord && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white border border-[#1a1a1a]/10 w-full max-w-md p-6 relative">
                      <button onClick={() => setEditingRecord(null)} className="absolute top-4 right-4 text-[#1a1a1a]/40 hover:text-[#1a1a1a]">
                        <X className="h-5 w-5" />
                      </button>
                      <h3 className="font-serif italic font-bold text-xl mb-4">Edit Record</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">Title</label>
                          <input type="text" value={editForm.title} onChange={e => setEditForm({...editForm, title: e.target.value})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#b87333] outline-none text-sm font-medium" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">Date</label>
                          <input type="date" value={editForm.date} onChange={e => setEditForm({...editForm, date: e.target.value})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#b87333] outline-none text-sm font-medium" />
                        </div>
                        <div className="flex gap-4">
                          <div className="flex-1">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">Score (Excl. Internals)</label>
                            <input type="number" value={editForm.score} onChange={e => setEditForm({...editForm, score: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#b87333] outline-none text-sm font-medium font-mono" />
                          </div>
                          <div className="flex-1">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">Max Score</label>
                            <input type="number" value={editForm.maxScore} onChange={e => setEditForm({...editForm, maxScore: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#b87333] outline-none text-sm font-medium font-mono" />
                          </div>
                        </div>
                        <div className="mt-6">
                          <button onClick={handleSaveEditHistoryRecord} disabled={savingEdit} className="w-full bg-[#1a1a1a] text-white font-bold uppercase tracking-widest text-[10px] py-3 hover:bg-[#b87333] transition-colors disabled:opacity-50">
                            {savingEdit ? 'Saving...' : 'Save Changes'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
`;

fs.writeFileSync('src/components/ResultLookup.tsx', before + correctTail);
