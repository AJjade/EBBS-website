const fs = require('fs');
const text = fs.readFileSync('test_questions.txt', 'utf8');
const normalizedRaw = text.replace(/\r\n/g, '\n');
const rawQuestions = normalizedRaw.split(/(?=### \d+\.)/g).map(s => s.trim()).filter(s => s.startsWith('###'));
console.log(rawQuestions.length);
