import fs from 'fs';
let content = fs.readFileSync('src/components/OfflineTestManager.tsx', 'utf8');

// The denominator in the total score column:
// / {(testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100) + (res.internals ? Object.keys(res.internals).length * 25 : 0)}
content = content.replace(
  /\/ \{\(testSets\.find\(t=>t\.id===selectedTestSetId\)\?\.questions\.length \|\| 100\) \+ \(res\.internals \? Object\.keys\(res\.internals\)\.length \* 25 : 0\)\}/g,
  "/ {(res.maxScoreOverride || (testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100)) + (res.internals ? Object.keys(res.internals).length * 25 : 0)}"
);

// Also the denominator in the answers column:
// / {testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100}
content = content.replace(
  /\/ \{testSets\.find\(t=>t\.id===selectedTestSetId\)\?\.questions\.length \|\| 100\}/g,
  "/ {res.maxScoreOverride || (testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100)}"
);

fs.writeFileSync('src/components/OfflineTestManager.tsx', content);
