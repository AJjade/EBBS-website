/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, Plus, Filter, Edit, Trash2, BookOpen, Tag, Calendar, User, Eye, EyeOff, Bold, Italic, Heading, Quote, List, Landmark, ChevronLeft, ChevronRight } from 'lucide-react';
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
  const [flipDirection, setFlipDirection] = useState<1 | -1>(1);
  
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
      if (currentUser?.role !== 'admin') {
        alert("Unauthorized: Administrator access required.");
        return;
      }
      const password = window.prompt("Security Check: Enter Password to delete post:");
      if (password !== "onemoment150905" && password !== "Onemoment150905") {
        alert("Unauthorized: Incorrect password. Deletion cancelled.");
        return;
      }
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

        {/* Commentary List */}
        <div className="flex-1 overflow-y-auto space-y-3.5 max-h-[62vh] lg:max-h-[620px] pr-0.5 sm:pr-1" id="notes-card-list">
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
                className={`p-4 border text-left cursor-pointer folio-card-3d rounded-sm ${
                  selectedPost?.id === post.id && !isEditing
                    ? 'bg-gradient-to-r from-[#ecfdf5] to-[#f8fcf9] border-l-4 border-l-[#059669] border-t-emerald-300/60 border-b-emerald-300/60 border-r-emerald-300/60 shadow-sm'
                    : 'bg-white/80 border-emerald-900/10 hover:bg-white hover:border-emerald-400/60'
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
          /* STANDARD TEXT OBSERVER & SCHOLARLY 3D BOOK VIEW */
          <AnimatePresence mode="wait">
              <motion.div
                key={selectedPost.id}
                className="parchment-page-3d bg-white/88 backdrop-blur-sm border border-emerald-500/25 p-4 sm:p-8 md:p-10 flex-1 flex flex-col relative overflow-hidden shadow-[inset_12px_0_24px_-16px_rgba(6,78,59,0.16)] rounded-sm"
                id={`commentary-viewer-${selectedPost.id}`}
                initial={{ rotateY: flipDirection > 0 ? 24 : -24, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: flipDirection > 0 ? -24 : 24, opacity: 0 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* Silk Bookmark Ribbon & Emerald Corner Ornaments */}
                <div className="bookmark-ribbon" aria-hidden="true" />
                <div className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-[#059669]/60" aria-hidden="true" />
                <div className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-[#059669]/60" aria-hidden="true" />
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

              {isAdmin && (
                <div className="flex space-x-2 md:self-start" id="owner-edit-panel">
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
            <article className={`flex-1 text-[#333] leading-relaxed font-serif text-base sm:text-[17px] space-y-4 max-h-none lg:max-h-[540px] lg:overflow-y-auto pr-0 lg:pr-3 view-${languageMode} channel-${audienceMode}`} id="scriptural-body-pane">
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

            {/* Dynamic Academic Footnote & 3D Page-Turn Controls */}
            <div className="mt-8 pt-4 border-t border-[#1a1a1a]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3" id="exegesis-footnote">
              <div className="text-[9px] uppercase tracking-widest text-[#5a5a40] font-sans font-bold flex items-center space-x-2">
                <Landmark className="h-4 w-4 text-[#b87333]" />
                <span>El-Bethel Apostolic Ministries</span>
              </div>

              {filteredPosts.length > 1 && (() => {
                const currentIdx = filteredPosts.findIndex((p) => p.id === selectedPost.id);
                const prevPost = currentIdx > 0 ? filteredPosts[currentIdx - 1] : null;
                const nextPost = currentIdx >= 0 && currentIdx < filteredPosts.length - 1 ? filteredPosts[currentIdx + 1] : null;
                return (
                  <div className="flex items-center space-x-2 font-mono text-[10px]">
                    <button
                      type="button"
                      disabled={!prevPost}
                      onClick={() => {
                        if (prevPost) {
                          setFlipDirection(-1);
                          setSelectedPost(prevPost);
                        }
                      }}
                      className="inline-flex items-center space-x-1 px-2.5 py-1 border border-[#1a1a1a]/20 bg-[#f5f5f0] hover:bg-[#1a1a1a] hover:text-white disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Prev Page</span>
                    </button>
                    <span className="px-2 text-[#5a5a40] font-bold">
                      {currentIdx >= 0 ? `${currentIdx + 1} / ${filteredPosts.length}` : ''}
                    </span>
                    <button
                      type="button"
                      disabled={!nextPost}
                      onClick={() => {
                        if (nextPost) {
                          setFlipDirection(1);
                          setSelectedPost(nextPost);
                        }
                      }}
                      className="inline-flex items-center space-x-1 px-2.5 py-1 border border-[#1a1a1a]/20 bg-[#f5f5f0] hover:bg-[#1a1a1a] hover:text-white disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
                    >
                      <span>Next Page</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })()}
            </div>

          </motion.div>
          </AnimatePresence>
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
