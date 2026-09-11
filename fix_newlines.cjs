const fs = require('fs');

function fixFile(path) {
  let content = fs.readFileSync(path, 'utf8');
  content = content.replace(/split\('[\r\n]+'\)/g, "split('\\n')");
  content = content.replace(/replace\('[\r\n]+'/g, "replace('\\n'");
  content = content.replace(/join\('[\r\n]+'\)/g, "join('\\n')");
  // There are some places like `header + lines.join('\n')`
  // And `const header = '...\\n';`
  content = content.replace(/header \+ lines.join\('[\r\n]+'\)/g, "header + lines.join('\\n')");
  content = content.replace(/Total Score[\r\n]'/g, "Total Score\\n'");
  content = content.replace(/Total Score\\n'/g, "Total Score\\n'");
  
  // Also the useState literal:
  // const [newTestTitle, setNewTestTitle] = useState('');
  // const [newTestType, setNewTestType] = useState<'mcq' | 'written'>('mcq');
  content = content.replace(/useState\(''\);\s*const \[newTestType/g, "useState('');\\n  const [newTestType");
  
  content = content.replace(/setNewTestTitle\(''\);\s*setNewTestMaxScoreOverride/g, "setNewTestTitle('');\\n                setNewTestMaxScoreOverride");
  content = content.replace(/setNewTestMaxScoreOverride\(''\);\s*setNewTestType/g, "setNewTestMaxScoreOverride('');\\n                setNewTestType");
  content = content.replace(/setNewTestTitle\(testSet.title\);\s*setNewTestType/g, "setNewTestTitle(testSet.title);\\n    setNewTestType");
  content = content.replace(/const newTestSet: OfflineTestSet = \{\s*id: editingTestSetId \|\| Date.now\(\).toString\(\),\s*title: newTestTitle,\s*testType: newTestType,/g, "const newTestSet: OfflineTestSet = {\\n      id: editingTestSetId || Date.now().toString(),\\n      title: newTestTitle,\\n      testType: newTestType,");

  fs.writeFileSync(path, content);
}

fixFile('src/components/OfflineTestManager.tsx');
console.log("fixed");
