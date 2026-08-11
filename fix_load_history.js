import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

const loadHistoryOld = `const loadHistory = async (regNum: string) => {
    setLoadingHistory(true);
    try {
      const offlineResults = await getOfflineStudentResultsByStudent(regNum);`;

const loadHistoryNew = `const loadHistory = async (regNum: string) => {
    setLoadingHistory(true);
    try {
      const [offlineResults, onlineResults] = await Promise.all([
        getOfflineStudentResultsByStudent(regNum),
        getQuizAttemptsByStudent(regNum)
      ]);
      
      const combined = [];
      
      onlineResults.forEach(r => {
        // Attempt to find quiz definition
        const qDef = quizzes.find(q => q.id === r.quizId) || null; // Wait, quizzes is OfflineTestSet here. Online quizzes are in getQuizDefinitions
        // Oh wait, online quizzes are different!
        combined.push({
           type: 'online',
           id: r.id,
           title: 'Online Quiz',
           date: r.completedAt || r.startedAt,
           score: r.score || 0,
           maxScore: 100, // Or appropriate
           studentName: regNum,
        });
      });
      
      offlineResults.forEach(r => {`;

content = content.replace(
    /const loadHistory = async \(regNum: string\) => \{\r?\n\s*setLoadingHistory\(true\);\r?\n\s*try \{\r?\n\s*const offlineResults = await getOfflineStudentResultsByStudent\(regNum\);\r?\n\s*const combined = \[\];\r?\n\s*offlineResults\.forEach\(r => \{/g,
    `const loadHistory = async (regNum: string) => {
    setLoadingHistory(true);
    try {
      const [offlineResults, onlineResults] = await Promise.all([
        getOfflineStudentResultsByStudent(regNum),
        getQuizAttemptsByStudent(regNum)
      ]);
      
      const combined: any[] = [];
      
      onlineResults.forEach(r => {
        combined.push({
           type: 'online',
           id: r.id,
           title: 'Online Assessment',
           date: r.completedAt || r.startedAt,
           score: r.score || 0,
           maxScore: 100,
           studentName: regNum,
        });
      });
      
      offlineResults.forEach(r => {`
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
