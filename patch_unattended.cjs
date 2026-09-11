const fs = require('fs');

const path = 'src/components/ResultLookup.tsx';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  "if (marked.toUpperCase() === 'N') marked = '— (Unattended)';",
  "if (marked.toUpperCase() === 'N' || marked.toUpperCase() === 'BLANK') marked = '— (Unattended)';"
);

fs.writeFileSync(path, content);
console.log("unattended patched");
