import fs from 'fs';
let content = fs.readFileSync('src/components/OfflineTestManager.tsx', 'utf8');

// Add state for maxScoreOverride
content = content.replace(
  "  const [newTestTitle, setNewTestTitle] = useState('');",
  "  const [newTestTitle, setNewTestTitle] = useState('');\n  const [newTestMaxScoreOverride, setNewTestMaxScoreOverride] = useState<number | ''>('');"
);

// Reset state
content = content.replace(
  /setNewTestTitle\(''\);/g,
  "setNewTestTitle('');\n    setNewTestMaxScoreOverride('');"
);

// handleEditTestSet
content = content.replace(
  "setNewTestTitle(testSet.title);",
  "setNewTestTitle(testSet.title);\n    setNewTestMaxScoreOverride(testSet.maxScoreOverride || '');"
);

// handleCreateTestSet
content = content.replace(
  "title: newTestTitle.trim(),",
  "title: newTestTitle.trim(),\n      maxScoreOverride: newTestMaxScoreOverride ? Number(newTestMaxScoreOverride) : undefined,"
);

// form UI
const maxScoreInput = `
             <div>
               <label className="block text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-2">
                 Custom Max Score (Optional)
               </label>
               <input 
                 type="number"
                 placeholder="e.g. 150 (Leave empty to use question count)"
                 value={newTestMaxScoreOverride}
                 onChange={e => setNewTestMaxScoreOverride(e.target.value)}
                 className="w-full border border-[#1a1a1a]/10 px-4 py-3 text-sm focus:border-[#b87333] focus:outline-none"
               />
               <p className="text-[10px] text-[#5a5a40] mt-1">If set, this will be used as the base exam max score instead of the number of questions.</p>
             </div>
`;

content = content.replace(
  /(<form onSubmit=\{handleCreateTestSet\} className="space-y-4">\s*<div>\s*<label className="block text-\[10px\] font-bold uppercase tracking-wider text-\[#5a5a40\] mb-2">\s*Test Set Title\s*<\/label>[\s\S]*?<\/div>)/,
  `$1\n${maxScoreInput}`
);

// Change the display of Max Score everywhere.
// Find: testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100
// Replace: (testSets.find(t=>t.id===selectedTestSetId)?.maxScoreOverride || testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100)

content = content.replace(
  /testSets\.find\(t=>t\.id===selectedTestSetId\)\?\.questions\.length \|\| 100/g,
  "(testSets.find(t=>t.id===selectedTestSetId)?.maxScoreOverride || testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100)"
);

fs.writeFileSync('src/components/OfflineTestManager.tsx', content);
