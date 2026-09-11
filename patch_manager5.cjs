const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

const targetEditStr = `
                                       <input 
                                         type="text"
                                         value={ans as string}
                                         onChange={e => setEditForm({...editForm, answers: {...editForm.answers, [q]: e.target.value.toUpperCase()}})}
                                         className="w-10 border text-center uppercase"
                                         maxLength={1}
                                       />
`;

const replaceEditStr = `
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
`;

// wait, the actual text in the file uses different spacing:
content = content.replace(
  /<input\s*type="text"\s*value=\{ans as string\}\s*onChange=\{e => setEditForm\(\{\.\.\.editForm, answers: \{\.\.\.editForm\.answers, \[q\]: e\.target\.value\.toUpperCase\(\)\}\}\)\}\s*className="w-10 border text-center uppercase"\s*maxLength=\{1\}\s*\/>/m,
  replaceEditStr.trim()
);

fs.writeFileSync(path, content);
console.log("manager part 5 patched");
