const fs=require('fs');
let c=fs.readFileSync('update_adults.cjs', 'utf8');
c = c.replace(/\\\$\{id\}/g, '${id}');
c = c.replace(/\\\$\{name\}/g, '${name}');
c = c.replace(/\\\$\{JSON\.stringify\(answers\)\}/g, '${JSON.stringify(answers)}');
c = c.replace(/\\\$\{qStr\}/g, '${qStr}');
c = c.replace(/\\\$\{aStr\}/g, '${aStr}');
fs.writeFileSync('update_adults.cjs', c);
