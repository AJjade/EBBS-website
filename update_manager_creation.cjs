const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

const oldCreation = `
    const parsedAnswers = parseTextOptions(newTestAnswerKey);
    const questions: any[] = [];
    
    // Support up to 150 questions, based on whatever is provided
    for (let i = 1; i <= 150; i++) {
       const qObj = parsedQuestions[i];
       const aObj = parsedAnswers[i];
       if (qObj && aObj) {
         questions.push({
            qNum: i,
           text: qObj.text, 
            options: qObj.options,
           correctAnswer: newTestType === 'written' ? aObj.correctAnswer : aObj.correctAnswer.toUpperCase(),
           explanation: aObj.explanation || ''
         });
       }
    }

    if (questions.length === 0 && (newTestQuestions.trim() !== '' || newTestAnswerKey.trim() !== '')) {
      return alert("Could not parse any questions/answers. Please ensure format is like '1. text' or '1-A'.");
    }
`;

const newCreation = `
    const parsedAnswers = newTestType === 'pregraded_written' ? {} : parseTextOptions(newTestAnswerKey);
    const questions: any[] = [];
    
    // Support up to 150 questions, based on whatever is provided
    for (let i = 1; i <= 150; i++) {
       const qObj = parsedQuestions[i];
       const aObj = parsedAnswers[i];
       
       if (newTestType === 'pregraded_written') {
           if (qObj) {
               questions.push({
                   qNum: i,
                   text: qObj.text,
                   correctAnswer: ''
               });
           }
       } else {
           if (qObj && aObj) {
             questions.push({
                qNum: i,
               text: qObj.text, 
                options: qObj.options,
               correctAnswer: newTestType === 'written' ? aObj.correctAnswer : aObj.correctAnswer.toUpperCase(),
               explanation: aObj.explanation || ''
             });
           }
       }
    }

    if (questions.length === 0 && newTestQuestions.trim() !== '') {
      return alert("Could not parse any questions/answers. Please ensure format is like '1. text'.");
    }
`;

content = content.replace(oldCreation.trim(), newCreation.trim());

fs.writeFileSync(path, content);
console.log("Manager creation patched");
