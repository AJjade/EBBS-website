const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes('import { Download')) {
  content = content.replace("import { Trash2, Edit2, Settings, Plus, Save, X, RefreshCw } from 'lucide-react';", "import { Trash2, Edit2, Settings, Plus, Save, X, RefreshCw, Download } from 'lucide-react';");
}

const downloadFunc = `
  const handleDownloadCSV = () => {
    if (!selectedTestSetId || results.length === 0) return;
    const testSet = testSets.find(t => t.id === selectedTestSetId);
    
    // Sort logic identical to the table display
    const sortedResults = [...results].sort((a, b) => {
      if (sortOrder === 'desc') return (b.totalScore || 0) - (a.totalScore || 0);
      if (sortOrder === 'asc') return (a.totalScore || 0) - (b.totalScore || 0);
      return 0;
    });

    let header = 'Reg No.,Name,Internals,Main Test Score,Total Score\\n';
    
    const lines = sortedResults.map(res => {
      const internalsStr = Object.entries(res.internals || {}).map(([k, v]) => \`\${k}:\${v}\`).join('; ');
      
      const mainTestScore = testSet?.questions?.length ? (res.offlineScore || 0) + '/' + testSet.questions.length : 'N/A';
      
      return \`"\${res.registrationNumber}","\${res.name}","\${internalsStr}","\${mainTestScore}","\${res.totalScore}"\`;
    });
    
    const csvContent = header + lines.join('\\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = \`Offline_Test_\${testSet?.title || selectedTestSetId}_Results.csv\`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
`;

if (!content.includes('handleDownloadCSV')) {
  // insert before const startEditing
  content = content.replace("const startEditing = (res: OfflineStudentResult) => {", downloadFunc + "\n  const startEditing = (res: OfflineStudentResult) => {");
}

const buttonHtml = `
            </div>
          )}
       </div>
       {selectedTestSetId && results.length > 0 && (
         <div className="bg-white border border-[#1a1a1a]/10 overflow-x-auto">
            <div className="p-3 border-b border-[#1a1a1a]/10 flex justify-end bg-stone-50">
              <button 
                onClick={handleDownloadCSV}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#b87333] hover:bg-[#a6682e] text-white text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download CSV</span>
              </button>
            </div>
            <table className="w-full text-left border-collapse min-w-[800px]">
`;

content = content.replace(`
            </div>
          )}
       </div>
       {selectedTestSetId && results.length > 0 && (
         <div className="bg-white border border-[#1a1a1a]/10 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
`, buttonHtml);

fs.writeFileSync(path, content);
console.log('Done modifying OfflineTestManager.tsx');
