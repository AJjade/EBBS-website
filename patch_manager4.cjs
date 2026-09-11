const fs = require('fs');

const path = 'src/components/OfflineTestManager.tsx';
let content = fs.readFileSync(path, 'utf8');

const targetStr = `
        if (lowerKey.match(/^q\\d+$/i)) {
          answers[lowerKey.toUpperCase()] = val.toUpperCase();
        } else {
`;

const replacementStr = `
        if (lowerKey.match(/^q\\d+$/i)) {
          answers[lowerKey.toUpperCase()] = testSet.testType === 'written' ? val : val.toUpperCase();
        } else {
`;

content = content.replace(targetStr.trim(), replacementStr.trim());

fs.writeFileSync(path, content);
console.log("manager part 4 patched");
