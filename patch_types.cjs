const fs = require('fs');

const path = 'src/types.ts';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes("testType?: 'mcq' | 'written'")) {
  content = content.replace(
    'export interface OfflineTestSet {\\n  id: string;',
    "export interface OfflineTestSet {\\n  id: string;\\n  testType?: 'mcq' | 'written';"
  );
}

const writtenAnswerFunc = `
export function isCorrectWrittenAnswer(studentAns: any, correctAnswerStr: any): boolean {
  if (studentAns === undefined || studentAns === null || correctAnswerStr === undefined || correctAnswerStr === null) {
    return false;
  }
  
  const studentClean = String(studentAns).trim().replace(/\\s+/g, ' ').toLowerCase();
  const correctRaw = String(correctAnswerStr).trim();
  
  if (studentClean === 'blank' || studentClean === 'n' || studentClean === '' || studentClean === '—' || studentClean.startsWith('—')) return false;
  
  const accepted = correctRaw
    .split('|')
    .map(s => s.trim().replace(/\\s+/g, ' ').toLowerCase())
    .filter(s => s.length > 0);
    
  return accepted.includes(studentClean);
}
`;

if (!content.includes('isCorrectWrittenAnswer')) {
  content += "\\n" + writtenAnswerFunc;
}

fs.writeFileSync(path, content);
console.log("types patched");
