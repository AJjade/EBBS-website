const fs = require('fs');
const path = require('path');

const raw1 = fs.readFileSync(path.join(__dirname, 'raw_tamil_1.txt'), 'utf8');
const raw2 = fs.readFileSync(path.join(__dirname, 'raw_tamil_2.txt'), 'utf8');
const raw3 = fs.readFileSync(path.join(__dirname, 'raw_tamil_3.txt'), 'utf8');
const raw = raw2 + '\n' + raw1 + '\n' + raw3;

const bookNamesMap = {
  'ஆதியாகமம்': 'genesis',
  'யாத்திராகமம்': 'exodus',
  'லேவியராகமம்': 'leviticus',
  'எண்ணாகமம்': 'numbers',
  'உபாகமம்': 'deuteronomy'
};

const regex = /(?:^|\n)\*\*?(ஆதியாகமம்|யாத்திராகமம்|லேவியராகமம்|எண்ணாகமம்|உபாகமம்)\s+(\d+):\s*(.*?)(?=(?:\n\*\*?(?:ஆதியாகமம்|யாத்திராகமம்|லேவியராகமம்|எண்ணாகமம்|உபாகமம்)\s+\d+:|$))/gs;

const parsedData = {
  genesis: {},
  exodus: {},
  leviticus: {},
  numbers: {},
  deuteronomy: {}
};

let match;
while ((match = regex.exec(raw)) !== null) {
  const tamilBook = match[1].trim();
  const book = bookNamesMap[tamilBook];
  const chapter = parseInt(match[2].trim(), 10);
  const text = match[3].trim().split('\n').filter(line => !line.startsWith('____') && line.trim() !== '').map(line => line.trim()).join('<br/>').replace(/"/g, '\\"');
  
  parsedData[book][chapter] = `<p class=\\"mb-4\\"><strong>${tamilBook} ${chapter}: </strong>${text}</p>`;
}

for (const book of Object.keys(parsedData)) {
  const tsFile = path.join(__dirname, `${book}Notes.ts`);
  if (!fs.existsSync(tsFile)) continue;
  
  let content = fs.readFileSync(tsFile, 'utf8');
  
  for (const chapter of Object.keys(parsedData[book])) {
    const tamilContent = parsedData[book][chapter];
    const chapterRef = `bibleChapter: ${chapter},`;
    
    // Check if it already has contentTamil
    const chapterRegex = new RegExp(`(bibleChapter:\\s*${chapter},.*?)(contentTamil:\\s*".*?",)?(\\s*(?:outlineKids|tags|authorId))`, 's');
    
    if (content.match(chapterRegex)) {
        if (content.match(chapterRegex)[2]) { // Already has contentTamil
            // we overwrite it just in case
            content = content.replace(chapterRegex, `$1contentTamil: "${tamilContent}",\n    $3`);
        } else { // Does not have it
            content = content.replace(chapterRegex, `$1contentTamil: "${tamilContent}",\n    $3`);
        }
    }
  }
  
  fs.writeFileSync(tsFile, content, 'utf8');
  console.log(`Updated ${book}Notes.ts with ${Object.keys(parsedData[book]).length} chapters`);
}
