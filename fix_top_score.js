import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

content = content.replace(
  /const totalScore = latestRecord\.score \|\| 0;/g,
  `const internalsSum = latestRecord.internals ? Object.values(latestRecord.internals).reduce((acc: any, v: any) => acc + (Number(v) || 0), 0) : 0;
       const totalScore = (latestRecord.score || 0) + (internalsSum as number);`
);

content = content.replace(
  /const maxScore = latestRecord\.maxScore \|\| 100;/g,
  `const maxScore = (latestRecord.maxScore || 100) + (latestRecord.internals ? Object.keys(latestRecord.internals).length * 25 : 0);`
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
