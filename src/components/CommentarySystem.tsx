/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, Plus, Filter, Edit, Trash2, BookOpen, Tag, Calendar, User, Eye, EyeOff, Bold, Italic, Heading, Quote, List, Landmark, FileText, Download } from 'lucide-react';
import { Post } from '../types';
import { getPosts, savePost, removePost, SimulatedUserState } from '../firebase';

// Converts raw HTML containing editorial markup to a clean, easy-to-type visual representation with zero code.
export const convertHtmlToVisual = (html: string): string => {
  if (!html) return '';
  let text = html;

  // Unify standard tags first
  // Blockquote: replace with custom quote tag
  text = text.replace(/<blockquote[^>]*?>\s*(?:"|&ldquo;|“)?(.*?)(?:"|&rdquo;|”)?\s*<\/blockquote>/gis, '[QUOTE]\n$1\n[/QUOTE]');
  
  // Headings
  text = text.replace(/<h2[^>]*?>\s*(.*?)\s*<\/h2>/gis, '[HEADING]\n$1\n[/HEADING]');
  text = text.replace(/<h3[^>]*?>\s*(.*?)\s*<\/h3>/gis, '[SUBHEADING]\n$1\n[/SUBHEADING]');
  
  // Bold & Italic
  text = text.replace(/<strong[^>]*?>\s*(.*?)\s*<\/strong>/gis, '**$1**');
  text = text.replace(/<b[^>]*?>\s*(.*?)\s*<\/b>/gis, '**$1**');
  text = text.replace(/<em[^>]*?>\s*(.*?)\s*<\/em>/gis, '*$1*');
  text = text.replace(/<i[^>]*?>\s*(.*?)\s*<\/i>/gis, '*$1*');

  // Bullet Lists (e.g. <ul><li>...</li></ul>)
  text = text.replace(/<ul[^>]*?>([\s\S]*?)<\/ul>/gi, (match, body) => {
    const items = body.replace(/<li[^>]*?>\s*(.*?)\s*<\/li>/gis, '- $1\n');
    return '\n' + items.trim() + '\n';
  });

  // Paragraph tags: replace </p> with double newlines
  text = text.replace(/<\/p>\s*<p[^>]*?>/gi, '\n\n');
  text = text.replace(/<p[^>]*?>/gi, '');
  text = text.replace(/<\/p>/gi, '');

  // Line breaks
  text = text.replace(/<br\s*\/?>/gi, '\n');

  // Strip any remaining unknown raw HTML tags to prevent clutter
  text = text.replace(/<\/?[^>]+(>|$)/g, "");

  // Trim and clean spaces
  text = text.trim();
  
  return text;
};

// Formats **bold** and *italic* within blocks into correct secure HTML presentation
const parseInlineVisual = (str: string): string => {
  let output = str;
  output = output.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  output = output.replace(/\*(.*?)\*/g, '<em>$1</em>');
  return output;
};

// Converts user's simple visual typing back to correct styled database-ready HTML on the fly.
export const convertVisualToHtml = (text: string): string => {
  if (!text) return '';
  
  // Split the raw text by double newlines or single newlines with spaces to parse block by block
  const blocks = text.split(/\n\s*\n+/);
  
  return blocks.map(block => {
    const trimmed = block.trim();
    if (!trimmed) return '';

    // Quote Block [QUOTE] ... [/QUOTE]
    if (trimmed.startsWith('[QUOTE]') && trimmed.endsWith('[/QUOTE]')) {
      const interior = trimmed.substring(7, trimmed.length - 8).trim();
      const formated = parseInlineVisual(interior);
      return `<blockquote class="border-l-4 border-[#b87333] pl-4 italic my-4 text-[#1a1a1a]/80 font-serif">\n  "${formated}"\n</blockquote>`;
    }

    // Heading [HEADING] ... [/HEADING]
    if (trimmed.startsWith('[HEADING]') && trimmed.endsWith('[/HEADING]')) {
      const interior = trimmed.substring(9, trimmed.length - 10).trim();
      return `<h2 class="font-serif text-xl font-bold text-[#1a1a1a] mt-6 mb-3">${parseInlineVisual(interior)}</h2>`;
    }

    // Subheading [SUBHEADING] ... [/SUBHEADING]
    if (trimmed.startsWith('[SUBHEADING]') && trimmed.endsWith('[/SUBHEADING]')) {
      const interior = trimmed.substring(12, trimmed.length - 13).trim();
      return `<h3 class="font-serif text-lg font-bold text-[#b87333] mt-4 mb-2">${parseInlineVisual(interior)}</h3>`;
    }

    // Unordered Bullet List block (starts with - or *)
    const lines = trimmed.split('\n');
    if (lines.length > 0 && lines.every(line => line.trim().startsWith('-') || line.trim().startsWith('*'))) {
      const items = lines.map(line => {
        const itemText = line.trim().replace(/^[-*]\s*/, '');
        return `<li class="mb-1.5 list-disc ml-5 text-xs text-[#1a1a1a]/85 leading-relaxed font-serif">${parseInlineVisual(itemText)}</li>`;
      }).join('\n');
      return `<ul class="my-3 space-y-1">\n${items}\n</ul>`;
    }

    // Regular Paragraph
    return `<p class="mb-4">${parseInlineVisual(trimmed)}</p>`;
  }).filter(Boolean).join('\n');
};

const BIBLE_BOOKS_ORDER = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth', 
  '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther', 
  'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 
  'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
  'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', 
  '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation'
];

interface CommentarySystemProps {
  currentUser: SimulatedUserState | null;
}

export default function CommentarySystem({ currentUser }: CommentarySystemProps) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBook, setSelectedBook] = useState<string>('All');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [languageMode, setLanguageMode] = useState<'en' | 'ta' | 'dual'>('en');
  const [audienceMode, setAudienceMode] = useState<'kids' | 'all'>('all');
  const [mobileView, setMobileView] = useState<'list' | 'reader'>('list');
  
  // Editor States
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBook, setEditBook] = useState('Genesis');
  const [editChapter, setEditChapter] = useState(1);
  
  // Storage for the 4 variants
  const [editContent, setEditContent] = useState('');
  const [editContentTamil, setEditContentTamil] = useState('');
  const [editOutlineKids, setEditOutlineKids] = useState('');
  const [editOutlineKidsTamil, setEditOutlineKidsTamil] = useState('');
  
  // Editor View controls
  const [activeEditorTarget, setActiveEditorTarget] = useState<'en_full' | 'ta_full' | 'en_kids' | 'ta_kids'>('en_full');
  const [visualContent, setVisualContent] = useState('');
  const [editorMode, setEditorMode] = useState<'visual' | 'html'>('visual');
  const [editTags, setEditTags] = useState('');
  const [editorPreview, setEditorPreview] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  const sortPostsByBibleOrder = (postsList: Post[]): Post[] => {
    return [...postsList].sort((a, b) => {
      const idxA = BIBLE_BOOKS_ORDER.indexOf(a.bibleBook);
      const idxB = BIBLE_BOOKS_ORDER.indexOf(b.bibleBook);
      const orderA = idxA === -1 ? 999 : idxA;
      const orderB = idxB === -1 ? 999 : idxB;
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      return a.bibleChapter - b.bibleChapter;
    });
  };

  const fetchPostList = async () => {
    setLoading(true);
    try {
      const dbPosts = await getPosts();
      const sorted = sortPostsByBibleOrder(dbPosts);
      setPosts(sorted);
      if (sorted.length > 0 && !selectedPost) {
        setSelectedPost(sorted[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPosts = sortPostsByBibleOrder(
    posts.filter(post => {
      const matchesSearch = 
        post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.bibleBook.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesBook = selectedBook === 'All' || post.bibleBook === selectedBook;

      return matchesSearch && matchesBook;
    })
  );

  // Auto-select first result when filtering
  useEffect(() => {
    if (filteredPosts.length > 0 && (!selectedPost || !filteredPosts.some(p => p.id === selectedPost.id))) {
      setSelectedPost(filteredPosts[0]);
    }
  }, [selectedBook, searchTerm, posts]);

  useEffect(() => {
    fetchPostList();
  }, []);

  const handleCreateNew = () => {
    setEditId(null);
    setEditTitle('');
    setEditBook('Genesis');
    setEditChapter(1);
    const initialHtml = `<h2>Context of the Scripture</h2>\n<p>Use this space to outline the historical, literary, and theological setting...</p>\n\n<blockquote>\n  "Write or cite specific scripture verses inside a beautiful quote block like this."\n</blockquote>\n\n<h3>Theological Exegesis</h3>\n<p>Discuss the deep meanings, Greek/Hebrew word searches (e.g., Logoi, Hesed), and covenantal cross-references here. Select text above and tap <strong>B</strong> or <strong>I</strong> to inject styles!</p>`;
    setEditContent(initialHtml);
    setEditContentTamil('');
    setEditOutlineKids('');
    setEditOutlineKidsTamil('');
    setVisualContent(convertHtmlToVisual(initialHtml));
    setEditTags('Scripture, Exegesis');
    setIsEditing(true);
    setEditorPreview(false);
    setEditorMode('visual');
    setActiveEditorTarget('en_full');
    setMobileView('reader');
  };

  const handleEdit = (post: Post) => {
    setEditId(post.id);
    setEditTitle(post.title);
    setEditBook(post.bibleBook);
    setEditChapter(post.bibleChapter);
    setEditContent(post.content);
    setEditContentTamil(post.contentTamil || '');
    setEditOutlineKids(post.outlineKids || '');
    setEditOutlineKidsTamil(post.outlineKidsTamil || '');
    setVisualContent(convertHtmlToVisual(post.content));
    setEditTags(post.tags.join(', '));
    setIsEditing(true);
    setEditorPreview(false);
    setEditorMode('visual');
    setActiveEditorTarget('en_full');
    setMobileView('reader');
  };

  const handleDelete = async (postId: string) => {
    if (confirm('Are you absolutely certain you want to remove this academic commentary?')) {
      try {
        await removePost(postId);
        await fetchPostList();
        if (selectedPost?.id === postId) {
          setSelectedPost(null);
        }
      } catch (err) {
        alert('Permission denied or network failure.');
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle || !editContent) {
      alert('Please provide a title and theological content.');
      return;
    }

    const tagsArray = editTags
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const newPost: Post = {
      id: editId || 'post-' + Date.now(),
      title: editTitle,
      bibleBook: editBook,
      bibleChapter: Number(editChapter),
      content: editContent,
      contentTamil: editContentTamil,
      outlineKids: editOutlineKids,
      outlineKidsTamil: editOutlineKidsTamil,
      tags: tagsArray,
      authorId: currentUser?.uid || 'simulated-admin-1',
      createdAt: editId ? posts.find(p => p.id === editId)?.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    try {
      await savePost(newPost);
      setIsEditing(false);
      await fetchPostList();
      setSelectedPost(newPost);
    } catch (err) {
      alert('Failed to publish commentary. Please verify Admin access.');
    }
  };

  const downloadDocumentFile = (htmlContent: string, fileName: string, asWord: boolean) => {
    const mimeType = asWord ? 'application/msword;charset=utf-8' : 'text/html;charset=utf-8';
    const blob = new Blob(['\ufeff' + htmlContent], {
      type: mimeType
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const generateBookHtml = (bookName: string, postsToExport: Post[]) => {
    const sortedPosts = [...postsToExport].sort((a, b) => a.bibleChapter - b.bibleChapter);
    let chaptersHtml = '';
    
    sortedPosts.forEach((post) => {
      const editDate = new Date(post.updatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
      chaptersHtml += `
        <div class="chapter-container">
          <h2 class="chapter-heading">${post.bibleBook} ${post.bibleChapter} — ${post.title}</h2>
          <div class="meta-info">Document Version: ${editDate} | Academic Series</div>
          <div class="tags-row">
            ${post.tags.map(t => `<span class="tag-badge">#${t}</span>`).join(' ')}
          </div>
          
          <div class="lang-section">
            <h3 class="section-title">English Commentary & Exegesis</h3>
            <div class="theology-content">
              ${post.content || '<p class="no-content">No English notes available.</p>'}
            </div>
          </div>

          ${post.outlineKids ? `
          <div class="lang-section kids-section">
            <h3 class="section-title" style="color: #b87333;">English Study Outline (For Kids)</h3>
            <div class="theology-content">
              ${post.outlineKids}
            </div>
          </div>
          ` : ''}

          ${(post.contentTamil || post.outlineKidsTamil) ? `
          <div class="lang-section text-tamil">
            <h3 class="section-title">தமிழ் உரை விளக்கம் (Tamil Exegesis)</h3>
            <div class="theology-content">
              ${post.contentTamil || '<p class="no-content">தமிழ் உரை விளக்கம் இன்னும் சேர்க்கப்படவில்லை.</p>'}
            </div>
          </div>
          ` : ''}

          ${post.outlineKidsTamil ? `
          <div class="lang-section kids-section text-tamil">
            <h3 class="section-title" style="color: #b87333;">குழந்தைகளுக்கான விளக்கம் (Tamil Kids Outline)</h3>
            <div class="theology-content">
              ${post.outlineKidsTamil}
            </div>
          </div>
          ` : ''}
        </div>
      `;
    });

    return `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <title>${bookName} Exegesis Notebook - El-Bethel</title>
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          @page {
            size: 8.5in 11in;
            margin: 1.0in 1.0in 1.0in 1.0in;
          }
          body {
            font-family: 'Georgia', 'Times New Roman', serif;
            font-size: 11.5pt;
            line-height: 1.6;
            color: #2b2b2b;
            word-wrap: break-word;
            overflow-wrap: break-word;
          }
          .cover {
            text-align: center;
            margin-top: 1.5in;
            margin-bottom: 2.0in;
          }
          .cover-title {
            font-family: 'Century Gothic', 'Arial', sans-serif;
            font-size: 28pt;
            font-weight: bold;
            color: #b87333;
            margin-bottom: 12pt;
          }
          .cover-subtitle {
            font-size: 14pt;
            font-style: italic;
            color: #5a5a40;
            margin-bottom: 30pt;
          }
          .cover-divider {
            width: 200px;
            height: 2px;
            background-color: #b87333;
            margin: 30pt auto;
          }
          .cover-institution {
            font-family: 'Century Gothic', 'Arial', sans-serif;
            font-size: 13pt;
            font-weight: bold;
            letter-spacing: 1.5px;
            color: #1a1a1a;
            margin-bottom: 6pt;
          }
          .cover-meta {
            font-family: 'Century Gothic', 'Arial', sans-serif;
            font-size: 10pt;
            color: #666666;
            margin-top: 100pt;
          }
          .page-break {
            page-break-after: always;
          }
          .chapter-container {
            margin-bottom: 40pt;
          }
          .chapter-heading {
            font-family: 'Century Gothic', 'Arial', sans-serif;
            font-size: 20pt;
            color: #1a1a1a;
            border-bottom: 1.5pt solid #b87333;
            padding-bottom: 4pt;
            margin-top: 40pt;
            margin-bottom: 10pt;
            page-break-before: always;
          }
          .meta-info {
            font-family: 'Century Gothic', 'Arial', sans-serif;
            font-size: 9pt;
            color: #666666;
            margin-bottom: 12pt;
            font-style: italic;
          }
          .tags-row {
            margin-bottom: 18pt;
          }
          .tag-badge {
            font-family: 'Courier New', monospace;
            background-color: #f5f5f0;
            border: 1px solid #e0e0d8;
            padding: 2pt 5pt;
            font-size: 8.5pt;
            color: #5a5a40;
            margin-right: 4pt;
          }
          .lang-section {
            margin-bottom: 24pt;
          }
          .kids-section {
            background-color: #faf9f5;
            padding: 10pt;
            border: 1px dashed #b87333;
            margin-top: 10pt;
          }
          .section-title {
            font-family: 'Century Gothic', 'Arial', sans-serif;
            font-size: 13pt;
            color: #b87333;
            margin-top: 15pt;
            margin-bottom: 8pt;
            font-weight: bold;
            border-left: 3px solid #1a1a1a;
            padding-left: 6pt;
          }
          .theology-content {
            text-align: justify;
            text-justify: inter-word;
            word-break: break-word;
            overflow-wrap: break-word;
          }
          p {
            margin-top: 0;
            margin-bottom: 10pt;
            text-align: justify;
            text-justify: inter-word;
            word-break: break-word;
            overflow-wrap: break-word;
          }
          blockquote {
            font-style: italic;
            border-left: 3pt solid #b87333;
            padding-left: 12pt;
            margin-left: 12pt;
            margin-top: 12pt;
            margin-bottom: 12pt;
            color: #4a4a4a;
            background-color: #faf9f6;
          }
          ul, ol {
            margin-top: 0;
            margin-bottom: 12pt;
            padding-left: 20pt;
          }
          li {
            margin-bottom: 4pt;
            text-align: justify;
            text-justify: inter-word;
            word-break: break-word;
            overflow-wrap: break-word;
          }
          .no-content {
            color: #999999;
            font-style: italic;
          }
          .text-tamil {
            font-family: 'Latha', 'Tamil Sangam MN', 'Times New Roman', serif;
            word-break: break-word;
            overflow-wrap: break-word;
          }
        </style>
      </head>
      <body>
        <div class="cover">
          <div class="cover-institution">EL-BETHEL APOSTOLIC MINISTRIES</div>
          <div class="cover-subtitle">Seminary Academic Registry & Library</div>
          <div class="cover-divider"></div>
          <h1 class="cover-title">${bookName.toUpperCase()}</h1>
          <div class="cover-subtitle">Complete Exposition & Theological Commentary</div>
          <div class="cover-meta">
            Compiled dynamically from active cloud study indexes<br>
            Date: ${new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}<br>
            Total chapters included: ${postsToExport.length}
          </div>
        </div>
        
        <div class="page-break"></div>

        <div style="margin-top: 40pt; margin-bottom: 40pt;">
          <h2 style="font-family: 'Century Gothic', Arial, sans-serif; color: #1a1a1a; border-bottom: 1.5pt solid #1a1a1a; padding-bottom: 4pt;">Index of Chapters</h2>
          <table style="width: 100%; border-collapse: collapse; margin-top: 15pt;">
            ${sortedPosts.map(p => `
              <tr>
                <td style="font-family: 'Century Gothic', Arial, sans-serif; font-size: 11pt; padding: 6pt 0; width: 70%; border-bottom: 1px solid #eeeeee;">
                  <strong>${p.bibleBook} ${p.bibleChapter}</strong>: ${p.title}
                </td>
                <td style="font-family: 'Century Gothic', Arial, sans-serif; font-size: 10pt; text-align: right; font-style: italic; color: #666666; border-bottom: 1px solid #eeeeee;">
                  Exegesis Dossier
                </td>
              </tr>
            `).join('')}
          </table>
        </div>

        <div class="page-break"></div>
        ${chaptersHtml}
      </body>
      </html>
    `;
  };

  const generateChapterHtml = (post: Post) => {
    const editDate = new Date(post.updatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    return `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <title>${post.bibleBook} ${post.bibleChapter} - Commentary</title>
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          body {
            font-family: 'Georgia', 'Times New Roman', serif;
            font-size: 11.5pt;
            line-height: 1.6;
            color: #2b2b2b;
            margin: 1.0in 1.0in 1.0in 1.0in;
            word-wrap: break-word;
            overflow-wrap: break-word;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #b87333;
            padding-bottom: 10pt;
            margin-bottom: 24pt;
          }
          .institution {
            font-family: 'Century Gothic', 'Arial', sans-serif;
            font-size: 10pt;
            font-weight: bold;
            letter-spacing: 1px;
            color: #5a5a40;
          }
          .chapter-title {
            font-family: 'Century Gothic', 'Arial', sans-serif;
            font-size: 22pt;
            font-weight: bold;
            color: #1a1a1a;
            margin-top: 6pt;
            margin-bottom: 4pt;
          }
          .meta-info {
            font-family: 'Century Gothic', 'Arial', sans-serif;
            font-size: 9pt;
            color: #666666;
            margin-bottom: 6pt;
          }
          .tag-badge {
            font-family: 'Courier New', monospace;
            background-color: #f5f5f0;
            padding: 2pt 5pt;
            font-size: 8pt;
            color: #5a5a40;
            margin-right: 4pt;
            border: 1px solid #e0e0d8;
          }
          .section-title {
            font-family: 'Century Gothic', 'Arial', sans-serif;
            font-size: 13pt;
            color: #b87333;
            margin-top: 20pt;
            margin-bottom: 8pt;
            font-weight: bold;
            border-left: 3px solid #1a1a1a;
            padding-left: 6pt;
          }
          p {
            margin-top: 0;
            margin-bottom: 10pt;
            text-align: justify;
            text-justify: inter-word;
            word-break: break-word;
            overflow-wrap: break-word;
          }
          blockquote {
            font-style: italic;
            border-left: 3pt solid #b87333;
            padding-left: 12pt;
            margin-left: 12pt;
            margin-top: 12pt;
            margin-bottom: 12pt;
            color: #4a4a4a;
            background-color: #faf9f6;
          }
          ul, ol {
            margin-top: 0;
            margin-bottom: 12pt;
            padding-left: 20pt;
          }
          li {
            margin-bottom: 4pt;
            text-align: justify;
            text-justify: inter-word;
            word-break: break-word;
            overflow-wrap: break-word;
          }
          .kids-section {
            background-color: #faf9f5;
            padding: 10pt;
            border: 1px dashed #b87333;
            margin-top: 10pt;
          }
          .text-tamil {
            font-family: 'Latha', 'Tamil Sangam MN', 'Times New Roman', serif;
            word-break: break-word;
            overflow-wrap: break-word;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="institution">EL-BETHEL APOSTOLIC MINISTRIES SEMINARY</div>
          <div class="chapter-title">${post.bibleBook} ${post.bibleChapter}</div>
          <div class="meta-info">Document Title: ${post.title}</div>
          <div class="meta-info">Published on: ${editDate} | Academic Series</div>
          <div>
            ${post.tags.map(t => `<span class="tag-badge">#${t}</span>`).join(' ')}
          </div>
        </div>

        <div class="lang-section">
          <h3 class="section-title">English Commentary & Exegesis</h3>
          <div class="theology-content">
            ${post.content || '<p class="no-content">No English notes available.</p>'}
          </div>
        </div>

        ${post.outlineKids ? `
        <div class="lang-section kids-section">
          <h3 class="section-title" style="color: #b87333;">English Study Outline (For Kids)</h3>
          <div class="theology-content">
            ${post.outlineKids}
          </div>
        </div>
        ` : ''}

        ${(post.contentTamil || post.outlineKidsTamil) ? `
        <div class="lang-section text-tamil">
          <h3 class="section-title">தமிழ் உரை விளக்கம் (Tamil Exegesis)</h3>
          <div class="theology-content">
            ${post.contentTamil || '<p class="no-content">தமிழ் உரை விளக்கம் இன்னும் சேர்க்கப்படவில்லை.</p>'}
          </div>
        </div>
        ` : ''}

        ${post.outlineKidsTamil ? `
        <div class="lang-section kids-section text-tamil">
          <h3 class="section-title" style="color: #b87333;">குழந்தைகளுக்கான விளக்கம் (Tamil Kids Outline)</h3>
          <div class="theology-content">
            ${post.outlineKidsTamil}
          </div>
        </div>
        ` : ''}

        <div style="margin-top: 40pt; text-align: center; border-top: 1px solid #eeeeee; padding-top: 10pt; font-size: 8.5pt; color: #999999; font-family: sans-serif;">
          © ${new Date().getFullYear()} El-Bethel Apostolic Ministries. For academic training and personal bible study use only.
        </div>
      </body>
      </html>
    `;
  };

  const handleExportBookWord = (bookName: string, asWord: boolean) => {
    const postsToExport = bookName === 'All' 
      ? posts 
      : posts.filter(p => p.bibleBook === bookName);
      
    if (postsToExport.length === 0) {
      alert(`There are currently no active commentary chapters written for the Book of ${bookName} in the library.`);
      return;
    }
    
    const formattedHtml = generateBookHtml(bookName, postsToExport);
    const ext = asWord ? 'doc' : 'html';
    const fileName = `${bookName.replace(/\s+/g, '_')}_Complete_Exegesis_Notebook.${ext}`;
    downloadDocumentFile(formattedHtml, fileName, asWord);
  };

  const handleExportChapterWord = (post: Post, asWord: boolean) => {
    const formattedHtml = generateChapterHtml(post);
    const ext = asWord ? 'doc' : 'html';
    const fileName = `${post.bibleBook.replace(/\s+/g, '_')}_Ch_${post.bibleChapter}_Commentary.${ext}`;
    downloadDocumentFile(formattedHtml, fileName, asWord);
  };

  // Editor Toolbar Injections (WYSIWYG Helpers)
  const injectStyle = (tagOpen: string, tagClose: string) => {
    const isVisual = editorMode === 'visual';
    
    // Dynamically map HTML markup tags to clean visual editor tags if we are in visual mode
    let actualOpen = tagOpen;
    let actualClose = tagClose;
    
    if (isVisual) {
      if (tagOpen.includes('strong')) {
        actualOpen = '**';
        actualClose = '**';
      } else if (tagOpen.includes('em')) {
        actualOpen = '*';
        actualClose = '*';
      } else if (tagOpen.includes('h2')) {
        actualOpen = '[HEADING]\n';
        actualClose = '\n[/HEADING]';
      } else if (tagOpen.includes('h3') || tagOpen.includes('h2')) {
        actualOpen = '[SUBHEADING]\n';
        actualClose = '\n[/SUBHEADING]';
      } else if (tagOpen.includes('blockquote')) {
        actualOpen = '[QUOTE]\n';
        actualClose = '\n[/QUOTE]';
      } else if (tagOpen.includes('ul')) {
        actualOpen = '- ';
        actualClose = '';
      }
    }

    const textareaId = isVisual ? 'visual-editor' : 'markup-editor';
    const textarea = document.getElementById(textareaId) as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end);
    const replacement = actualOpen + selected + actualClose;
    const updatedValue = text.substring(0, start) + replacement + text.substring(end);

    if (isVisual) {
      setVisualContent(updatedValue);
      const htmlVersion = convertVisualToHtml(updatedValue);
      if (activeEditorTarget === 'en_full') setEditContent(htmlVersion);
      else if (activeEditorTarget === 'ta_full') setEditContentTamil(htmlVersion);
      else if (activeEditorTarget === 'en_kids') setEditOutlineKids(htmlVersion);
      else if (activeEditorTarget === 'ta_kids') setEditOutlineKidsTamil(htmlVersion);
    } else {
      if (activeEditorTarget === 'en_full') setEditContent(updatedValue);
      else if (activeEditorTarget === 'ta_full') setEditContentTamil(updatedValue);
      else if (activeEditorTarget === 'en_kids') setEditOutlineKids(updatedValue);
      else if (activeEditorTarget === 'ta_kids') setEditOutlineKidsTamil(updatedValue);
    }
    
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + actualOpen.length, start + actualOpen.length + selected.length);
    }, 50);
  };

  // Bible Books list for filtering and editing
  const booksList = [
    'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges', 'Ruth', 
    '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther', 
    'Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel', 
    'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
    'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', 
    '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation'
  ];

  const getCurrentActiveEditContent = () => {
    if (activeEditorTarget === 'en_full') return editContent;
    if (activeEditorTarget === 'ta_full') return editContentTamil;
    if (activeEditorTarget === 'en_kids') return editOutlineKids;
    if (activeEditorTarget === 'ta_kids') return editOutlineKidsTamil;
    return editContent;
  };

  const handleActiveTargetChange = (target: typeof activeEditorTarget) => {
    setActiveEditorTarget(target);
    // Refresh visual state to match newly selected target
    let newContent = '';
    if (target === 'en_full') newContent = editContent;
    if (target === 'ta_full') newContent = editContentTamil;
    if (target === 'en_kids') newContent = editOutlineKids;
    if (target === 'ta_kids') newContent = editOutlineKidsTamil;
    
    setVisualContent(convertHtmlToVisual(newContent));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-[calc(100vh-10rem)]" id="commentary-hub">
      
      {/* Sidebar Navigation (Left 4 Columns) */}
      <div className={`lg:col-span-4 bg-[#fcfaf7] border border-[#1a1a1a]/10 p-6 flex flex-col ${
        mobileView === 'list' ? 'block' : 'hidden lg:flex'
      }`} id="commentary-sidebar">
        
        {/* Header & Controls */}
        <div className="flex justify-between items-center mb-6 pb-2 border-b border-[#1a1a1a]/10">
          <h2 className="font-serif italic text-lg font-bold text-[#1a1a1a] flex items-center space-x-2">
            <span>Bible Commentary</span>
          </h2>
          {isAdmin && (
            <button
              onClick={handleCreateNew}
              id="add-commentary-trigger"
              className="px-3 py-1.5 border border-[#1a1a1a] text-[#1a1a1a] text-[10px] font-bold uppercase tracking-widest hover:bg-[#1a1a1a] hover:text-white transition duration-150 cursor-pointer"
            >
              <Plus className="h-3 w-3 mr-1" />
              <span>Write Note</span>
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#1a1a1a]/50" />
          <input
            type="text"
            id="search-lexicon"
            placeholder="Search Indexing..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-[#1a1a1a]/10 text-xs placeholder-[#1a1a1a]/40 uppercase tracking-widest focus:outline-none focus:border-[#b87333]"
          />
        </div>

        {/* Book Select Filter (Dropdown) */}
        <div className="mb-6">
          <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#5a5a40] block mb-2">Filter Archive Book</label>
          <select
            value={selectedBook}
            onChange={(e) => setSelectedBook(e.target.value)}
            className="w-full px-3 py-2.5 bg-white border border-[#1a1a1a]/10 text-xs font-bold uppercase tracking-widest text-[#1a1a1a] cursor-pointer focus:outline-none focus:border-[#b87333]"
          >
            <option value="All">All Books</option>
            {booksList.map(book => (
              <option key={book} value={book}>{book}</option>
            ))}
          </select>
        </div>

        {/* Export to Word Column */}
        <div className="mb-6 p-4 border border-[#b87333]/25 bg-[#fbf9f4] flex flex-col items-center text-center shadow-sm" id="book-export-panel">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#b87333] mb-1.5 flex items-center space-x-1">
            <Download className="h-3 w-3" />
            <span>EXEGESIS COMPILATION</span>
          </span>
          <p className="text-[10px] text-[#5a5a40] font-serif mb-3 leading-relaxed">
            Download the complete exegesis notebook for <strong>{selectedBook === 'All' ? 'all loaded books' : selectedBook}</strong>. Both formats provide high-quality full justification alignment with zero data costs.
          </p>
          <div className="flex flex-col w-full gap-2 mt-1">
            <button
              type="button"
              id="btn-export-book-mobile"
              onClick={() => handleExportBookWord(selectedBook, false)}
              className="w-full py-2 bg-[#b87333] hover:bg-[#1a1a1a] text-white text-[10px] font-bold uppercase tracking-widest flex items-center justify-center space-x-1.5 transition cursor-pointer shadow-sm"
              title="Download highly compatible offline document. Recommended for Android, iPhone & Tablets (no app required)."
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Mobile Reader (.html)</span>
            </button>
            <button
              type="button"
              id="btn-export-book-word"
              onClick={() => handleExportBookWord(selectedBook, true)}
              className="w-full py-2 border border-[#1a1a1a] hover:bg-[#1a1a1a] hover:text-white text-[#1a1a1a] text-[10px] font-bold uppercase tracking-widest flex items-center justify-center space-x-1.5 transition cursor-pointer"
              title="Download editable Microsoft Word document. Recommended for Desktop PCs."
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Desktop Word (.doc)</span>
            </button>
          </div>
          <p className="text-[9px] text-[#8c8c73] font-serif mt-2 italic leading-tight">
            * Mobile Reader (.html) opens instantly on phones with zero errors and perfect font rendering.
          </p>
        </div>

        {/* Commentary List */}
        <div className="flex-1 overflow-y-auto space-y-3 max-h-[450px] lg:max-h-[600px] pr-1" id="notes-card-list">
          {loading ? (
            <div className="text-center py-8 text-xs text-slate-500 font-mono">Examining scriptures...</div>
          ) : filteredPosts.length === 0 ? (
            <div className="text-center py-12 text-[#1a1a1a]/60 border border-dashed border-[#1a1a1a]/15 p-4">
              <span className="block text-xs font-serif italic">No annotations found</span>
              <span className="block text-[10px] mt-1">Try adapting keywords or selecting another book.</span>
            </div>
          ) : (
            filteredPosts.map(post => (
              <div
                key={post.id}
                id={`note-card-${post.id}`}
                onClick={() => {
                  setSelectedPost(post);
                  setIsEditing(false);
                  setMobileView('reader');
                }}
                className={`p-4 border text-left cursor-pointer transition-all ${
                  selectedPost?.id === post.id && !isEditing
                    ? 'bg-[#f5f5f0] border-l-4 border-l-[#b87333] border-t-[#1a1a1a]/10 border-b-[#1a1a1a]/10 border-r-[#1a1a1a]/10'
                    : 'bg-white/40 border-[#1a1a1a]/10 hover:bg-white/80 hover:border-slate-300'
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#b87333]">
                    {post.bibleBook} {post.bibleChapter}
                  </span>
                  <span className="text-[9px] text-[#5a5a40] font-mono font-bold uppercase">
                    {new Date(post.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <h4 className="font-serif italic font-medium text-sm text-[#1a1a1a] mt-2 line-clamp-1">{post.title}</h4>
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {post.tags.slice(0, 3).map(tag => (
                    <span key={tag} className="text-[9px] text-[#5a5a40]/90 tracking-widest flex items-center space-x-0.5 font-bold uppercase">
                      <Tag className="h-2.5 w-2.5 text-slate-400" />
                      <span>{tag}</span>
                    </span>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Exegesis Commentary Workspace (Right 8 Columns) */}
      <div className={`lg:col-span-8 flex flex-col ${
        mobileView === 'reader' ? 'block' : 'hidden lg:flex'
      }`} id="commentary-content-area">
        
        {isEditing && isAdmin ? (
          /* ADMIN POST COMPOSER TOOL */
          <form onSubmit={handleSave} className="bg-white border border-[#1a1a1a]/10 p-6 flex flex-col flex-1" id="commentary-writer-form">
            {/* Mobile Navigation Back Button */}
            <div className="lg:hidden mb-4 pb-2 border-b border-[#1a1a1a]/10">
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className="px-3 py-1.5 border border-[#1a1a1a] text-[#1a1a1a] text-[10px] font-bold uppercase tracking-widest hover:bg-[#1a1a1a] hover:text-white transition duration-150 flex items-center space-x-1"
              >
                <span>← Back to Chapters</span>
              </button>
            </div>

            <div className="flex justify-between items-center pb-4 border-b border-[#1a1a1a]/10 mb-6">
              <div>
                <h3 className="font-serif text-lg font-bold italic text-[#1a1a1a]">
                  {editId ? 'Revise Scholarly Commentary' : 'Document New Exegesis'}
                </h3>
                <p className="text-xs text-[#5a5a40] mt-1 font-serif">Compose book-by-book commentaries on covenant theology</p>
              </div>
              <button
                type="button"
                onClick={() => setEditorPreview(!editorPreview)}
                className="px-3 py-1.5 border border-[#1a1a1a]/30 hover:bg-[#1a1a1a] hover:text-white text-[#1a1a1a] text-[10px] uppercase tracking-wider font-bold transition flex items-center space-x-1.5 cursor-pointer"
              >
                {editorPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{editorPreview ? 'Edit Markup' : 'Preview Layout'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-4">
              {/* Title */}
              <div className="md:col-span-6">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] block mb-1">Commentary Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Redemptive Significance of the Ark"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-xs text-slate-800 tracking-wider bg-[#fcfaf7] focus:bg-white focus:outline-none"
                />
              </div>

              {/* Bible Book */}
              <div className="md:col-span-3">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] block mb-1">Bible Book</label>
                <select
                  value={editBook}
                  onChange={(e) => setEditBook(e.target.value)}
                  className="w-full py-2 px-3 border border-[#1a1a1a]/10 text-xs bg-[#fcfaf7] focus:bg-white focus:outline-none"
                >
                  {booksList.map(book => (
                    <option key={book} value={book}>{book}</option>
                  ))}
                </select>
              </div>

              {/* Chapter */}
              <div className="md:col-span-3">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] block mb-1">Chapter</label>
                <input
                  type="number"
                  min={1}
                  max={150}
                  required
                  value={editChapter}
                  onChange={(e) => setEditChapter(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-xs bg-[#fcfaf7]"
                />
              </div>
            </div>

            {/* Tags list */}
            <div className="mb-4">
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] block mb-1">Category Tags (comma-separated)</label>
              <input
                type="text"
                placeholder="Theology, Redemptive-History, Sacrificial System"
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-xs bg-[#fcfaf7] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="mb-4">
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] block mb-2 border-b border-[#1a1a1a]/5 pb-1">Editing Target Field</label>
              <div className="flex bg-[#f5f5f0] p-0.5 border border-[#1a1a1a]/10 max-w-fit">
                {[
                  { id: 'en_full', label: 'English - Full Notes' },
                  { id: 'ta_full', label: 'Tamil - Full Notes' },
                  { id: 'en_kids', label: 'English - Kids Outline' },
                  { id: 'ta_kids', label: 'Tamil - Kids Outline' }
                ].map(target => (
                  <button
                    key={target.id}
                    type="button"
                    onClick={() => handleActiveTargetChange(target.id as any)}
                    className={`px-3 py-1 text-[9px] uppercase tracking-wider font-bold transition-all cursor-pointer ${
                      activeEditorTarget === target.id
                        ? 'bg-[#1a1a1a] text-white'
                        : 'text-[#1a1a1a] hover:bg-black/5'
                    }`}
                  >
                    {target.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between mb-4 border-b border-[#1a1a1a]/5 pb-3">
              <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-[#5a5a40]">Writing Experience / தட்டச்சு முறை:</span>
              <div className="flex bg-[#f5f5f0] p-0.5 border border-[#1a1a1a]/10">
                <button
                  type="button"
                  onClick={() => {
                    const currentVisual = convertHtmlToVisual(getCurrentActiveEditContent());
                    setVisualContent(currentVisual);
                    setEditorMode('visual');
                  }}
                  className={`px-3 py-1 text-[9px] uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    editorMode === 'visual'
                      ? 'bg-[#1a1a1a] text-white'
                      : 'text-[#1a1a1a] hover:bg-black/5'
                  }`}
                  title="Plain text mode without any HTML code - standard spacing styles automatically applied"
                >
                  ✍️ Just Type (No Code)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const currentHtml = convertVisualToHtml(visualContent);
                    if (activeEditorTarget === 'en_full') setEditContent(currentHtml);
                    else if (activeEditorTarget === 'ta_full') setEditContentTamil(currentHtml);
                    else if (activeEditorTarget === 'en_kids') setEditOutlineKids(currentHtml);
                    else if (activeEditorTarget === 'ta_kids') setEditOutlineKidsTamil(currentHtml);
                    setEditorMode('html');
                  }}
                  className={`px-3 py-1 text-[9px] uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    editorMode === 'html'
                      ? 'bg-[#1a1a1a] text-white'
                      : 'text-[#1a1a1a] hover:bg-black/5'
                  }`}
                  title="Advanced mode utilizing HTML elements"
                >
                  💻 HTML Markup Code
                </button>
              </div>
            </div>

            {editorPreview ? (
              /* Live Preview rendering */
              <div className="flex-1 min-h-[300px] p-5 border border-[#1a1a1a]/10 bg-[#fcfaf7] max-h-[450px] overflow-y-auto mb-4 text-left" id="split-markup-preview">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] block mb-3 border-b border-[#1a1a1a]/10 pb-1">Syllabus Article Preview</span>
                <article className="prose max-w-none text-slate-705">
                  <h1 className="font-serif text-2xl font-bold text-[#1a1a1a] border-b border-[#1a1a1a]/5 pb-2 mb-3">{editTitle || "Untitled Commentary"}</h1>
                  <span className="inline-block text-[#b87333] tracking-widest text-[10px] font-mono mb-4 uppercase font-bold">{editBook} {editChapter}</span>
                  <div dangerouslySetInnerHTML={{ __html: getCurrentActiveEditContent() || '<p class="text-stone-400 italic">No notes typed yet...</p>' }} className={`exegesis-rendered-content ${languageMode === 'ta' ? 'editorial-dropcap-tamil' : 'editorial-dropcap-english'} text-[#1a1a1a]`} />
                </article>
              </div>
            ) : editorMode === 'visual' ? (
              /* Simplified Visual Typing Editor (NO CODE) */
              <div className="flex-1 flex flex-col mb-4" id="visual-interactive-panel">
                <div className="flex justify-between items-center p-2 bg-[#f5f5f0] border border-b-0 border-[#1a1a1a]/10">
                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => injectStyle('**', '**')}
                      className="p-1.5 hover:bg-slate-200 text-slate-750 transition font-bold"
                      title="Bold Accent (**text**)"
                    >
                      <Bold className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => injectStyle('*', '*')}
                      className="p-1.5 hover:bg-slate-200 text-slate-750 transition italic"
                      title="Italic Emphasis (*text*)"
                    >
                      <Italic className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => injectStyle('[HEADING]\n', '\n[/HEADING]')}
                      className="p-1.5 hover:bg-slate-200 text-slate-750 transition font-serif"
                      title="Insert Structural Heading ([HEADING])"
                    >
                      <Heading className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => injectStyle('[QUOTE]\n', '\n[/QUOTE]')}
                      className="p-1.5 hover:bg-slate-200 text-slate-750 transition font-serif"
                      title="Insert Citation/Quote Quote ([QUOTE])"
                    >
                      <Quote className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => injectStyle('- ', '')}
                      className="p-1.5 hover:bg-slate-200 text-slate-750 transition"
                      title="Insert Bullet List"
                    >
                      <List className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="text-[8px] font-mono tracking-wider text-[#b87333] uppercase font-bold">✍️ Visual Typing Active</span>
                </div>
                <textarea
                  id="visual-editor"
                  required
                  placeholder="Just type your commentary draft here. Every blank line automatically formats into a beautiful serif paragraph. Use the helper buttons above to format headings, bullet points, or citations..."
                  value={visualContent}
                  onChange={(e) => {
                    setVisualContent(e.target.value);
                    const htmlVersion = convertVisualToHtml(e.target.value);
                    if (activeEditorTarget === 'en_full') setEditContent(htmlVersion);
                    else if (activeEditorTarget === 'ta_full') setEditContentTamil(htmlVersion);
                    else if (activeEditorTarget === 'en_kids') setEditOutlineKids(htmlVersion);
                    else if (activeEditorTarget === 'ta_kids') setEditOutlineKidsTamil(htmlVersion);
                  }}
                  className="w-full flex-1 p-4 border border-[#1a1a1a]/10 text-xs bg-[#fcfaf7] font-serif leading-relaxed text-[#1a1a1a] focus:bg-white focus:outline-none min-h-[250px] max-h-[450px]"
                />
                <div className="mt-1.5 text-left text-[9px] text-[#5a5a40] font-sans flex items-center space-x-1.5 opacity-80 bg-[#f5f5f0]/30 p-1.5 border border-[#1a1a1a]/5">
                  <span>💡</span>
                  <span><strong>Formatting:</strong> Hit <strong>Enter twice</strong> to make a paragraph. Wrap with <code>**bold**</code> for strong highlights or <code>*italic*</code> for emphasis.</span>
                </div>
              </div>
            ) : (
              /* Experienced HTML Markup Editor */
              <div className="flex-1 flex flex-col mb-4" id="markup-interactive-panel">
                <div className="flex justify-between items-center p-2 bg-[#f5f5f0] border border-b-0 border-[#1a1a1a]/10">
                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => injectStyle('<strong>', '</strong>')}
                      className="p-1.5 hover:bg-slate-200 text-slate-750 cursor-pointer"
                      title="Bold (<strong>)"
                    >
                      <Bold className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => injectStyle('<em>', '</em>')}
                      className="p-1.5 hover:bg-slate-200 text-slate-750 cursor-pointer"
                      title="Italic (<em>)"
                    >
                      <Italic className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => injectStyle('<h2>', '</h2>')}
                      className="p-1.5 hover:bg-slate-200 text-slate-750 cursor-pointer"
                      title="Heading 2 (<h2>)"
                    >
                      <Heading className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => injectStyle('<blockquote>\n  "', '"\n</blockquote>')}
                      className="p-1.5 hover:bg-slate-200 text-slate-750 cursor-pointer"
                      title="Quote Block (<blockquote>)"
                    >
                      <Quote className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => injectStyle('<ul>\n  <li>', '</li>\n</ul>')}
                      className="p-1.5 hover:bg-slate-200 text-slate-750 cursor-pointer"
                      title="Unordered List (<ul>)"
                    >
                      <List className="h-4 w-4" />
                    </button>
                  </div>
                  <span className="text-[8px] font-mono tracking-wider text-stone-500 uppercase font-bold">💻 HTML Code Markup Active</span>
                </div>
                <textarea
                  id="markup-editor"
                  required
                  placeholder="Insert HTML and select word sections above to quick-format theological observations..."
                  value={getCurrentActiveEditContent()}
                  onChange={(e) => {
                    if (activeEditorTarget === 'en_full') setEditContent(e.target.value);
                    else if (activeEditorTarget === 'ta_full') setEditContentTamil(e.target.value);
                    else if (activeEditorTarget === 'en_kids') setEditOutlineKids(e.target.value);
                    else if (activeEditorTarget === 'ta_kids') setEditOutlineKidsTamil(e.target.value);
                  }}
                  className="w-full flex-1 p-4 border border-[#1a1a1a]/10 text-xs bg-[#fcfaf7] font-mono focus:bg-white focus:outline-none min-h-[250px] max-h-[450px]"
                />
              </div>
            )}

            <div className="flex justify-end space-x-3 mt-auto pt-4 border-t border-[#1a1a1a]/10">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 border border-[#1a1a1a]/20 hover:bg-[#f5f5f0] text-[#1a1a1a] text-[10px] uppercase tracking-widest font-bold transition"
              >
                Cancel Draft
              </button>
              <button
                type="submit"
                id="publish-commentary-btn"
                className="px-5 py-2 bg-[#1a1a1a] text-white text-[10px] uppercase tracking-widest font-bold hover:bg-[#b87333] transition"
              >
                Publish Observations
              </button>
            </div>
          </form>
        ) : selectedPost ? (
          /* STANDARD TEXT OBSERVER & SCHOLARLY VIEW */
          <div className="bg-transparent border border-[#1a1a1a]/10 p-8 md:p-10 flex-1 flex flex-col relative overflow-hidden" id={`commentary-viewer-${selectedPost.id}`}>
            {/* Mobile Navigation Back Button */}
            <div className="lg:hidden mb-6 pb-4 border-b border-[#1a1a1a]/10">
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className="px-3 py-1.5 border border-[#1a1a1a]/30 text-[#1a1a1a] text-[10px] font-bold uppercase tracking-widest hover:bg-[#1a1a1a] hover:text-white transition duration-150 flex items-center space-x-1"
              >
                <span>← Back to Chapters</span>
              </button>
            </div>
            
            {/* Post Title bar */}
            <div className="flex flex-col md:flex-row justify-between items-start pb-6 border-b border-[#1a1a1a]/10 gap-4" id="lexicon-meta-card">
              <div className="flex-1">
                <div className="flex items-center space-x-2 flex-wrap gap-y-2 mb-3">
                  <span className="text-[#b87333] text-[10px] font-mono tracking-[0.2em] uppercase font-bold">
                    Commentary / {selectedPost.bibleBook} {selectedPost.bibleChapter}
                  </span>
                  
                  {selectedPost.tags.map(tag => (
                    <span key={tag} className="inline-flex items-center space-x-1 text-[9px] text-[#5a5a40] bg-[#f5f5f0] border border-[#1a1a1a]/10 px-2 py-0.5 font-bold uppercase tracking-widest">
                      <Tag className="h-2.5 w-2.5 text-slate-400" />
                      <span>{tag}</span>
                    </span>
                  ))}
                </div>
                
                <h1 className="font-serif text-3xl md:text-4xl font-light italic text-[#1a1a1a] tracking-tight leading-tight">
                  {selectedPost.title}
                </h1>
                
                <div className="w-24 h-px bg-[#1a1a1a] mt-6"></div>
              </div>

              <div className="flex flex-wrap gap-2 md:self-start" id="chapter-download-panel">
                <button
                  onClick={() => handleExportChapterWord(selectedPost, false)}
                  className="px-3 py-2 bg-[#b87333] hover:bg-[#1a1a1a] text-white transition cursor-pointer flex items-center space-x-1.5 shadow-sm"
                  title="Download Mobile Reader Document (.html) - Opens instantly on phones"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Mobile Reader (.html)</span>
                </button>
                <button
                  onClick={() => handleExportChapterWord(selectedPost, true)}
                  className="px-3 py-2 border border-[#b87333]/35 text-[#b87333] hover:bg-[#b87333] hover:text-white transition cursor-pointer flex items-center space-x-1.5 shadow-sm"
                  title="Download MS Word Document (.doc) - Best for Desktop computer styling"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Desktop Word (.doc)</span>
                </button>
                {isAdmin && (
                  <div className="flex space-x-2" id="owner-edit-panel">
                    <button
                      onClick={() => handleEdit(selectedPost)}
                      id="btn-edit-post"
                      className="p-2 border border-[#1a1a1a]/25 text-[#1a1a1a] hover:bg-[#1a1a1a] hover:text-white transition cursor-pointer"
                      title="Revise observations"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(selectedPost.id)}
                      id="btn-delete-post"
                      className="p-2 border border-[#1a1a1a]/25 text-red-700 hover:bg-red-700 hover:text-white transition cursor-pointer"
                      title="Expunge entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Author Meta bar */}
            <div className="flex items-center space-x-4 py-3 text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] border-b border-[#1a1a1a]/10 mb-4 bg-[#f5f5f0]/50 px-3" id="scholarly-info-row">
              <div className="flex items-center space-x-1">
                <User className="h-3.5 w-3.5 text-[#b87333]" />
                <span>Analytical Exegesis Series</span>
              </div>
              <span className="opacity-40">•</span>
              <div className="flex items-center space-x-1">
                <Calendar className="h-3.5 w-3.5" />
                <span>Published: {new Date(selectedPost.updatedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
            </div>

            {/* Bilingual Language Selector */}
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#1a1a1a]/10" id="bilingual-language-view-switcher">
              <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-[#5a5a40]">Language Mode / மொழி:</span>
              <div className="flex bg-[#f5f5f0] p-0.5 border border-[#1a1a1a]/10">
                <button
                  type="button"
                  onClick={() => setLanguageMode('en')}
                  className={`px-3 py-1 text-[9px] uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    languageMode === 'en'
                      ? 'bg-[#1a1a1a] text-white'
                      : 'text-[#1a1a1a] hover:bg-black/5'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLanguageMode('ta')}
                  className={`px-3 py-1 text-[9px] font-bold transition-all cursor-pointer ${
                    languageMode === 'ta'
                      ? 'bg-[#1a1a1a] text-white'
                      : 'text-[#1a1a1a] hover:bg-black/5'
                  }`}
                >
                  தமிழ்
                </button>
                <button
                  type="button"
                  onClick={() => setLanguageMode('dual')}
                  className={`px-2.5 py-1 text-[9px] uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    languageMode === 'dual'
                      ? 'bg-[#1a1a1a] text-white'
                      : 'text-[#1a1a1a] hover:bg-black/5'
                  }`}
                >
                  Dual View
                </button>
              </div>
            </div>

            {/* Academic Audience Selector */}
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-[#1a1a1a]/10" id="audience-channel-view-switcher">
              <span className="text-[10px] font-mono tracking-widest uppercase font-bold text-[#5a5a40]">Commentary Level / பிரிவு:</span>
              <div className="flex bg-[#f5f5f0] p-0.5 border border-[#1a1a1a]/10">
                <button
                  type="button"
                  id="tab-audience-kids"
                  onClick={() => setAudienceMode('kids')}
                  className={`px-3 py-1 text-[9px] uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    audienceMode === 'kids'
                      ? 'bg-[#b87333] text-white'
                      : 'text-[#1a1a1a] hover:bg-black/5'
                  }`}
                  title="Study outlines suitable for kids (K2)"
                >
                  Outline (for Kids)
                </button>
                <button
                  type="button"
                  id="tab-audience-all"
                  onClick={() => setAudienceMode('all')}
                  className={`px-3 py-1 text-[9px] uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    audienceMode === 'all'
                      ? 'bg-[#1a1a1a] text-white'
                      : 'text-[#1a1a1a] hover:bg-black/5'
                  }`}
                  title="Show both outline and exegesis"
                >
                  Full Notes
                </button>
              </div>
            </div>

            {/* Exegesis content body */}
            <article className={`flex-1 text-[#333] leading-relaxed font-serif text-base space-y-4 max-h-[500px] overflow-y-auto pr-3 view-${languageMode} channel-${audienceMode}`} id="scriptural-body-pane">
              {languageMode === 'dual' ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* English Column */}
                  <div>
                    <h3 className="font-bold text-[#b87333] text-[9px] uppercase tracking-[0.2em] mb-4 border-b border-[#1a1a1a]/10 pb-2">English Exegesis</h3>
                    <div 
                      dangerouslySetInnerHTML={{ 
                        __html: audienceMode === 'kids' 
                          ? (selectedPost.outlineKids || '<p class="italic text-stone-400">Kids outline not available in English.</p>')
                          : (selectedPost.content || '<p class="italic text-stone-400">Content not available.</p>')
                      }} 
                      className="exegesis-rendered-content editorial-dropcap-english"
                    />
                  </div>
                  {/* Tamil Column */}
                  <div>
                    <h3 className="font-bold text-[#b87333] text-[9px] uppercase tracking-[0.2em] mb-4 border-b border-[#1a1a1a]/10 pb-2">Tamil Exegesis (தமிழ்)</h3>
                    <div 
                      dangerouslySetInnerHTML={{ 
                        __html: audienceMode === 'kids' 
                          ? (selectedPost.outlineKidsTamil || '<p class="italic text-stone-400 font-sans">குழந்தைகளுக்கான விளக்கம் தமிழில் இன்னும் சேர்க்கப்படவில்லை (Kids outline not available in Tamil).</p>')
                          : (selectedPost.contentTamil || '<p class="italic text-stone-400 font-sans">தமிழ் உரை விளக்கம் இன்னும் சேர்க்கப்படவில்லை (Content not available in Tamil).</p>')
                      }} 
                      className="exegesis-rendered-content editorial-dropcap-tamil"
                    />
                  </div>
                </div>
              ) : (
                <div 
                  dangerouslySetInnerHTML={{ 
                    __html: languageMode === 'ta' 
                      ? (audienceMode === 'kids' 
                          ? (selectedPost.outlineKidsTamil || '<p class="italic text-stone-400 font-sans">குழந்தைகளுக்கான விளக்கம் தமிழில் இன்னும் சேர்க்கப்படவில்லை (Kids outline not available in Tamil).</p>')
                          : (selectedPost.contentTamil || '<p class="italic text-stone-400 font-sans">தமிழ் உரை விளக்கம் இன்னும் சேர்க்கப்படவில்லை (Content not available in Tamil).</p>'))
                      : (audienceMode === 'kids' 
                          ? (selectedPost.outlineKids || '<p class="italic text-stone-400">Kids outline not available in English.</p>')
                          : (selectedPost.content || '<p class="italic text-stone-400">Content not available.</p>'))
                  }} 
                  className={`exegesis-rendered-content ${languageMode === 'ta' ? 'editorial-dropcap-tamil' : 'editorial-dropcap-english'}`}
                />
              )}
            </article>

            {/* Dynamic Academic Footnote Panel */}
            <div className="mt-8 pt-4 border-t border-[#1a1a1a]/10 text-[9px] uppercase tracking-widest text-[#5a5a40] font-sans font-bold flex items-center space-x-2" id="exegesis-footnote">
              <Landmark className="h-4 w-4 text-[#b87333]" />
              <span>El-Bethel Apostolic Ministries </span>
            </div>

          </div>
        ) : (
          <div className="bg-transparent border border-[#1a1a1a]/10 p-16 text-center flex-1 flex flex-col justify-center items-center" id="empty-exegesis">
            <BookOpen className="h-10 w-10 text-[#b87333]/80 mb-3" />
            <h3 className="font-serif italic text-lg text-[#1a1a1a]">Explore the Exegesis Records</h3>
            <p className="text-xs font-serif text-[#5a5a40] max-w-sm mt-1">
              Select any catalog entry in the sidebar to review detailed textual commentary, Greek/Hebrew references, and theological briefs.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
