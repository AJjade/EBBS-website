import fs from 'fs';
let content = fs.readFileSync('src/types.ts', 'utf8');

content = content.replace(
  '  internals: Record<string, number>;',
  '  internals: Record<string, number>;\n  internalsMax?: Record<string, number>;'
);

content = content.replace(
  '  internals?: Record<string, number>; // e.g. { "Internal 1": 50, "Internal 2": 49 }',
  '  internals?: Record<string, number>; // e.g. { "Internal 1": 50, "Internal 2": 49 }\n  internalsMax?: Record<string, number>;'
);

fs.writeFileSync('src/types.ts', content);
