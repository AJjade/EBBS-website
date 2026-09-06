const fs = require('fs');

const path = 'src/components/ResultLookup.tsx';
let content = fs.readFileSync(path, 'utf8');

const historyDownloadFunc = `
  const handleDownloadHistoryCSV = () => {
    if (!student || historyRecords.length === 0) return;
    
    let header = 'Date,Exam Title,Internals Breakdown,Score,Max Score\\n';
    
    const lines = historyRecords.map(rec => {
      const dateStr = rec.date ? new Date(rec.date).toLocaleDateString('en-GB') : 'N/A';
      
      const internalsStr = rec.internals ? Object.entries(rec.internals).map(([k, v]) => \`\${k}: \${v}\`).join('; ') : '';
      
      const scoreNum = rec.score + (rec.internals ? Object.values(rec.internals).reduce((s: any, v: any) => s + Number(v), 0) : 0);
      
      const maxScoreNum = rec.maxScore + (rec.internalsMax ? Object.values(rec.internalsMax).reduce((s: any, v: any) => s + Number(v), 0) : (rec.internals ? Object.keys(rec.internals).length * 50 : 0));
      
      return \`"\${dateStr}","\${rec.title}","\${internalsStr}","\${scoreNum}","\${maxScoreNum}"\`;
    });
    
    const csvContent = header + lines.join('\\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = \`Student_\${student.registrationNumber}_Exam_History.csv\`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
`;

if (!content.includes('handleDownloadHistoryCSV')) {
  content = content.replace("const handleLookup = (e?: React.FormEvent) => {", historyDownloadFunc + "\n  const handleLookup = (e?: React.FormEvent) => {");
}

const historyButtonHtml = `
                {showHistory && (
                  <div className="overflow-x-auto p-4 sm:p-6 bg-white">
                    {loadingHistory ? (
                      <div className="text-center text-xs text-[#5a5a40] py-4">Loading history...</div>
                    ) : historyRecords.length === 0 ? (
                      <div className="text-center text-xs text-[#5a5a40] py-4 italic">No exam history found for this student.</div>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex justify-end">
                          <button 
                            onClick={handleDownloadHistoryCSV}
                            className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#1a1a1a] hover:bg-[#333] text-white text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Export Transcript</span>
                          </button>
                        </div>
                        <table className="w-full border-collapse text-xs text-left">
`;

content = content.replace(`
                {showHistory && (
                  <div className="overflow-x-auto p-4 sm:p-6 bg-white">
                    {loadingHistory ? (
                      <div className="text-center text-xs text-[#5a5a40] py-4">Loading history...</div>
                    ) : historyRecords.length === 0 ? (
                      <div className="text-center text-xs text-[#5a5a40] py-4 italic">No exam history found for this student.</div>
                    ) : (
                      <table className="w-full border-collapse text-xs text-left">
`, historyButtonHtml);

content = content.replace(`
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
`, `
                        </tbody>
                      </table>
                      </div>
                    )}
                  </div>
                )}
`);

fs.writeFileSync(path, content);
console.log("Done");
