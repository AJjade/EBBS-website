import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

content = content.replace(
  'maxScore: (testSet?.questions.length || 100) + (r.internals && Object.keys(r.internals).length > 0 ? 100 : 0),',
  'maxScore: (testSet?.questions.length || 100) + (r.internals ? Object.keys(r.internals).length * 25 : 0),'
);

// Also in the HTML portion:
// <span className="text-2xl ml-2 opacity-60">/ {student.maxScore || ((selectedQuiz?.questions.length || 100) + (student.internals && Object.keys(student.internals).length > 0 ? 100 : ((student.quiz1Mark !== undefined || student.quiz2Mark !== undefined) ? 50 : 0)))}</span>
content = content.replace(
  /<span className="text-2xl ml-2 opacity-60">\/ \{student\.maxScore \|\| \(\(selectedQuiz\?\.questions\.length \|\| 100\) \+ \(student\.internals && Object\.keys\(student\.internals\)\.length > 0 \? 100 : \(\(student\.quiz1Mark !== undefined \|\| student\.quiz2Mark !== undefined\) \? 50 : 0\)\)\)\}<\/span>/g,
  '<span className="text-2xl ml-2 opacity-60">/ {student.maxScore || ((selectedQuiz?.questions.length || 100) + (student.internals ? Object.keys(student.internals).length * 25 : ((student.quiz1Mark !== undefined ? 25 : 0) + (student.quiz2Mark !== undefined ? 25 : 0))))}</span>'
);


fs.writeFileSync('src/components/ResultLookup.tsx', content);
