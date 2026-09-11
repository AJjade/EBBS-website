const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  "const [newTestType, setNewTestType] = useState<'mcq' | 'written'>('mcq');",
  "const [newTestType, setNewTestType] = useState<'mcq' | 'written' | 'pregraded_written'>('mcq');"
);

content = content.replace(
  /onChange=\{e => setNewTestType\(e\.target\.value as 'mcq' \| 'written'\)\}/g,
  "onChange={e => setNewTestType(e.target.value as 'mcq' | 'written' | 'pregraded_written')}"
);

content = content.replace(
  /<option value="written">One Word \/ Written Answer<\/option>/,
  "<option value=\"written\">One Word / Written Answer</option>\n                   <option value=\"pregraded_written\">Pre-Graded Written Exam</option>"
);

content = content.replace(
  /<div>\s*<label className="block text-xs font-bold uppercase text-\[#5a5a40\] mb-1">Questions<\/label>/,
  "<div className={newTestType === 'pregraded_written' ? 'md:col-span-2' : ''}>\n                 <label className=\"block text-xs font-bold uppercase text-[#5a5a40] mb-1\">Questions</label>"
);

content = content.replace(
  /<div>\s*<label className="block text-xs font-bold uppercase text-\[#5a5a40\] mb-1">Answer Key/g,
  "{newTestType !== 'pregraded_written' && (\n               <div>\n                 <label className=\"block text-xs font-bold uppercase text-[#5a5a40] mb-1\">Answer Key"
);

content = content.replace(
  /placeholder=\{newTestType === 'written' \? `1-Noah\|நோவா\\n2-Adam\|ஆதாம்\\n3-மரியாள்` : `1-A\\n2-B\\n3-C`\}\s*\/>\s*<\/div>/g,
  "placeholder={newTestType === 'written' ? `1-Noah|நோவா\\n2-Adam|ஆதாம்\\n3-மரியாள்` : `1-A\\n2-B\\n3-C`}\n                 />\n               </div>\n               )}"
);

// update placeholder for Questions
content = content.replace(
  /placeholder=\{newTestType === 'written' \? `1\. Who built the ark\?\\n2\. Who was the first man\?\\n3\. இயேசுவின் தாயார் யார்\?` : `### 1\. Question text\?\\nA\) Option 1\\nB\) Option 2\\nC\) Option 3\\nD\) Option 4`\}/g,
  "placeholder={(newTestType === 'written' || newTestType === 'pregraded_written') ? `1. Who built the ark?\\n2. Who was the first man?\\n3. இயேசுவின் தாயார் யார்?` : `### 1. Question text?\\nA) Option 1\\nB) Option 2\\nC) Option 3\\nD) Option 4`}"
);


fs.writeFileSync(path, content);
console.log("manager UI patched");
