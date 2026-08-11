import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

// Change score calculation in loadHistory to not add internals to maxScore, and just use offlineScore
content = content.replace(
    /score: r\.totalScore !== undefined \? r\.totalScore : \(r\.offlineScore \|\| 0\),/g,
    "score: r.offlineScore || 0,"
);

content = content.replace(
    /maxScore: \(testSet\?\.questions\.length \|\| 100\) \+ \(r\.internals \? Object\.keys\(r\.internals\)\.length \* 25 : 0\),/g,
    "maxScore: testSet?.questions.length || 100,"
);

// In the big student header score display:
// <span className="text-5xl sm:text-6xl">{student.totalScore || ((student.quiz1Mark || 0) + (student.quiz2Mark || 0) + (student.offlineExamMark || 0))}</span>
// <span className="text-2xl ml-2 opacity-60">/ {student.maxScore || ((selectedQuiz?.questions.length || 100) + (student.internals ? Object.keys(student.internals).length * 25 : ((student.quiz1Mark !== undefined ? 25 : 0) + (student.quiz2Mark !== undefined ? 25 : 0))))}</span>

content = content.replace(
    /<span className="text-2xl ml-2 opacity-60">\/ \{student\.maxScore \|\| \(\(selectedQuiz\?\.questions\.length \|\| 100\) \+ \(student\.internals \? Object\.keys\(student\.internals\)\.length \* 25 : \(\(student\.quiz1Mark !== undefined \? 25 : 0\) \+ \(student\.quiz2Mark !== undefined \? 25 : 0\)\)\)\)\}<\/span>/g,
    '<span className="text-2xl ml-2 opacity-60">/ {student.maxScore || (selectedQuiz?.questions.length || 100)}</span>'
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
