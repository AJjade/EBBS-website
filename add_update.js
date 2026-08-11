import fs from 'fs';

let content = fs.readFileSync('src/firebase.ts', 'utf8');

const updateFuncs = `
export async function updateOfflineStudentResult(id: string, data: any): Promise<void> {
  if (useSimulation) return;
  const docRef = doc(db, 'offline_student_results', id);
  await updateDoc(docRef, data);
}

export async function updateQuizAttemptRecord(id: string, data: any): Promise<void> {
  if (useSimulation) return;
  const docRef = doc(db, 'quiz_attempts', id);
  await updateDoc(docRef, data);
}
`;

content += '\n' + updateFuncs;
fs.writeFileSync('src/firebase.ts', content);
