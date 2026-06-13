const fs=require('fs');
let u = fs.readFileSync('update_adults.cjs', 'utf8');
u = u.replace(/\$\{qStr\}/g, '${qStr}');
u = u.replace(/\$\{aStr\}/g, '${aStr}');
u = u.replace(/\$\{id\}/g, '${id}');
u = u.replace(/\$\{name\}/g, '${name}');
u = u.replace(/\$\{JSON.stringify\(answers\)\}/g, '${JSON.stringify(answers)}');
fs.writeFileSync('update_adults.cjs', u);
// Let's also restore quizData so it can do it again.
let q = fs.readFileSync('src/data/quizData.ts', 'utf8');
q = q.replace(/export const AK_B = \$\{aStr\};/, 'export const AK_B = [];');
q = q.replace(/export const QS_B = \$\{qStr\};/, 'export const QS_B = [];');
fs.writeFileSync('src/data/quizData.ts', q);
