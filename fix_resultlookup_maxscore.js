import fs from 'fs';
let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

// The denominator in ResultLookup is currently:
// (selectedQuiz?.questions.length || 100)
// and:
// rec.maxScore (which for offline sets is currently: r.maxScoreOverride || (testSet?.questions.length || 100))
// Let's modify the loadHistory logic where it sets maxScore:
content = content.replace(
  /maxScore: r\.maxScoreOverride \|\| \(testSet\?\.questions\.length \|\| 100\),/g,
  "maxScore: r.maxScoreOverride || testSet?.maxScoreOverride || (testSet?.questions.length || 100),"
);

// We should also replace the total score calculation in ResultLookup to use maxScoreOverride or questions.length
content = content.replace(
  /\(selectedQuiz\?\.questions\.length \|\| 100\)/g,
  "(selectedQuiz?.maxScoreOverride || selectedQuiz?.questions.length || 100)"
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
