const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

// Replace the Questions placeholder
content = content.replace(
  /placeholder=\{\`### 1\. Question text\?\nA\) Option 1\nB\) Option 2\nC\) Option 3\nD\) Option 4\`\}/,
  "placeholder={newTestType === 'written' ? `1. Who built the ark?\\n2. Who was the first man?\\n3. இயேசுவின் தாயார் யார்?` : `### 1. Question text?\\nA) Option 1\\nB) Option 2\\nC) Option 3\\nD) Option 4`}"
);

// Replace the Answer Key placeholder
content = content.replace(
  /placeholder=\{\`1-A\n2-B\n3-C\`\}/,
  "placeholder={newTestType === 'written' ? `1-Noah|நோவா\\n2-Adam|ஆதாம்\\n3-மரியாள்` : `1-A\\n2-B\\n3-C`}"
);

fs.writeFileSync(path, content);
console.log("Placeholders patched");
