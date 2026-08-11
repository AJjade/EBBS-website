import fs from 'fs';

let content = fs.readFileSync('src/types.ts', 'utf8');

content = content.replace(
  '  createdAt?: any;',
  '  createdAt?: any;\n  titleOverride?: string;\n  maxScoreOverride?: number;'
);

fs.writeFileSync('src/types.ts', content);
