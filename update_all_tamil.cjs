const fs = require('fs');
const path = require('path');

const raw1 = fs.readFileSync(path.join(__dirname, 'src', 'data', 'raw_tamil_1.txt'), 'utf8');
const raw2 = fs.readFileSync(path.join(__dirname, 'src', 'data', 'raw_tamil_2.txt'), 'utf8');
const raw3 = fs.readFileSync(path.join(__dirname, 'src', 'data', 'raw_tamil_3.txt'), 'utf8');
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
  
  for(const chapter of chapters) {
     parsedData[book][chapter] = `<p class=\\"mb-4\\"><strong>${tamilBook} ${chapterStr}: </strong>${text}</p>`;
  }
}

const files = [
  'genesisNotes.ts',
  'exodusNotes.ts',
  'leviticusNotes.ts',
  'numbersNotes.ts',
  'deuteronomyNotes.ts'
];

for (const file of files) {
  const filePath = path.join(__dirname, 'src', 'data', file);
  if (!fs.existsSync(filePath)) continue;
  const bookName = file.replace('Notes.ts', '');
  
  let content = fs.readFileSync(filePath, 'utf8');
  
  const blockRegex = /(\{\s*id:\s*'([a-z]+)-ch-(.*?)',.*?\n\s*\})/gs;
  
  let count = 0;
  content = content.replace(blockRegex, (block, p1, bName, chapterRangeStr) => {
    
    // figure out which chapters are in this block
    let chList = [];
    if (chapterRangeStr.includes('-')) {
        const parts = chapterRangeStr.split('-');
        const start = parseInt(parts[0], 10);
        const end = parseInt(parts[1], 10);
        for(let c = start; c <= end; c++) chList.push(c);
    } else {
        chList.push(parseInt(chapterRangeStr, 10));
    }
    
    // combine the tamil content for these chapters
    let combinedTamil = '';
    for(const c of chList) {
       if (parsedData[bName][c]) {
           combinedTamil += parsedData[bName][c];
       }
    }
    
    // reconstruct the block
    const lines = block.split('\n');
    const cleanLines = [];
    let hasInserted = false;
    for (const line of lines) {
      if (line.match(/^\s*contentTamil\s*:/)) {
          // ignore existing contentTamil
          continue; 
      }
      
      cleanLines.push(line);
      
      // insert after content:
      if (line.match(/^\s*content\s*:/) && combinedTamil) {
         cleanLines.push(`    contentTamil: "${combinedTamil}",`);
         hasInserted = true;
         count++;
      }
    }
    
    return cleanLines.join('\n');
  });
  
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Processed ${file}: updated ${count} posts.`);
}
