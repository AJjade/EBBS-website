import fs from 'fs';
let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

content = content.replace(
  '          answers: r.answers',
  '          answers: r.answers,\n          testSetId: r.testSetId'
);

content = content.replace(
  '           answers: latestRecord.answers',
  '           answers: latestRecord.answers,\n           testSetId: latestRecord.testSetId'
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
