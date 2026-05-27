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

const regex = /(?:^|\n)(?:\*\*)?(ஆதியாகமம்|யாத்திராகமம்|லேவியராகமம்|எண்ணாகமம்|உபாகமம்)\s+(\d+(?:[–-]\d+)?):\s*(.*?)(?=(?:\n(?:\*\*)?(?:ஆதியாகமம்|யாத்திராகமம்|லேவியராகமம்|எண்ணாகமம்|உபாகமம்)\s+\d+(?:[–-]\d+)?:\s*|$))/gs;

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
  
  // Handle things like "35-36"
  const chapterStr = match[2].trim();
  let chapters = [];
  if (chapterStr.includes('–')) {
    const parts = chapterStr.split('–');
    const start = parseInt(parts[0], 10);
    const end = parseInt(parts[1], 10);
    for (let c = start; c <= end; c++) chapters.push(c);
  } else if (chapterStr.includes('-')) {
    const parts = chapterStr.split('-');
    const start = parseInt(parts[0], 10);
    const end = parseInt(parts[1], 10);
    for (let c = start; c <= end; c++) chapters.push(c);
  } else {
    chapters.push(parseInt(chapterStr, 10));
  }
  
  const text = match[3].trim().split('\n').filter(line => !line.startsWith('____') && line.trim() !== '').map(line => line.trim()).join('<br/>').replace(/"/g, '\\"');
  
  for (const chapter of chapters) {
    parsedData[book][chapter] = `<p class=\\"mb-4\\"><strong>${tamilBook} ${chapterStr}: </strong>${text}</p>`;
  }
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
    
    // Actually wait, let's process each post one by one to avoid matching multiple occurrences.
    // Instead of string replace, let's use a replacer function on the specific post block
    const postBlockRegex = new RegExp(`({\\s*id:\\s*'${book}-ch-${chapter}(?:[–-]\\d+)?',.*?bibleChapter:\\s*${chapter},.*?)(contentTamil:\\s*".*?",)?(.*?)(\\s*})`, 's');
    
    if (content.match(postBlockRegex)) {
        if (content.match(postBlockRegex)[2]) {
             content = content.replace(postBlockRegex, `$1contentTamil: "${tamilContent}",$3$4`);
        } else {
             content = content.replace(postBlockRegex, `$1\n    contentTamil: "${tamilContent}",$3$4`);
        }
    } else {
        // Fallback for cases where it didn't match
        // console.log(`Fallback for ${book} chapter ${chapter}`);
    }
  }
  
  fs.writeFileSync(tsFile, content, 'utf8');
  console.log(`Updated ${book}Notes.ts with ${Object.keys(parsedData[book]).length} chapters`);
}
