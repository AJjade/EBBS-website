const fs = require('fs');
const path = require('path');

function processFile(inputFile, outputFile, bookName, regex, arrayName) {
  const raw = fs.readFileSync(path.join('src/data', inputFile), 'utf8');
  let match;
  const chapters = [];
  let lastIndex = 0;

  while ((match = regex.exec(raw)) !== null) {
    if (chapters.length > 0) {
      chapters[chapters.length - 1].content = raw.substring(lastIndex, match.index).trim();
    }
    chapters.push({
      chapterNum: match[1],
      title: match[2].trim(),
      content: ''
    });
    lastIndex = match.index + match[0].length;
  }

  if (chapters.length > 0) {
    chapters[chapters.length - 1].content = raw.substring(lastIndex).trim();
  }

  if (chapters.length === 0) {
    chapters.push({
      chapterNum: 'All',
      title: 'Notes',
      content: raw
    });
  }

  console.log('Found ' + chapters.length + ' chapters for ' + bookName + '.');

  let out = "import { Post } from '../types';\n\nexport const " + arrayName + ": Post[] = [\n";

  chapters.forEach((ch, idx) => {
    let paragraphs = ch.content.split('\\n').filter(p => !p.match(/^Module \\d+:/i) && !p.match(/^Part \\d+:/i) && !p.match(/^Introduction:/i) && !p.match(/^Teaching Notes:/i) && p.trim() !== '');
    // add title as the first paragraph to ensure nothing is lost.
    paragraphs.unshift(ch.title);
    
    const htmlContent = paragraphs.map((p, i) => {
        let content = p.trim();
        if (i===0) {
            return '<p class="mb-4"><strong>' + content + '</strong></p>';
        }
        return '<p class="mb-4">' + content + '</p>';
    }).join('');
    
    let cleanNum = parseInt(ch.chapterNum);
    if (isNaN(cleanNum)) cleanNum = 1;

    // generate a nice title
    let shortTitle = ch.title;
    let firstDot = shortTitle.indexOf('.');
    if (firstDot !== -1) shortTitle = shortTitle.substring(0, firstDot);
    if (shortTitle.length > 60) shortTitle = shortTitle.substring(0, 60) + "...";

    out += "  {\n";
    out += "    id: '" + bookName.toLowerCase() + "-ch-" + ch.chapterNum.replace(/\\s+/g, '-') + "',\n";
    out += "    title: " + JSON.stringify(bookName + " " + ch.chapterNum + ": " + shortTitle) + ",\n";
    out += "    bibleBook: '" + bookName + "',\n";
    out += "    bibleChapter: " + cleanNum + ",\n";
    out += "    content: " + JSON.stringify(htmlContent) + ",\n";
    out += "    tags: ['" + bookName + "', 'Exegesis'],\n";
    out += "    authorId: 'simulated-admin-1',\n";
    out += "    createdAt: new Date('2026-05-23T10:00:00Z').toISOString(),\n";
    out += "    updatedAt: new Date('2026-05-23T10:00:00Z').toISOString(),\n";
    out += "  },\n";
  });

  out += "];\n";

  fs.writeFileSync(path.join('src/data', outputFile), out);
  console.log('Done writing ' + outputFile);
}

processFile('raw_notes_2.txt', 'genesisNotes.ts', 'Genesis', /(?:^|\n)Genesis (\d+(?:[-\u2013\u2014]\d+)?): (.*?)$/gm, 'GENESIS_POSTS');
processFile('raw_notes_exodus.txt', 'exodusNotes.ts', 'Exodus', /(?:^|\n)Exodus (\d+(?:[-\u2013\u2014]\d+)?): (.*?)$/gm, 'EXODUS_POSTS');
processFile('raw_notes_leviticus.txt', 'leviticusNotes.ts', 'Leviticus', /(?:^|\n)Leviticus (\d+(?:[-\u2013\u2014]\d+)?): (.*?)$/gm, 'LEVITICUS_POSTS');
processFile('raw_notes_numbers.txt', 'numbersNotes.ts', 'Numbers', /(?:^|\n)Numbers (\d+(?:[-\u2013\u2014]\d+)?): (.*?)$/gm, 'NUMBERS_POSTS');
processFile('raw_notes_deuteronomy.txt', 'deuteronomyNotes.ts', 'Deuteronomy', /(?:^|\n)Deuteronomy (\d+(?:[-\u2013\u2014]\d+)?): (.*?)$/gm, 'DEUTERONOMY_POSTS');
