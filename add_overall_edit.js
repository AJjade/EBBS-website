import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

const stateAdd = `
  const [editingOverall, setEditingOverall] = useState(false);
  const [overallForm, setOverallForm] = useState({ score: 0, maxScore: 100 });
`;
content = content.replace(
  'const [savingEdit, setSavingEdit] = useState(false);',
  'const [savingEdit, setSavingEdit] = useState(false);\n' + stateAdd
);

const importSave = `import { getQuizDefinitions, getOfflineStudentResults, getOfflineTestSets, getQuizAttemptsByStudent, getOfflineStudentResultsByStudent, deleteQuizAttempt, removeOfflineStudentResult, updateOfflineStudentResult, updateQuizAttemptRecord, saveOfflineStudentResult } from '../firebase';`;
content = content.replace(
  /import \{ getQuizDefinitions.* \} from '\.\.\/firebase';/,
  importSave
);

const funcAdd = `
  const handleEditOverallClick = () => {
    setOverallForm({
      score: student.totalScore || ((student.quiz1Mark || 0) + (student.quiz2Mark || 0) + (student.offlineExamMark || 0)),
      maxScore: student.maxScore || (selectedQuiz?.questions.length || 100)
    });
    setEditingOverall(true);
  };

  const handleSaveOverall = async () => {
    setSavingEdit(true);
    try {
      if (historyRecords && historyRecords.length > 0) {
        const latestRecord = historyRecords[0];
        const dataToUpdate: any = {};
        
        // We set maxScoreOverride
        dataToUpdate.maxScoreOverride = Number(overallForm.maxScore);
        
        // For score, we want the final total score to be overallForm.score
        // So we subtract internalsSum if there are internals, or just set it directly if we assume they want to override the whole thing.
        // Wait, if they override the total score, they probably just want the final score to be what they type.
        // But getStudent adds internalsSum to it.
        const internalsSum = latestRecord.internals ? Object.values(latestRecord.internals).reduce((acc: any, v: any) => acc + (Number(v) || 0), 0) : 0;
        const newBaseScore = Number(overallForm.score) - (internalsSum as number);
        
        if (latestRecord.type === 'offline') {
           dataToUpdate.offlineScore = newBaseScore;
           await updateOfflineStudentResult(latestRecord.id, dataToUpdate);
        } else {
           dataToUpdate.score = newBaseScore;
           await updateQuizAttemptRecord(latestRecord.id, dataToUpdate);
        }
      } else {
        // No history record, create a manual override
        const overrideRecord = {
          id: 'manual_override_' + student.registrationNumber + '_' + Date.now(),
          testSetId: 'manual_override',
          registrationNumber: student.registrationNumber,
          name: student.name,
          internals: {},
          answers: {},
          offlineScore: Number(overallForm.score),
          totalScore: Number(overallForm.score),
          createdAt: new Date().toISOString(),
          titleOverride: 'Manual Override',
          maxScoreOverride: Number(overallForm.maxScore)
        };
        await saveOfflineStudentResult(overrideRecord as any);
      }
      setEditingOverall(false);
      loadHistory(lookupValue.trim());
    } catch(e) {
      console.error(e);
      alert('Failed to save overall score.');
    }
    setSavingEdit(false);
  };
`;

const insertIndex = content.indexOf('const handleDeleteHistoryRecord = async');
content = content.substring(0, insertIndex) + funcAdd + '\n  ' + content.substring(insertIndex);

const jsxEditIcon = `
<div className="text-[10px] font-bold tracking-[0.2em] uppercase mb-2 text-[#5a5a40] flex items-center justify-center">
  Total Cumulative Score
  {currentUser?.role === 'admin' && (
    <button onClick={handleEditOverallClick} className="ml-2 text-[#b87333] hover:text-[#8a2020] transition-colors" title="Edit Total Score">
      <Edit2 className="h-3 w-3" />
    </button>
  )}
</div>
`;

content = content.replace(
  /<div className="text-\[10px\] font-bold tracking-\[0\.2em\] uppercase mb-2 text-\[#5a5a40\]">Total Cumulative Score<\/div>/,
  jsxEditIcon
);

const jsxModal = `
{editingOverall && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div className="bg-white border border-[#1a1a1a]/10 w-full max-w-sm p-6 relative">
      <button onClick={() => setEditingOverall(false)} className="absolute top-4 right-4 text-[#1a1a1a]/40 hover:text-[#1a1a1a]">
        <X className="h-5 w-5" />
      </button>
      <h3 className="font-serif italic font-bold text-xl mb-4 text-[#1a1a1a]">Override Total Score</h3>
      <div className="space-y-4">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">Total Score</label>
          <input type="number" value={overallForm.score} onChange={e => setOverallForm({...overallForm, score: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#b87333] outline-none text-sm font-medium font-mono" />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">Max Score</label>
          <input type="number" value={overallForm.maxScore} onChange={e => setOverallForm({...overallForm, maxScore: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#b87333] outline-none text-sm font-medium font-mono" />
        </div>
        <div className="mt-6">
          <button onClick={handleSaveOverall} disabled={savingEdit} className="w-full bg-[#1a1a1a] text-white font-bold uppercase tracking-widest text-[10px] py-3 hover:bg-[#b87333] transition-colors disabled:opacity-50">
            {savingEdit ? 'Saving...' : 'Save Override'}
          </button>
        </div>
      </div>
    </div>
  </div>
)}
`;

content = content.replace(
  '{editingRecord && (',
  jsxModal + '\n{editingRecord && ('
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
