import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

const funcToAdd = `
  const handleDeleteHistoryRecord = async (rec: any) => {
    if (!window.confirm(\`Are you sure you want to delete the record "\${rec.title}"?\`)) return;
    try {
      if (rec.type === 'offline') {
        await removeOfflineStudentResult(rec.id);
      } else {
        await deleteQuizAttempt(rec.id);
      }
      loadHistory(lookupValue.trim());
    } catch(e) {
      console.error('Failed to delete history record', e);
      alert('Failed to delete record');
    }
  };
`;

const insertIndex = content.indexOf('const getStudent = () => {');
if (insertIndex !== -1) {
    content = content.substring(0, insertIndex) + funcToAdd + '\n  ' + content.substring(insertIndex);
    fs.writeFileSync('src/components/ResultLookup.tsx', content);
    console.log('Success');
} else {
    console.log('Failed to find getStudent');
}
