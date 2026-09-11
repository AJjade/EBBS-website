const fs = require('fs');
let content = fs.readFileSync('src/components/OfflineTestManager.tsx', 'utf8');

// The file has literal strings like `useState('');\n  const [newTestType`
content = content.replace(/useState\(''\);\\n  const \[newTestType/g, "useState('');\n  const [newTestType");
content = content.replace(/setNewTestTitle\(''\);\\n                setNewTestMaxScoreOverride/g, "setNewTestTitle('');\n                setNewTestMaxScoreOverride");
content = content.replace(/setNewTestMaxScoreOverride\(''\);\\n                setNewTestType/g, "setNewTestMaxScoreOverride('');\n                setNewTestType");
content = content.replace(/setNewTestTitle\(testSet.title\);\\n    setNewTestType/g, "setNewTestTitle(testSet.title);\n    setNewTestType");
content = content.replace(/const newTestSet: OfflineTestSet = \{\\n      id: editingTestSetId \|\| Date.now\(\).toString\(\),\\n      title: newTestTitle,\\n      testType: newTestType,/g, "const newTestSet: OfflineTestSet = {\n      id: editingTestSetId || Date.now().toString(),\n      title: newTestTitle,\n      testType: newTestType,");

fs.writeFileSync('src/components/OfflineTestManager.tsx', content);

let content2 = fs.readFileSync('src/types.ts', 'utf8');
content2 = content2.replace(/id: string;\\n  testType\?: 'mcq' \| 'written';/g, "id: string;\n  testType?: 'mcq' | 'written';");
fs.writeFileSync('src/types.ts', content2);

let content3 = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');
content3 = content3.replace(/Status,Question\\n';/g, "Status,Question\\n';"); // wait, `header = '...\\n'` should be `\n` inside the string.
// if it's broken, let's see where the error is during build
