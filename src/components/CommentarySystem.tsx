/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, Plus, Filter, Edit, Trash2, BookOpen, Tag, Calendar, User, Eye, EyeOff, Bold, Italic, Heading, Quote, List, Landmark } from 'lucide-react';
import { Post } from '../types';
import { getPosts, savePost, removePost, SimulatedUserState } from '../firebase';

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
  
  // Editor States
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBook, setEditBook] = useState('Genesis');
  const [editChapter, setEditChapter] = useState(1);
  const [editContent, setEditContent] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editorPreview, setEditorPreview] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  const fetchPostList = async () => {
    setLoading(true);
    try {
      const dbPosts = await getPosts();
      setPosts(dbPosts);
      if (dbPosts.length > 0 && !selectedPost) {
        setSelectedPost(dbPosts[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPostList();
  }, []);

  const handleCreateNew = () => {
    setEditId(null);
    setEditTitle('');
    setEditBook('Genesis');
    setEditChapter(1);
    setEditContent(`<h2>Context of the Scripture</h2>\n<p>Use this space to outline the historical, literary, and theological setting...</p>\n\n<blockquote>\n  "Write or cite specific scripture verses inside a beautiful quote block like this."\n</blockquote>\n\n<h3>Theological Exegesis</h3>\n<p>Discuss the deep meanings, Greek/Hebrew word searches (e.g., Logoi, Hesed), and covenantal cross-references here. Select text above and tap <strong>B</strong> or <strong>I</strong> to inject styles!</p>`);
    setEditTags('Scripture, Exegesis');
    setIsEditing(true);
    setEditorPreview(false);
  };

  const handleEdit = (post: Post) => {
    setEditId(post.id);
    setEditTitle(post.title);
    setEditBook(post.bibleBook);
    setEditChapter(post.bibleChapter);
    setEditContent(post.content);
    setEditTags(post.tags.join(', '));
    setIsEditing(true);
    setEditorPreview(false);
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
    const textarea = document.getElementById('markup-editor') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end);
    const replacement = tagOpen + selected + tagClose;

    setEditContent(text.substring(0, start) + replacement + text.substring(end));
    
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tagOpen.length, start + tagOpen.length + selected.length);
    }, 50);
  };

  // Bible Books list for filtering and editing
  const booksList = [
    'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 
    'Psalms', 'Proverbs', 'Isaiah', 'Daniel', 
    'Matthew', 'Mark', 'Luke', 'John', 'Acts', 'Romans', 'Hebrews', 'Revelation'
  ];

  const filteredPosts = posts.filter(post => {
    const matchesSearch = 
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.bibleBook.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesBook = selectedBook === 'All' || post.bibleBook === selectedBook;

    return matchesSearch && matchesBook;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-[calc(100vh-10rem)]" id="commentary-hub">
      
      {/* Sidebar Navigation (Left 4 Columns) */}
      <div className="lg:col-span-4 bg-[#fcfaf7] border border-[#1a1a1a]/10 p-6 flex flex-col" id="commentary-sidebar">
        
        {/* Header & Controls */}
        <div className="flex justify-between items-center mb-6 pb-2 border-b border-[#1a1a1a]/10">
          <h2 className="font-serif italic text-lg font-bold text-[#1a1a1a] flex items-center space-x-2">
            <span>Commentary Index</span>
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

        {/* Book Select Filter */}
        <div className="mb-6">
          <label className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#5a5a40] block mb-1.5">Filter Archive Book</label>
          <select
            id="book-filter-dropdown"
            value={selectedBook}
            onChange={(e) => setSelectedBook(e.target.value)}
            className="w-full text-[11px] py-2 px-3 border border-[#1a1a1a]/10 bg-white font-bold uppercase tracking-widest text-[#1a1a1a]/85 focus:outline-none focus:border-[#b87333]"
          >
            <option value="All">All Books (Genesis - Revelation)</option>
            {booksList.map(book => (
              <option key={book} value={book}>{book}</option>
            ))}
          </select>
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
      <div className="lg:col-span-8 flex flex-col" id="commentary-content-area">
        
        {isEditing && isAdmin ? (
          /* ADMIN POST COMPOSER TOOL */
          <form onSubmit={handleSave} className="bg-white border border-[#1a1a1a]/10 p-6 flex flex-col flex-1" id="commentary-writer-form">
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

            {editorPreview ? (
              /* Live Preview rendering */
              <div className="flex-1 min-h-[250px] p-5 border border-[#1a1a1a]/10 bg-[#fcfaf7] max-h-[450px] overflow-y-auto mb-4" id="split-markup-preview">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] block mb-3 border-b border-[#1a1a1a]/10 pb-1">Syllabus Article Preview</span>
                <article className="prose max-w-none text-slate-700">
                  <h1 className="font-serif text-2xl font-bold text-slate-900 border-b border-slate-100 pb-2 mb-3">{editTitle}</h1>
                  <span className="inline-block text-[#b87333] tracking-widest text-[10px] font-mono mb-4 uppercase font-bold">{editBook} {editChapter}</span>
                  <div dangerouslySetInnerHTML={{ __html: editContent }} className="exegesis-rendered-content editorial-dropcap" />
                </article>
              </div>
            ) : (
              /* HTML Content editor with inject toolbars */
              <div className="flex-1 flex flex-col mb-4" id="markup-interactive-panel">
                <div className="flex items-center space-x-1 p-1 bg-[#f5f5f0] border border-b-0 border-[#1a1a1a]/10">
                  <button
                    type="button"
                    onClick={() => injectStyle('<strong>', '</strong>')}
                    className="p-1.5 hover:bg-slate-200 text-slate-750 cursor-pointer"
                    title="Bold"
                  >
                    <Bold className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => injectStyle('<em>', '</em>')}
                    className="p-1.5 hover:bg-slate-200 text-slate-750 cursor-pointer"
                    title="Italic"
                  >
                    <Italic className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => injectStyle('<h2>', '</h2>')}
                    className="p-1.5 hover:bg-slate-200 text-slate-755 cursor-pointer"
                    title="Header 2"
                  >
                    <Heading className="h-4 w-4 text-xs font-bold" />
                  </button>
                  <button
                    type="button"
                    onClick={() => injectStyle('<blockquote>\n  "', '"\n</blockquote>')}
                    className="p-1.5 hover:bg-slate-200 text-slate-750 cursor-pointer"
                    title="Quote Block"
                  >
                    <Quote className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => injectStyle('<ul>\n  <li>', '</li>\n</ul>')}
                    className="p-1.5 hover:bg-slate-200 text-slate-750 cursor-pointer"
                    title="Unordered List"
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
                <textarea
                  id="markup-editor"
                  required
                  placeholder="Insert HTML and select word sections above to quick-format theological observations..."
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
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
            <article className={`flex-1 text-[#333] leading-relaxed font-serif text-base space-y-4 max-h-[500px] overflow-y-auto pr-3 view-${languageMode} channel-${audienceMode}`} id="scriptural-body-pane">
              <div 
                dangerouslySetInnerHTML={{ __html: selectedPost.content }} 
                className="exegesis-rendered-content editorial-dropcap"
              />
            </article>

            {/* Dynamic Academic Footnote Panel */}
            <div className="mt-8 pt-4 border-t border-[#1a1a1a]/10 text-[9px] uppercase tracking-widest text-[#5a5a40] font-sans font-bold flex items-center space-x-2" id="exegesis-footnote">
              <Landmark className="h-4 w-4 text-[#b87333]" />
              <span>Veritas Theological Repository &middot; Academic Exegesis Panel</span>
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
