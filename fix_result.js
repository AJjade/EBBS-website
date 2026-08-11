import fs from 'fs';
let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

content = content.replace(/\* 25/g, "* 50");

fs.writeFileSync('src/components/ResultLookup.tsx', content);
