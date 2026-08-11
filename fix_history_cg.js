import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

const newLoadHistory = `const loadHistory = async (regNum: string) => {
    setLoadingHistory(true);
    try {
      const [offlineResults, cgResults] = await Promise.all([
        getOfflineStudentResultsByStudent(regNum),
        getConsolidatedGradesByStudent(regNum)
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
          maxScore: (testSet?.questions.length || 100) + (r.internals ? Object.keys(r.internals).length * 50 : 0),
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
        
        combined.push({
          type: 'offline',
          id: r.id || r.registrationNumber + '_cg',
          title: title,
          date: r.createdAt,
          score: r.totalScore !== undefined ? r.totalScore : (r.offlineScore || 0),
          maxScore: 100 + (r.internals ? Object.keys(r.internals).length * 50 : 0),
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

// replace loadHistory
const startStr = "const loadHistory = async (regNum: string) => {";
const endStr = "const handleDeleteHistoryRecord = async (record: any) => {";

const startIdx = content.indexOf(startStr);
const endIdx = content.indexOf(endStr);

if (startIdx !== -1 && endIdx !== -1) {
  content = content.substring(0, startIdx) + newLoadHistory + "\n  " + content.substring(endIdx);
  fs.writeFileSync('src/components/ResultLookup.tsx', content);
  console.log("Successfully replaced loadHistory with CG support");
}

