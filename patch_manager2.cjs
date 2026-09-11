const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

const typeUI = `
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                 <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Test Title</label>
                 <input
                   type="text"
                   required
                   value={newTestTitle}
                   onChange={e => setNewTestTitle(e.target.value)}
                   className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-sm focus:outline-none focus:border-[#b87333]"
                   placeholder="e.g. Grand Finale Exam 2024"
                 />
               </div>
               <div>
                 <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Test Type</label>
                 <select
                   value={newTestType}
                   onChange={e => setNewTestType(e.target.value as 'mcq' | 'written')}
                   className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-sm focus:outline-none focus:border-[#b87333] bg-white"
                 >
                   <option value="mcq">Multiple Choice</option>
                   <option value="written">One Word / Written Answer</option>
                 </select>
               </div>
             </div>
`;

content = content.replace(`             <div>
               <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Test Title</label>
               <input
                 type="text"
                 required
                 value={newTestTitle}
                 onChange={e => setNewTestTitle(e.target.value)}
                 className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-sm focus:outline-none focus:border-[#b87333]"
                 placeholder="e.g. Grand Finale Exam 2024"
               />
             </div>`, typeUI);
             
// Placeholders based on type
content = content.replace(
  "placeholder={`### 1. Question text?\\nA) Option 1\\nB) Option 2\\nC) Option 3\\nD) Option 4`}",
  "placeholder={newTestType === 'written' ? `1. Who built the ark?\\n2. Who was the first man?\\n3. இயேசுவின் தாயார் யார்?` : `### 1. Question text?\\nA) Option 1\\nB) Option 2\\nC) Option 3\\nD) Option 4`}"
);

content = content.replace(
  "placeholder={`1-A\\n2-B\\n3-C`}",
  "placeholder={newTestType === 'written' ? `1-Noah|நோவா\\n2-Adam|ஆதாம்\\n3-மரியாள்` : `1-A\\n2-B\\n3-C`}"
);

content = content.replace(
  "Questions (Format: 1. Text)</label>",
  "Questions</label>"
);

content = content.replace(
  "Answer Key (Format: 1-A: Explanation)</label>",
  "Answer Key {newTestType === 'written' && <span className='normal-case text-stone-500 font-normal ml-2'>(Use | for multiple answers)</span>}</label>"
);

fs.writeFileSync(path, content);
console.log("manager part 2 patched");
