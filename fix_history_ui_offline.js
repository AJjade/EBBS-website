import fs from 'fs';

let content = fs.readFileSync('src/components/ResultLookup.tsx', 'utf8');

// Remove Type header
content = content.replace(
  '<th className="py-2 px-3 font-bold">Type</th>',
  ''
);

// Remove Type cell
content = content.replace(
  /<td className="py-3 px-3">\s*<span className=\{`inline-block px-2 py-0\.5 text-\[9px\] font-bold uppercase tracking-widest \$\{rec\.type === 'online' \? 'bg-\[#e3f2e1\] text-\[#2d6b2a\]' : 'bg-\[#f0f0f0\] text-\[#5a5a40\]'\}`\}>\s*\{rec\.type\}\s*<\/span>\s*<\/td>/,
  ''
);

fs.writeFileSync('src/components/ResultLookup.tsx', content);
