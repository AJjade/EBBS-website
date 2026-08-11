import fs from 'fs';
let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

content = content.replace(
  '          answers: r.answers,',
  '          answers: r.answers,\n          testSetId: r.testSetId,'
);

// wait, the previous sed command added testSetId: r.testSetId but it might have been mangled
// Let's replace the whole block in loadHistory just to be sure.

const pushStrOld = `        combined.push({
          type: 'offline',
          id: r.id,
          title: title,
          date: r.createdAt,
          score: r.offlineScore || 0,
          maxScore: r.maxScoreOverride || testSet?.maxScoreOverride || (testSet?.questions.length || 100),
          internals: r.internals,
          internalsMax: r.internalsMax,
          studentName: r.name,
          answers: r.answers,
          testSetId: r.testSetId
        });`;

// Wait, the previous replace was:
// content.replace('answers: r.answers', 'answers: r.answers,\n          testSetId: r.testSetId');
// Let's just check the file content first.

fs.writeFileSync('src/components/ResultLookup.tsx', content);
