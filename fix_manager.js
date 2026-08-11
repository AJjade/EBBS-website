import fs from 'fs';
let content = fs.readFileSync('src/components/OfflineTestManager.tsx', 'utf8');

// Undo the Q1-Q100 maxScoreOverride change and make sure it's 50 per internal for Total Score
content = content.replace(
  /\/ \{res\.maxScoreOverride \|\| \(testSets\.find\(t=>t\.id===selectedTestSetId\)\?\.questions\.length \|\| 100\)\}/g,
  "/ {testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100}"
);

// We need to fix the total score denominator correctly.
content = content.replace(
  / \+ \(res\.internals \? Object\.keys\(res\.internals\)\.length \* 25 : 0\)\}/g,
  " + (res.internals ? Object.keys(res.internals).length * 50 : 0)}"
);

// We also should remove maxScoreOverride from OfflineTestManager entirely because the user didn't want maxScoreOverride per record!
// The user says: "cant be changiong for eaCh student for all in one cahnge in whole db" -> They want to change the test set max score, but actually they just pointed out my bug!
// They said: "q1-q100 score changes i need total score change why this happening" (this refers to my bug where maxScoreOverride changed Q1-Q100 score too).
// And: "internal 1 and 2 are are for 50 right so that is for 100 this is for 100 so total for 200 right take that as for future csv the mark and out of only be uploaded right"
// So they don't even need the "Override Total Score" feature!
// They just want Internals to add 50 each, not 25!
// And they want the bug fixed where Q1-Q100 score showed the wrong denominator.

fs.writeFileSync('src/components/OfflineTestManager.tsx', content);
