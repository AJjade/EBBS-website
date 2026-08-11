import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');
content = content.replace(
  'getOfflineStudentResultsByStudent, getConsolidatedGradesByStudent(regNum),',
  'getOfflineStudentResultsByStudent(regNum),'
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
