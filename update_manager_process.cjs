const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

const targetProcessStr = `
      let internals: Record<string, number> = {};
      let internalsMax: Record<string, number> = {};
      let answers: Record<string, string> = {};
      
      Object.keys(row).forEach(key => {
        if (!key) return;
        const val = (row[key] || '').toString().trim();
        const lowerKey = key.trim().toLowerCase();
        
        // Skip standard identifiers
        if (['reg. no.', 'registrationnumber', 'reg no', 'reg.no', 'regno', 'id', 'name', 'student name', 'studentname', 'timestamp'].includes(lowerKey)) {
          return;
        }

        if (lowerKey.match(/^q\\d+$/i)) {
          answers[lowerKey.toUpperCase()] = testSet.testType === 'written' ? val : val.toUpperCase();
        } else {
          // Treat any other non-empty column as a custom internal score if it parses to a number
          if (!val) return;
          const parts = val.split('/');
          const numVal = parseFloat(parts[0]);
          if (!isNaN(numVal)) {
             internals[key.trim()] = numVal;
             if (parts.length > 1) {
                const maxVal = parseFloat(parts[1]);
                if (!isNaN(maxVal)) internalsMax[key.trim()] = maxVal;
             } else {
                internalsMax[key.trim()] = 50; // Fallback to 50 if they didn't provide /
             }
          }
        }
      });

      let offlineScore = 0;
      if (testSet.questions && testSet.questions.length > 0) {
        testSet.questions.forEach((q: any, idx) => {
           const qKey = \`Q\${q.qNum || (idx + 1)}\`;
           const ans = answers[qKey]?.toUpperCase();
           if (ans && isCorrectAnswer(ans, q.correctAnswer)) {
             offlineScore++;
           }
        });
      }
      
      const internalsTotal = Object.values(internals).reduce((sum, val) => sum + (val || 0), 0);

      const result: OfflineStudentResult = {
        id: \`\${testSet.id}_\${regNo}\`,
        testSetId: testSet.id,
        registrationNumber: regNo,
        name: name || 'Unknown',
        internals,
        internalsMax,
        answers,
        offlineScore,
        totalScore: offlineScore + internalsTotal,
        createdAt: new Date().toISOString()
      };
`;

const replaceProcessStr = `
      let internals: Record<string, number> = {};
      let internalsMax: Record<string, number> = {};
      let answers: Record<string, string> = {};
      let correctAnswers: Record<string, string> = {};
      let answerStatuses: Record<string, string> = {};
      let offlineScore = 0;
      let totalScore = 0;
      let maxScoreOverride = undefined;

      if (testSet.testType === 'pregraded_written') {
         const scoreStr = normalizedRow['score'];
         if (scoreStr) offlineScore = parseFloat(scoreStr) || 0;
         const maxScoreStr = normalizedRow['max score'] || normalizedRow['maxscore'];
         if (maxScoreStr) maxScoreOverride = parseFloat(maxScoreStr) || undefined;
         
         Object.keys(row).forEach(key => {
            if (!key) return;
            const val = (row[key] || '').toString().trim();
            const lowerKey = key.trim().toLowerCase();
            
            if (lowerKey.match(/^q\\d+$/i)) {
               answers[lowerKey.toUpperCase()] = val;
            } else if (lowerKey.match(/^q\\d+_key$/i)) {
               const baseQ = lowerKey.replace('_key', '').toUpperCase();
               correctAnswers[baseQ] = val;
            } else if (lowerKey.match(/^q\\d+_status$/i)) {
               const baseQ = lowerKey.replace('_status', '').toUpperCase();
               answerStatuses[baseQ] = val.charAt(0).toUpperCase() + val.slice(1).toLowerCase();
            } else if (!['reg. no.', 'registrationnumber', 'reg no', 'reg.no', 'regno', 'id', 'name', 'student name', 'studentname', 'timestamp', 'score', 'max score', 'maxscore'].includes(lowerKey)) {
               if (!val) return;
               const parts = val.split('/');
               const numVal = parseFloat(parts[0]);
               if (!isNaN(numVal)) {
                  internals[key.trim()] = numVal;
                  if (parts.length > 1) {
                     const maxVal = parseFloat(parts[1]);
                     if (!isNaN(maxVal)) internalsMax[key.trim()] = maxVal;
                  } else {
                     internalsMax[key.trim()] = 50;
                  }
               }
            }
         });
         const internalsTotal = Object.values(internals).reduce((sum, val) => sum + (val || 0), 0);
         totalScore = offlineScore + internalsTotal;
      } else {
        Object.keys(row).forEach(key => {
          if (!key) return;
          const val = (row[key] || '').toString().trim();
          const lowerKey = key.trim().toLowerCase();
          
          if (['reg. no.', 'registrationnumber', 'reg no', 'reg.no', 'regno', 'id', 'name', 'student name', 'studentname', 'timestamp'].includes(lowerKey)) {
            return;
          }
          if (lowerKey.match(/^q\\d+$/i)) {
            answers[lowerKey.toUpperCase()] = testSet.testType === 'written' ? val : val.toUpperCase();
          } else {
            if (!val) return;
            const parts = val.split('/');
            const numVal = parseFloat(parts[0]);
            if (!isNaN(numVal)) {
               internals[key.trim()] = numVal;
               if (parts.length > 1) {
                  const maxVal = parseFloat(parts[1]);
                  if (!isNaN(maxVal)) internalsMax[key.trim()] = maxVal;
               } else {
                  internalsMax[key.trim()] = 50; 
               }
            }
          }
        });
  
        if (testSet.questions && testSet.questions.length > 0) {
          testSet.questions.forEach((q: any, idx) => {
             const qKey = \`Q\${q.qNum || (idx + 1)}\`;
             const rawAns = answers[qKey];
             
             if (testSet.testType === 'written') {
               if (rawAns && typeof isCorrectWrittenAnswer !== 'undefined' && isCorrectWrittenAnswer(rawAns, q.correctAnswer)) {
                 offlineScore++;
               }
             } else {
               const ans = rawAns?.toUpperCase();
               if (ans && typeof isCorrectAnswer !== 'undefined' && isCorrectAnswer(ans, q.correctAnswer)) {
                 offlineScore++;
               }
             }
          });
        }
        
        const internalsTotal = Object.values(internals).reduce((sum, val) => sum + (val || 0), 0);
        totalScore = offlineScore + internalsTotal;
      }

      const result: OfflineStudentResult = {
        id: \`\${testSet.id}_\${regNo}\`,
        testSetId: testSet.id,
        registrationNumber: regNo,
        name: name || 'Unknown',
        internals,
        internalsMax,
        answers,
        correctAnswers: testSet.testType === 'pregraded_written' ? correctAnswers : undefined,
        answerStatuses: testSet.testType === 'pregraded_written' ? answerStatuses : undefined,
        offlineScore,
        maxScoreOverride: testSet.testType === 'pregraded_written' ? maxScoreOverride : undefined,
        totalScore,
        createdAt: new Date().toISOString()
      };
`;

content = content.replace(targetProcessStr.trim(), replaceProcessStr.trim());

// Also update handleSaveEdit
const oldSaveEdit = `
  const handleSaveEdit = async () => {
    if (!editForm || !selectedTestSetId) return;
    setLoading(true);
    
    const testSet = testSets.find(t => t.id === selectedTestSetId);
    if (!testSet) {
       setLoading(false);
       return;
    }

    const { offlineScore, totalScore } = calculateScore(editForm.answers, editForm.internals, testSet);
    const updatedResult = { ...editForm, offlineScore, totalScore };

    await saveOfflineStudentResult(updatedResult);
    await fetchResults(selectedTestSetId);
    setEditingResultId(null);
    setLoading(false);
  };
`;

const newSaveEdit = `
  const handleSaveEdit = async () => {
    if (!editForm || !selectedTestSetId) return;
    setLoading(true);
    
    const testSet = testSets.find(t => t.id === selectedTestSetId);
    if (!testSet) {
       setLoading(false);
       return;
    }

    let updatedResult = { ...editForm };
    if (testSet.testType !== 'pregraded_written') {
        const { offlineScore, totalScore } = calculateScore(editForm.answers, editForm.internals, testSet);
        updatedResult = { ...editForm, offlineScore, totalScore };
    }

    await saveOfflineStudentResult(updatedResult);
    await fetchResults(selectedTestSetId);
    setEditingResultId(null);
    setLoading(false);
  };
`;

content = content.replace(oldSaveEdit.trim(), newSaveEdit.trim());

fs.writeFileSync(path, content);
console.log("Process CSV and Edit patched");
