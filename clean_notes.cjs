const fs = require('fs');
const path = require('path');

const files = [
  'genesisNotes.ts',
  'exodusNotes.ts',
  'leviticusNotes.ts',
  'numbersNotes.ts',
  'deuteronomyNotes.ts'
];

for (const file of files) {
  const filePath = path.join(__dirname, 'src', 'data', file);
  if (!fs.existsSync(filePath)) continue;
  
  let content = fs.readFileSync(filePath, 'utf8');
  const blockRegex = /(\{\s*id:\s*'([a-z]+)-ch-(.*?)',.*?\n\s*\})/gs;
  
  let count = 0;
  content = content.replace(blockRegex, (block) => {
    const lines = block.split('\n');
    const seenKeys = new Set();
    const cleanLines = [];
    
    for (const line of lines) {
      const keyMatch = line.match(/^\s*([a-zA-Z0-9]+)\s*:/);
      if (keyMatch) {
        const key = keyMatch[1];
        if (seenKeys.has(key)) {
          count++;
          continue;
        }
        if (key !== 'http' && key !== 'https') {
           seenKeys.add(key);
        }
      }
      cleanLines.push(line);
    }
    return cleanLines.join('\n');
  });
  
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Processed ${file}: cleared ${count} duplicate keys.`);
}
