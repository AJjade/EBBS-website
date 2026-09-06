const fs = require('fs');

const path = 'src/components/ResultLookup.tsx';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes('import { Download')) {
  content = content.replace("import { GraduationCap, Search, AlertCircle, ChevronDown, Check, X, Edit2 } from 'lucide-react';", "import { GraduationCap, Search, AlertCircle, ChevronDown, Check, X, Edit2, Download } from 'lucide-react';");
}

const downloadFunc = `
  const handleDownloadStudentTestCSV = () => {
    if (!selectedQuiz || !student) return;
    
    let header = 'No.,Your Answer,Key,Status,Question\\n';
    
    const lines = selectedQuiz.questions.map((q: any, idx: number) => {
      const qNum = q.qNum || (idx + 1);
      let marked = '—';
      if (student.answers) {
         marked = student.answers[\`Q\${qNum}\`] || student.answers[\`\${qNum}\`] || '—';
      } else if (student.offlineAnswers) {
         marked = student.offlineAnswers[\`Q\${qNum}\`] || student.offlineAnswers[\`\${qNum}\`] || '—';
      }
      if (marked.toUpperCase() === 'N') marked = '— (Unattended)';
      
      const isUnattended = marked.startsWith('—');
      const ok = !isUnattended && isCorrectAnswer(marked, q.correctAnswer);
      const status = ok ? 'Correct' : (isUnattended ? 'Unattended' : 'Incorrect');
      
      const questionText = q.question.replace(/\\"/g, '""');
      
      return \`"\${qNum}","\${marked}","\${q.correctAnswer}","\${status}","\${questionText}"\`;
    });
    
    const csvContent = header + lines.join('\\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = \`Student_\${student.registrationNumber}_\${selectedQuiz.id}_Answers.csv\`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
`;

if (!content.includes('handleDownloadStudentTestCSV')) {
  content = content.replace("const handleLookup = (e?: React.FormEvent) => {", downloadFunc + "\n  const handleLookup = (e?: React.FormEvent) => {");
}

const buttonHtml = `
                {expandedSection && selectedQuiz && (
                  <div className="overflow-x-auto p-0">
                    <div className="p-3 border-b border-[#1a1a1a]/10 flex justify-end bg-white">
                      <button 
                        onClick={handleDownloadStudentTestCSV}
                        className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#b87333] hover:bg-[#a6682e] text-white text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download Answers CSV</span>
                      </button>
                    </div>
                    <table className="w-full border-collapse text-xs text-left">
`;

content = content.replace(`
                {expandedSection && selectedQuiz && (
                  <div className="overflow-x-auto p-0">
                    <table className="w-full border-collapse text-xs text-left">
`, buttonHtml);

fs.writeFileSync(path, content);
console.log("Done");
