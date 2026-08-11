import fs from 'fs';
let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

// Replace multiple occurrences of testSetId: r.testSetId
content = content.replace(/testSetId: r\.testSetId(,\s*testSetId: r\.testSetId)+/g, 'testSetId: r.testSetId');

// Replace multiple occurrences of testSetId: latestRecord.testSetId
content = content.replace(/testSetId: latestRecord\.testSetId(,\s*testSetId: latestRecord\.testSetId)+/g, 'testSetId: latestRecord.testSetId');

fs.writeFileSync('src/components/ResultLookup.tsx', content);
