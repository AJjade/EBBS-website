import fs from 'fs';
let content = fs.readFileSync('src/components/OfflineTestManager.tsx', 'utf8');

content = content.replace(
  /<th>Q1-Q\{\(testSets\.find\(t=>t\.id===selectedTestSetId\)\?\.maxScoreOverride \|\| testSets\.find\(t=>t\.id===selectedTestSetId\)\?\.questions\.length \|\| 100\)\} Score<\/th>/g,
  '<th className="p-3">Q1-Q{testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100} Score</th>'
);

content = content.replace(
  /<th className="p-3">Q1-Q\{\(testSets\.find\(t=>t\.id===selectedTestSetId\)\?\.maxScoreOverride \|\| testSets\.find\(t=>t\.id===selectedTestSetId\)\?\.questions\.length \|\| 100\)\} Score<\/th>/g,
  '<th className="p-3">Q1-Q{testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100} Score</th>'
);

fs.writeFileSync('src/components/OfflineTestManager.tsx', content);
