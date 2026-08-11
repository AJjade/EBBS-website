import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

content = content.replace(
  "import { getQuizDefinitions, getOfflineStudentResults, getOfflineTestSets, getQuizAttemptsByStudent, getOfflineStudentResultsByStudent, deleteQuizAttempt, removeOfflineStudentResult } from '../firebase';",
  "import { getQuizDefinitions, getOfflineStudentResults, getOfflineTestSets, getQuizAttemptsByStudent, getOfflineStudentResultsByStudent, deleteQuizAttempt, removeOfflineStudentResult, updateOfflineStudentResult, updateQuizAttemptRecord } from '../firebase';"
);

// Add state
const stateToAdd = `
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [editForm, setEditForm] = useState({ title: '', score: 0, maxScore: 100, date: '' });
  const [savingEdit, setSavingEdit] = useState(false);
`;
content = content.replace(
  'const [loadingHistory, setLoadingHistory] = useState(false);',
  'const [loadingHistory, setLoadingHistory] = useState(false);' + stateToAdd
);

// Add handleSaveEditHistoryRecord
const funcsToAdd = `
  const handleEditClick = (rec: any) => {
    setEditingRecord(rec);
    setEditForm({
      title: rec.title || '',
      score: rec.score || 0,
      maxScore: rec.maxScore || 100,
      date: rec.date ? new Date(rec.date).toISOString().slice(0, 10) : ''
    });
  };

  const handleSaveEditHistoryRecord = async () => {
    if (!editingRecord) return;
    setSavingEdit(true);
    try {
      const dataToUpdate: any = {};
      if (editForm.title) dataToUpdate.titleOverride = editForm.title;
      if (editForm.score !== undefined) {
         if (editingRecord.type === 'offline') dataToUpdate.offlineScore = Number(editForm.score);
         else dataToUpdate.score = Number(editForm.score);
      }
      if (editForm.maxScore !== undefined) dataToUpdate.maxScoreOverride = Number(editForm.maxScore);
      if (editForm.date) {
         dataToUpdate.createdAt = new Date(editForm.date + "T00:00:00Z");
         // For online:
         if (editingRecord.type === 'online') {
            dataToUpdate.completedAt = new Date(editForm.date + "T00:00:00Z").toISOString();
         }
      }

      if (editingRecord.type === 'offline') {
        await updateOfflineStudentResult(editingRecord.id, dataToUpdate);
      } else {
        await updateQuizAttemptRecord(editingRecord.id, dataToUpdate);
      }
      
      setEditingRecord(null);
      loadHistory(lookupValue.trim());
    } catch(e) {
      console.error(e);
      alert('Failed to save record.');
    }
    setSavingEdit(false);
  };
`;

const insertIndex = content.indexOf('const handleDeleteHistoryRecord = async');
content = content.substring(0, insertIndex) + funcsToAdd + '\n  ' + content.substring(insertIndex);

// Add titleOverride / maxScoreOverride in loadHistory mapping
content = content.replace(
    /let title = testSet \? testSet\.title : 'Offline Test';/g,
    `let title = r.titleOverride || (testSet ? testSet.title : 'Offline Test');`
);
content = content.replace(
    /maxScore: testSet\?\.questions\.length \|\| 100,/g,
    `maxScore: r.maxScoreOverride || (testSet?.questions.length || 100),`
);

// Same for online if we want
content = content.replace(
    /title: 'Online Assessment',/g,
    `title: r.titleOverride || 'Online Assessment',`
);
content = content.replace(
    /maxScore: 100,/g,
    `maxScore: r.maxScoreOverride || 100,`
);

// Update table to show Edit button and Modal
// Replace the historyRecords map content
const TR_PATTERN = /<tr key=\{`\$\{rec\.type\}-\$\{rec\.id\}-\$\{i\}`\} className="hover:bg-stone-50 transition-colors">[\s\S]*?<\/tr>/g;
const newRow = `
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
  <td className="py-3 px-3 font-mono font-bold">
    {rec.score + (rec.internals ? Object.values(rec.internals).reduce((s: any, v: any) => s + Number(v), 0) : 0)} <span className="text-[#5a5a40] font-normal text-[10px]">/ {rec.maxScore + (rec.internals ? Object.keys(rec.internals).length * 25 : 0)}</span>
  </td>
  {currentUser?.role === 'admin' && (
    <td className="py-3 px-3 text-right whitespace-nowrap">
      <button
        onClick={() => handleEditClick(rec)}
        className="text-[#b87333] hover:bg-[#f5f5f0] p-1.5 rounded transition-colors inline-block mr-2"
        title="Edit Record"
      >
        <span className="text-xs font-bold uppercase tracking-wider">Edit</span>
      </button>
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
`;
content = content.replace(TR_PATTERN, newRow);

// Add Edit Modal at the end of the history area
const MODAL = `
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
`;

content = content.replace(/<\/div>\s*<\/div>\s*\)\}\s*<\/div>\s*\)\}\s*<\/div>/, `</div>\n                )}` + MODAL + `\n              </div>\n            </div>\n          )}\n        </div>\n      )}\n    </div>`);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
