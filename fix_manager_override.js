import fs from 'fs';

let content = fs.readFileSync('src/components/OfflineTestManager.tsx', 'utf8');

// Add Settings import
content = content.replace(
  /import \{ Trash2, Edit2, Save, X, Plus, Upload, CheckCircle2 \} from 'lucide-react';/,
  "import { Trash2, Edit2, Save, X, Plus, Upload, CheckCircle2, Settings } from 'lucide-react';"
);

// Add state for override modal
const stateAdd = `
  const [overridingResultId, setOverridingResultId] = useState<string | null>(null);
  const [overrideForm, setOverrideForm] = useState({ score: 0, maxScore: 100 });
`;
content = content.replace(
  'const [editForm, setEditForm] = useState<any>({});',
  'const [editForm, setEditForm] = useState<any>({});\n' + stateAdd
);

// Add startOverride and saveOverride
const funcsAdd = `
  const startOverride = (res: OfflineStudentResult) => {
    setOverridingResultId(res.id);
    const testSet = testSets.find(t => t.id === selectedTestSetId);
    
    // We want the current total score, without internals? Actually totalScore is what we display.
    // In ResultLookup, totalScore includes internals.
    // We should let them override the base offlineScore or the maxScoreOverride
    
    setOverrideForm({
      score: res.totalScore || res.offlineScore || 0,
      maxScore: res.maxScoreOverride || (testSet?.questions.length || 100)
    });
  };

  const handleSaveOverride = async () => {
    if (!overridingResultId || !selectedTestSetId) return;
    setLoading(true);
    const resToEdit = results.find(r => r.id === overridingResultId);
    if (resToEdit) {
       // Similar to ResultLookup, we subtract internals to store base score
       const internalsSum = resToEdit.internals ? Object.values(resToEdit.internals).reduce((acc: any, v: any) => acc + (Number(v) || 0), 0) : 0;
       const newBaseScore = Number(overrideForm.score) - (internalsSum as number);
       
       const updatedResult = { 
          ...resToEdit, 
          offlineScore: newBaseScore,
          totalScore: Number(overrideForm.score),
          maxScoreOverride: Number(overrideForm.maxScore)
       };
       await saveOfflineStudentResult(updatedResult);
       await fetchResults(selectedTestSetId);
    }
    setOverridingResultId(null);
    setLoading(false);
  };
`;

const insertIndex = content.indexOf('const startEditing =');
content = content.substring(0, insertIndex) + funcsAdd + '\n  ' + content.substring(insertIndex);

// Add override button in the table actions
const actionButtons = `
                             <div className="flex justify-end space-x-2">
                               <button onClick={() => startOverride(res)} className="p-1.5 text-[#b87333] hover:bg-[#f5f5f0]" title="Override Total Score"><Settings className="h-4 w-4" /></button>
                               <button onClick={() => startEditing(res)} className="p-1.5 text-[#5a5a40] hover:bg-[#e0e0d5]" title="Edit"><Edit2 className="h-4 w-4" /></button>
                               <button onClick={() => handleDeleteResult(res.id)} className="p-1.5 text-[#8a2020] hover:bg-[#fbf0f0]" title="Delete"><Trash2 className="h-4 w-4" /></button>
                             </div>
`;
content = content.replace(
  /<div className="flex justify-end space-x-2">\s*<button onClick=\{\(\) => startEditing\(res\)\} className="p-1\.5 text-\[#5a5a40\] hover:bg-\[#e0e0d5\]" title="Edit"><Edit2 className="h-4 w-4" \/><\/button>\s*<button onClick=\{\(\) => handleDeleteResult\(res\.id\)\} className="p-1\.5 text-\[#8a2020\] hover:bg-\[#fbf0f0\]" title="Delete"><Trash2 className="h-4 w-4" \/><\/button>\s*<\/div>/,
  actionButtons
);

// Add override modal
const modal = `
      {overridingResultId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white border border-[#1a1a1a]/10 w-full max-w-sm p-6 relative">
            <button onClick={() => setOverridingResultId(null)} className="absolute top-4 right-4 text-[#1a1a1a]/40 hover:text-[#1a1a1a]">
              <X className="h-5 w-5" />
            </button>
            <h3 className="font-serif italic font-bold text-xl mb-4 text-[#1a1a1a]">Override Score</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">Total Score (incl. internals)</label>
                <input type="number" value={overrideForm.score} onChange={e => setOverrideForm({...overrideForm, score: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#b87333] outline-none text-sm font-medium font-mono" />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">Max Score Base (excl. internals max)</label>
                <input type="number" value={overrideForm.maxScore} onChange={e => setOverrideForm({...overrideForm, maxScore: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#b87333] outline-none text-sm font-medium font-mono" />
              </div>
              <div className="mt-6">
                <button onClick={handleSaveOverride} disabled={loading} className="w-full bg-[#1a1a1a] text-white font-bold uppercase tracking-widest text-[10px] py-3 hover:bg-[#b87333] transition-colors disabled:opacity-50">
                  {loading ? 'Saving...' : 'Save Override'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
`;

content = content.replace(
  '    </div>\n  )\n}\n',
  modal + '    </div>\n  )\n}\n'
);

fs.writeFileSync('src/components/OfflineTestManager.tsx', content);
