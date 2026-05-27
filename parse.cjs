const fs = require('fs');

const raw = fs.readFileSync('src/data/raw_notes_2.txt', 'utf8');

// The pattern separates by "Genesis X:"
// But we have double newlines between chapters sometimes, or just starts of lines.
const regex = /^Genesis (\d+): (.*?)$/gm;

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

console.log(`Found ${chapters.length} chapters.`);

let out = `import { Post } from '../types';\n\nexport const GENESIS_POSTS: Post[] = [\n`;

chapters.forEach((ch, idx) => {
  // split content into paragraphs
  const paragraphs = ch.content.split('\n').filter(p => p.trim() !== '');
  const htmlContent = paragraphs.map(p => `<p class="mb-4">${p.trim()}</p>`).join('\\n');
  
  out += `  {
    id: 'genesis-ch-${ch.chapterNum}',
    title: 'Genesis ${ch.chapterNum}: ${ch.title.replace(/'/g, "\\'")}',
    bibleBook: 'Genesis',
    bibleChapter: ${ch.chapterNum},
    content: '${htmlContent.replace(/'/g, "\\'")}',
    tags: ['Genesis', 'Chapter ${ch.chapterNum}', 'Exegesis'],
    authorId: 'simulated-admin-1',
    createdAt: new Date('2026-05-23T10:00:00Z').toISOString(),
    updatedAt: new Date('2026-05-23T10:00:00Z').toISOString(),
  },\n`;
});

out += `];\n`;

fs.writeFileSync('src/data/genesisNotes.ts', out);
console.log('Done writing genesisNotes.ts');
