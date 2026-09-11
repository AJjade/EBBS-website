const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes('newTestType, setNewTestType')) {
  content = content.replace(
    "const [newTestTitle, setNewTestTitle] = useState('');",
    "const [newTestTitle, setNewTestTitle] = useState('');\\n  const [newTestType, setNewTestType] = useState<'mcq' | 'written'>('mcq');"
  );
}

// Ensure state reset
content = content.replace(
  "setNewTestTitle('');\\n                setNewTestMaxScoreOverride('');",
  "setNewTestTitle('');\\n                setNewTestMaxScoreOverride('');\\n                setNewTestType('mcq');"
);

// Populate state when editing
if (!content.includes('setNewTestType(testSet.testType ||')) {
  content = content.replace(
    "setNewTestTitle(testSet.title);",
    "setNewTestTitle(testSet.title);\\n    setNewTestType(testSet.testType || 'mcq');"
  );
}

// Fix uppercase correctAnswer
content = content.replace(
  "correctAnswer: aObj.correctAnswer.toUpperCase(),",
  "correctAnswer: newTestType === 'written' ? aObj.correctAnswer : aObj.correctAnswer.toUpperCase(),"
);

// Update Test Set creation
content = content.replace(
  "const newTestSet: OfflineTestSet = {\\n      id: editingTestSetId || Date.now().toString(),\\n      title: newTestTitle,",
  "const newTestSet: OfflineTestSet = {\\n      id: editingTestSetId || Date.now().toString(),\\n      title: newTestTitle,\\n      testType: newTestType,"
);

// Add select to UI
const typeUI = `
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                 <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Test Type</label>
                 <select
                   value={newTestType}
                   onChange={e => setNewTestType(e.target.value as 'mcq' | 'written')}
                   className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-sm focus:outline-none focus:border-[#b87333]"
                 >
                   <option value="mcq">Multiple Choice</option>
                   <option value="written">One Word / Written Answer</option>
                 </select>
               </div>
               <div>
                 <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Max Score Override (Optional)</label>
`;
if (!content.includes('Test Type</label>')) {
  // It seems maxScoreOverride is currently missing or somewhere else. Let's find out how the UI is laid out.
}

fs.writeFileSync(path, content);
console.log("manager part 1 patched");
