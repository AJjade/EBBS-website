import fs from 'fs';

// --- Fix OfflineTestManager.tsx ---
let content = fs.readFileSync('src/components/OfflineTestManager.tsx', 'utf8');

// The logic for displaying internal max sum:
// It should sum up res.internalsMax values, or fallback to Object.keys(res.internals).length * 50
const sumInternalsMax = `(res.internalsMax ? Object.values(res.internalsMax).reduce((s, v) => s + Number(v), 0) : (res.internals ? Object.keys(res.internals).length * 50 : 0))`;

content = content.replace(
  /\(res\.internals \? Object\.keys\(res\.internals\)\.length \* 50 : 0\)/g,
  sumInternalsMax
);

fs.writeFileSync('src/components/OfflineTestManager.tsx', content);

// --- Fix ResultLookup.tsx ---
let content2 = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

const sumInternalsMaxLookup = `(latestRecord.internalsMax ? Object.values(latestRecord.internalsMax).reduce((s: any, v: any) => s + Number(v), 0) : (latestRecord.internals ? Object.keys(latestRecord.internals).length * 50 : 0))`;
content2 = content2.replace(
  /\(latestRecord\.internals \? Object\.keys\(latestRecord\.internals\)\.length \* 50 : 0\)/g,
  sumInternalsMaxLookup
);

const sumInternalsMaxLookupRec = `(rec.internalsMax ? Object.values(rec.internalsMax).reduce((s: any, v: any) => s + Number(v), 0) : (rec.internals ? Object.keys(rec.internals).length * 50 : 0))`;
content2 = content2.replace(
  /\(rec\.internals \? Object\.keys\(rec\.internals\)\.length \* 50 : 0\)/g,
  sumInternalsMaxLookupRec
);

// We should also store internalsMax in loadHistory when we map from db result
content2 = content2.replace(
  '          internals: r.internals,',
  '          internals: r.internals,\n          internalsMax: r.internalsMax,'
);

// We need to add internalsMax to getStudent returned object
content2 = content2.replace(
  '           internals: latestRecord.internals,',
  '           internals: latestRecord.internals,\n           internalsMax: latestRecord.internalsMax,'
);

// In getStudent:
const sumInternalsMaxStudent = `(student.internalsMax ? Object.values(student.internalsMax).reduce((s: any, v: any) => s + Number(v), 0) : (student.internals ? Object.keys(student.internals).length * 50 : 0))`;
// Wait, getStudent already adds it to maxScore:
// `const maxScore = (latestRecord.maxScore || 100) + ...`
// and it returns `maxScore`. So student.maxScore is already fully calculated.
// But wait, the total cumulative score uses student.maxScore or (selectedQuiz?.questions.length || 100).
// If `student.maxScore` is defined, it uses it. But if the student is static, it falls back.
// But `maxScore` is returned from `getStudent` as a pre-calculated number.

fs.writeFileSync('src/components/ResultLookup.tsx', content2);
