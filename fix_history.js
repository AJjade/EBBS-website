import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

content = content.replace(
    /const \[offlineResults, onlineResults\] = await Promise\.all\(\[\s*getOfflineStudentResultsByStudent\(regNum\),\s*getQuizAttemptsByStudent\(regNum\)\s*\]\);/g,
    `const offlineResults = await getOfflineStudentResultsByStudent(regNum);`
);

content = content.replace(
    /onlineResults\.forEach\(r => \{\s*combined\.push\(\{\s*type: 'online',\s*id: r\.id,\s*title: 'Online Assessment',\s*date: r\.completedAt \|\| r\.startedAt,\s*score: r\.score \|\| 0,\s*maxScore: 100,\s*studentName: regNum,\s*\}\);\s*\}\);/g,
    ''
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
