const fs = require('fs');
const raw = fs.readFileSync('src/data/raw_notes_exodus.txt', 'utf8');
const regex = /(?:^|\n)Exodus (\d+(?:[-\u2013\u2014]\d+)?): /g;
let match;
while ((match = regex.exec(raw)) !== null) {
  console.log(match[1]);
}
