import fs from 'fs';
let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

content = content.replace(
    /maxScore: r\.maxScoreOverride \|\| 100, date: '' \}/,
    `maxScore: 100, date: '' }`
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
