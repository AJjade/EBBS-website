import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

const getStudentOld = `const getStudent = () => {`;

content = content.replace(
  /const getStudent = \(\) => \{[\s\S]*?return null;\r?\n\s*\};/,
  `const getStudent = () => {
    const val = lookupValue.trim();
    if (!val) return null;
    
    const numVal = parseInt(val);
    let staticStudent = null;
    if (STUDENTS_A[numVal]) staticStudent = { ...STUDENTS_A[numVal], group: 'A', registrationNumber: val };
    else if (STUDENTS_B[numVal]) staticStudent = { ...STUDENTS_B[numVal], group: 'B', registrationNumber: val };
    
    if (historyRecords && historyRecords.length > 0) {
       const latestRecord = historyRecords[0];
       const recordWithName = historyRecords.find(r => r.studentName);
       const name = recordWithName ? recordWithName.studentName : (staticStudent ? staticStudent.name : 'Student ' + val);
       
       const totalScore = latestRecord.score || 0;
       const maxScore = latestRecord.maxScore || 100;
       
       return { 
           ...staticStudent, 
           name, 
           registrationNumber: val, 
           group: staticStudent?.group || 'Unknown', 
           offlineScore: latestRecord.offlineScore || 0, 
           totalScore, 
           maxScore,
           internals: latestRecord.internals,
           latestTitle: latestRecord.title
       };
    }
    
    if (staticStudent) return staticStudent;
    
    return null;
  };`
);

content = content.replace(
    /combined\.sort\(\(a, b\) => new Date\(b\.date \|\| 0\)\.getTime\(\) - new Date\(a\.date \|\| 0\)\.getTime\(\)\);/g,
    `const getTime = (d: any) => {
        if (!d) return 0;
        if (d.toDate) return d.toDate().getTime();
        if (d.seconds) return d.seconds * 1000;
        return new Date(d).getTime();
      };
      combined.sort((a, b) => getTime(b.date) - getTime(a.date));`
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
