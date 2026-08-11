import fs from 'fs';
let content = fs.readFileSync('src/components/OfflineTestManager.tsx', 'utf8');

const oldParse = `
          let internals: Record<string, number> = {};
          let answers: Record<string, string> = {};
          
          Object.keys(row).forEach(key => {
            const val = (row[key] || '').toString().trim();
            if (key.toLowerCase().startsWith('internal') || key.toLowerCase().startsWith('quiz')) {
              const numVal = parseFloat(val.split('/')[0]);
              if (!isNaN(numVal)) internals[key] = numVal;
            } else if (key.match(/^Q\\d+$/i)) {
              answers[key.toUpperCase()] = val.toUpperCase();
            }
          });
`;

const newParse = `
          let internals: Record<string, number> = {};
          let internalsMax: Record<string, number> = {};
          let answers: Record<string, string> = {};
          
          Object.keys(row).forEach(key => {
            const val = (row[key] || '').toString().trim();
            if (key.toLowerCase().startsWith('internal') || key.toLowerCase().startsWith('quiz')) {
              const parts = val.split('/');
              const numVal = parseFloat(parts[0]);
              if (!isNaN(numVal)) {
                 internals[key] = numVal;
                 if (parts.length > 1) {
                    const maxVal = parseFloat(parts[1]);
                    if (!isNaN(maxVal)) internalsMax[key] = maxVal;
                 } else {
                    internalsMax[key] = 50; // Fallback to 50 if they didn't provide /
                 }
              }
            } else if (key.match(/^Q\\d+$/i)) {
              answers[key.toUpperCase()] = val.toUpperCase();
            }
          });
`;

content = content.replace(
  /let internals: Record<string, number> = \{\};\s*let answers: Record<string, string> = \{\};\s*Object\.keys\(row\)\.forEach\(key => \{\s*const val = \(row\[key\] \|\| ''\)\.toString\(\)\.trim\(\);\s*if \(key\.toLowerCase\(\)\.startsWith\('internal'\) \|\| key\.toLowerCase\(\)\.startsWith\('quiz'\)\) \{\s*const numVal = parseFloat\(val\.split\('\/'\)\[0\]\);\s*if \(!isNaN\(numVal\)\) internals\[key\] = numVal;\s*\} else if \(key\.match\(\/\^Q\\d\+\$\/i\)\) \{\s*answers\[key\.toUpperCase\(\)\] = val\.toUpperCase\(\);\s*\}\s*\}\);/,
  newParse.trim()
);

// We need to store internalsMax in the result:
content = content.replace(
  '            internals,\n            answers,',
  '            internals,\n            internalsMax,\n            answers,'
);

fs.writeFileSync('src/components/OfflineTestManager.tsx', content);
