import fs from 'fs';
let c = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

c = c.replace(/<\/div>\s*\}\)\{editingRecord/g, '</div>\n\n{editingRecord');

fs.writeFileSync('src/components/ResultLookup.tsx', c);
