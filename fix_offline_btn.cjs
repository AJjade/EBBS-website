const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

const targetStr = `<table className="w-full text-left border-collapse min-w-[800px]">`;
const replacement = `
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

if (content.includes(targetStr) && !content.includes('<span>Download CSV</span>')) {
  content = content.replace(targetStr, replacement);
  fs.writeFileSync(path, content);
  console.log("Button inserted.");
} else {
  console.log("Could not find target string or button already exists.");
}
