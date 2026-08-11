import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

// 1. Remove getConsolidatedGrades and getConsolidatedGradesByStudent from imports
content = content.replace(/getConsolidatedGrades,\s*/g, '');
content = content.replace(/getConsolidatedGradesByStudent,\s*/g, '');

// 2. Remove grades state and useEffect
content = content.replace(/const \[grades, setGrades\] = useState<any\[\]>\(\[\]\);\n\s*useEffect\(\(\) => \{\n\s*getConsolidatedGrades\(\)\.then\(setGrades\);\n\s*\}, \[\]\);/g, '');
content = content.replace(/const \[grades, setGrades\] = useState<any\[\]>\(\[\]\);\n\s*useEffect\(\(\) => \{\n\s*getConsolidatedGrades\(\)\.then\(setGrades\);\n\s*\}, \[\]\);\n/g, '');
content = content.replace(/const \[grades, setGrades\] = useState<any\[\]>\(\[\]\);\r?\n\s*useEffect\(\(\) => \{\r?\n\s*getConsolidatedGrades\(\)\.then\(setGrades\);\r?\n\s*\}, \[\]\);\r?\n/g, '');
// Let's just use string replacement for the grades state
if (content.includes('const [grades, setGrades] = useState<any[]>([])')) {
    const gradeStart = content.indexOf('const [grades, setGrades] = useState<any[]>([]);');
    const gradeEnd = content.indexOf('}, []);', gradeStart) + 7;
    content = content.substring(0, gradeStart) + content.substring(gradeEnd);
}

// 3. Update loadHistory
const loadHistoryOld = `const loadHistory = async (regNum: string) => {
    setLoadingHistory(true);
    try {
      const [offlineResults, cgResults] = await Promise.all([
        getOfflineStudentResultsByStudent(regNum),
        
      ]);
      
      const combined = [];
      
      offlineResults.forEach(r => {
        const testSet = quizzes.find(q => q.id === r.testSetId);
        // Identify if it's Joshua, Isaiah, Torah based on title
        let title = testSet ? testSet.title : 'Offline Test';
        
        combined.push({
          type: 'offline',
          id: r.id,
          title: title,
          date: r.createdAt,
          score: r.totalScore !== undefined ? r.totalScore : (r.offlineScore || 0),
          maxScore: (testSet?.questions.length || 100) + (r.internals && Object.keys(r.internals).length > 0 ? 100 : 0),
          internals: r.internals,
          studentName: r.name,
          answers: r.answers
        });
      });
      
      cgResults.forEach(r => {
        // Map old offlineQuizId to Torah Main as a fallback if not found
        let title = 'Torah Main'; 
        
        // Let's deduce based on ID or something if needed, but the user says they uploaded them as CSV in the past. 
        // We can just name it Torah Main for quiz-1782451380609 or generally "Main Exam".
        if (r.offlineQuizId === 'quiz-1782451380609') title = 'Pentateuch & Torah Main';
        if (r.offlineQuizId === 'quiz-isaiah-main') title = 'Isaiah Main';
        
        combined.push({
          type: 'offline',
          id: r.id || r.registrationNumber + '_cg',
          title: title,
          date: r.createdAt,
          score: r.totalScore !== undefined ? r.totalScore : (r.offlineScore || 0),
          maxScore: 100 + (r.internals && Object.keys(r.internals).length > 0 ? 100 : 0),
          internals: r.internals,
          studentName: r.name,
          answers: r.offlineAnswers
        });
      });
      
      combined.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      setHistoryRecords(combined);
      setShowHistory(true);
    } catch(e) {
      console.error(e);
    }
    setLoadingHistory(false);
  };`;

const loadHistoryNew = `const loadHistory = async (regNum: string) => {
    setLoadingHistory(true);
    try {
      const offlineResults = await getOfflineStudentResultsByStudent(regNum);
      
      const combined = [];
      
      offlineResults.forEach(r => {
        const testSet = quizzes.find(q => q.id === r.testSetId);
        let title = testSet ? testSet.title : 'Offline Test';
        
        combined.push({
          type: 'offline',
          id: r.id,
          title: title,
          date: r.createdAt,
          score: r.totalScore !== undefined ? r.totalScore : (r.offlineScore || 0),
          maxScore: (testSet?.questions.length || 100) + (r.internals && Object.keys(r.internals).length > 0 ? 100 : 0),
          internals: r.internals,
          studentName: r.name,
          answers: r.answers
        });
      });
      
      combined.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      setHistoryRecords(combined);
      setShowHistory(true);
    } catch(e) {
      console.error(e);
    }
    setLoadingHistory(false);
  };`;

const startIdx = content.indexOf('const loadHistory = async (regNum: string) => {');
const endIdx = content.indexOf('const getStudent = () => {');
if (startIdx !== -1 && endIdx !== -1) {
    content = content.substring(0, startIdx) + loadHistoryNew + '\n\n  ' + content.substring(endIdx);
}

// 4. Update getStudent
const getStudentOld = `const getStudent = () => {
    const val = lookupValue.trim();
    if (!val) return null;
    
    // First, try to find in hardcoded student lists
    const numVal = parseInt(val);
    let staticStudent = null;
    if (STUDENTS_A[numVal]) staticStudent = { ...STUDENTS_A[numVal], group: 'A', registrationNumber: val };
    else if (STUDENTS_B[numVal]) staticStudent = { ...STUDENTS_B[numVal], group: 'B', registrationNumber: val };
    
    // Also look in grades to get the latest offline test set if any
    const gradeRecord = grades.find(g => String(g.registrationNumber) === val || String(g.id) === val);
    
    if (staticStudent && gradeRecord) {
      return { ...gradeRecord, ...staticStudent };
    }
    if (gradeRecord) return gradeRecord;
    if (staticStudent) return staticStudent;
    
    // If not found statically or in offline grades, check historyRecords
    if (historyRecords && historyRecords.length > 0) {
       const recordWithName = historyRecords.find(r => r.studentName);
       const name = recordWithName ? recordWithName.studentName : 'Student ' + val;
       
       // Calculate total score dynamically from history
       const totalScore = historyRecords.reduce((acc, curr) => acc + (curr.score || 0), 0);
       
       return { name, registrationNumber: val, group: 'Unknown', offlineScore: 0, totalScore };
    }
    
    return null;
  };`;

const getStudentNew = `const getStudent = () => {
    const val = lookupValue.trim();
    if (!val) return null;
    
    const numVal = parseInt(val);
    let staticStudent = null;
    if (STUDENTS_A[numVal]) staticStudent = { ...STUDENTS_A[numVal], group: 'A', registrationNumber: val };
    else if (STUDENTS_B[numVal]) staticStudent = { ...STUDENTS_B[numVal], group: 'B', registrationNumber: val };
    
    if (historyRecords && historyRecords.length > 0) {
       const recordWithName = historyRecords.find(r => r.studentName);
       const name = recordWithName ? recordWithName.studentName : (staticStudent ? staticStudent.name : 'Student ' + val);
       
       const totalScore = historyRecords.reduce((acc, curr) => acc + (curr.score || 0), 0);
       const maxScore = historyRecords.reduce((acc, curr) => acc + (curr.maxScore || 100), 0);
       
       return { ...staticStudent, name, registrationNumber: val, group: staticStudent?.group || 'Unknown', offlineScore: 0, totalScore, maxScore };
    }
    
    if (staticStudent) return staticStudent;
    
    return null;
  };`;

const gsStartIdx = content.indexOf('const getStudent = () => {');
const gsEndIdx = content.indexOf('const student = getStudent() as any;');
if (gsStartIdx !== -1 && gsEndIdx !== -1) {
    content = content.substring(0, gsStartIdx) + getStudentNew + '\n\n  ' + content.substring(gsEndIdx);
}


// 5. Replace Max Score display
content = content.replace(
    /<span className="text-2xl ml-2 opacity-60">\/ \{\(selectedQuiz\?\.questions\.length \|\| 100\) \+ \(student\.internals \? Object\.keys\(student\.internals\)\.length \* 25 : \(student\.quiz1Mark !== undefined \? 25 : 0\) \+ \(student\.quiz2Mark !== undefined \? 25 : 0\)\)\}<\/span>/g,
    '<span className="text-2xl ml-2 opacity-60">/ {student.maxScore || ((selectedQuiz?.questions.length || 100) + (student.internals && Object.keys(student.internals).length > 0 ? 100 : ((student.quiz1Mark !== undefined || student.quiz2Mark !== undefined) ? 50 : 0)))}</span>'
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
