import { DEUTERONOMY_POSTS } from './deuteronomyNotes';

DEUTERONOMY_POSTS.forEach((p, idx) => {
  console.log(`\n===================================`);
  console.log(`Post ${idx + 1}: id=${p.id} title=${p.title} bibleChapter=${p.bibleChapter}`);
  
  // Extract paragraphs of English
  const enMatches = p.content.match(/<p class="mb-4">(.*?)<\/p>/g) || [];
  console.log(`English paragraphs count: ${enMatches.length}`);
  enMatches.forEach((para, pIdx) => {
    const text = para.replace(/<[^>]+>/g, '').substring(0, 80);
    console.log(`  [EN P${pIdx + 1}] ${text}...`);
  });

  // Extract paragraphs of Tamil
  const taMatches = p.contentTamil.match(/<p class="mb-4">(.*?)<\/p>/g) || [];
  console.log(`Tamil paragraphs count: ${taMatches.length}`);
  taMatches.forEach((para, pIdx) => {
    const text = para.replace(/<[^>]+>/g, '').substring(0, 80);
    console.log(`  [TA P${pIdx + 1}] ${text}...`);
  });
});
