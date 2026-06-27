/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Megaphone, Shield, Plus, Trash2, Calendar, AlertTriangle, Clock, CheckSquare, Bold, Italic, Heading, Quote, List, Eye, EyeOff, Edit2 } from 'lucide-react';
import { Announcement } from '../types';
import { getAnnouncements, saveAnnouncement, removeAnnouncement, SimulatedUserState } from '../firebase';

interface AnnouncementBulletinProps {
  currentUser: SimulatedUserState | null;
}

export default function AnnouncementBulletin({ currentUser }: AnnouncementBulletinProps) {
  const [bulletins, setBulletins] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  // Administrative compiler states
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [editorPreview, setEditorPreview] = useState(false);
  const [newType, setNewType] = useState<'info' | 'test_date' | 'holiday' | 'urgent'>('info');
  const [newEventDate, setNewEventDate] = useState('');

  const isAdmin = currentUser?.role === 'admin';

  const injectStyleForNotice = (tagOpen: string, tagClose: string) => {
    const textarea = document.getElementById('markup-notice-editor') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end);
    const replacement = tagOpen + selected + tagClose;

    setNewContent(text.substring(0, start) + replacement + text.substring(end));
    
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tagOpen.length, start + tagOpen.length + selected.length);
    }, 50);
  };

  const fetchBulletins = async () => {
    setLoading(true);
    try {
      const list = await getAnnouncements();
      setBulletins(list);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBulletins();
  }, []);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newContent) {
      alert('A notice must contain a title and detailed content body.');
      return;
    }

    const item: Announcement = {
      id: editingNoticeId || ('ann-' + Date.now()),
      title: newTitle,
      content: newContent,
      type: newType,
      eventDate: newEventDate ? new Date(newEventDate).toISOString() : undefined,
      createdAt: editingNoticeId 
        ? bulletins.find(b => b.id === editingNoticeId)?.createdAt || new Date().toISOString()
        : new Date().toISOString()
    };

    try {
      await saveAnnouncement(item);
      setNewTitle('');
      setNewContent('');
      setNewEventDate('');
      setEditingNoticeId(null);
      await fetchBulletins();
      alert(`Bulletin notice ${editingNoticeId ? 'updated' : 'published'} successfully.`);
    } catch (err) {
      alert('Error publishing bulletin structure.');
    }
  };

  const cancelEdit = () => {
    setEditingNoticeId(null);
    setNewTitle('');
    setNewContent('');
    setNewEventDate('');
    setNewType('info');
  };

  const handleEdit = (item: Announcement) => {
    setEditingNoticeId(item.id);
    setNewTitle(item.title);
    setNewType(item.type as any);
    setNewContent(item.content);
    setNewEventDate(item.eventDate ? new Date(new Date(item.eventDate).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
  };

  const handleDelete = async (id: string) => {
    if (confirm('Verify: expunge this public notice from the bulletin board?')) {
      if (currentUser?.role !== 'admin') {
        alert("Unauthorized: Administrator access required.");
        return;
      }
      const password = window.prompt("Security Check: Enter Password to delete announcement:");
      if (password !== "onemoment150905" && password !== "Onemoment150905") {
        alert("Unauthorized: Incorrect password. Deletion cancelled.");
        return;
      }
      try {
        await removeAnnouncement(id);
        await fetchBulletins();
      } catch (err) {
        alert('Permission check failed. Admin credentials required.');
      }
    }
  };

  const getStyleTheme = (type: string) => {
    switch (type) {
      case 'urgent':
        return {
          wrapper: 'border-l-4 border-l-red-700 border-t border-r border-b border-[#1a1a1a]/10 bg-[#fbf5ee] shadow-none rounded-none',
          badge: 'bg-red-100 text-red-900 border-red-200',
          text: 'text-red-950',
          indicator: <AlertTriangle className="h-4 w-4 text-red-700" />
        };
      case 'test_date':
        return {
          wrapper: 'border-l-4 border-l-[#b87333] border-t border-r border-b border-[#1a1a1a]/10 bg-[#fffdfa] shadow-none rounded-none',
          badge: 'bg-[#fff5eb] text-[#b87333] border-[#b87333]/20',
          text: 'text-[#1a1a1a]',
          indicator: <Clock className="h-4 w-4 text-[#b87333]" />
        };
      case 'holiday':
        return {
          wrapper: 'border-l-4 border-l-[#5a5a40] border-t border-r border-b border-[#1a1a1a]/10 bg-[#f8f8f3] shadow-none rounded-none',
          badge: 'bg-[#f0f0e8] text-[#5a5a40] border-[#1a1a1a]/10',
          text: 'text-slate-900',
          indicator: <CheckSquare className="h-4 w-4 text-[#5a5a40]" />
        };
      default:
        return {
          wrapper: 'border-l-4 border-l-[#1a1a1a] border-t border-r border-b border-[#1a1a1a]/10 bg-white shadow-none rounded-none',
          badge: 'bg-[#f5f5f0] text-[#1a1a1a]/80 border-[#1a1a1a]/10',
          text: 'text-[#1a1a1a]',
          indicator: <Megaphone className="h-4 w-4 text-[#1a1a1a]/85" />
        };
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-[calc(100vh-10rem)]" id="announcement-bulletin-hub">
      
      {/* 2. Broadcast Stream Notices (Spans 8 columns) */}
      <div className="lg:col-span-8 flex flex-col space-y-6" id="announcements-stream-area">
        
        {/* Title bar */}
        <div className="bg-transparent border border-[#1a1a1a]/10 p-5 flex justify-between items-center" id="bulletin-header-box">
          <div>
            <h2 className="font-serif italic text-lg font-bold text-[#1a1a1a] flex items-center space-x-2">
              <Megaphone className="h-5 w-5 text-[#b87333]" />
              <span>Seminary Notice Board</span>
            </h2>
            <p className="text-xs font-serif text-[#5a5a40] mt-0.5">Upcoming examination calendars, board announcements, and scholastic dispatches.</p>
          </div>
          
          {isAdmin && !editingNoticeId && (
            <button
              onClick={() => {
                setEditingNoticeId(null);
                setNewTitle('');
                setNewContent('');
                setNewEventDate('');
                setNewType('info');
              }}
              id="notice-editor-trigger"
              className="px-3.5 py-1.5 bg-[#1a1a1a] text-white hover:bg-[#b87333] text-[10px] font-bold uppercase tracking-widest transition duration-150 cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-0.5" />
              <span>Publish Notice</span>
            </button>
          )}
        </div>

        {/* Notices Board Stream */}
        <div className="flex-1 space-y-4 max-h-[600px] overflow-y-auto pr-1" id="bulletins-cards-desk">
          {loading ? (
            <div className="text-center py-12 text-xs text-[#1a1a1a]/50 font-mono">Sweeping notice board archives...</div>
          ) : bulletins.length === 0 ? (
            <div className="bg-transparent border border-[#1a1a1a]/10 border-dashed p-16 text-center">
              <Megaphone className="h-10 w-10 text-[#5a5a40]/30 mx-auto mb-2" />
              <p className="font-serif text-sm font-bold text-[#1a1a1a]/70">Seminary Notice Board is Empty</p>
              <p className="text-[10px] text-[#5a5a40] mt-1 font-serif">No active newsletters or upcoming assessment dates scheduled.</p>
            </div>
          ) : (
            bulletins.map(bulletin => {
              const theme = getStyleTheme(bulletin.type);
              return (
                <div
                  key={bulletin.id}
                  id={`notice-card-${bulletin.id}`}
                  className={`p-5 transition duration-150 ${theme.wrapper}`}
                >
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex items-center space-x-2">
                      <div className="p-1.5 bg-white border border-[#1a1a1a]/10">
                        {theme.indicator}
                      </div>
                      <span className={`px-2 py-0.5 border text-[9px] font-mono font-bold uppercase tracking-wider ${theme.badge}`}>
                        {bulletin.type === 'test_date' ? 'Exam Schedule' : bulletin.type}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="text-[9px] text-[#5a5a40] font-mono font-bold uppercase tracking-wider">
                        Posted: {new Date(bulletin.createdAt).toLocaleDateString()}
                      </span>
                      {isAdmin && (
                        <div className="flex items-center">
                          <button
                            onClick={() => handleEdit(bulletin)}
                            className="p-1.5 text-[#b87333] hover:text-[#1a1a1a] transition cursor-pointer"
                            title="Edit this notice"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(bulletin.id)}
                            id={`btn-delete-ann-${bulletin.id}`}
                            className="p-1.5 text-stone-400 hover:text-red-700 transition cursor-pointer"
                            title="Expunge public notice"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <h3 className="font-serif text-md font-bold text-[#1a1a1a] mt-3">{bulletin.title}</h3>
                  <div 
                    dangerouslySetInnerHTML={{ __html: bulletin.content }} 
                    className="exegesis-rendered-content text-xs text-[#1a1a1a]/85 leading-relaxed mt-2 font-serif pt-2 border-t border-[#1a1a1a]/10" 
                  />

                  {bulletin.eventDate && (
                    <div className="mt-4 pt-3 border-t border-[#1a1a1a]/10 flex items-center space-x-2 text-[10px] font-mono font-bold text-[#b87333] uppercase tracking-wide" id="event-date-flag">
                      <Calendar className="h-4 w-4 text-[#b87333]" />
                      <span>Target Calendar Date: {new Date(bulletin.eventDate).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

      </div>

      {/* 2. Admin Broadcast Compiler (Spans 4 columns - only shown if is Admin) */}
      <div className="lg:col-span-4 flex flex-col space-y-4" id="announcements-admin-compiler">
        {isAdmin ? (
          <div className="bg-[#fcfaf7] border border-[#1a1a1a]/10 p-5 flex flex-col justify-between" id="compiler-desk">
            <form onSubmit={handlePost} className="space-y-4 text-left" id="compiler-form">
              <div className="border-b border-[#1a1a1a]/10 pb-2 flex items-center justify-between font-serif">
                <div className="flex items-center space-x-1.5">
                  <Shield className="h-4 w-4 text-[#b87333]" />
                  <h3 className="text-sm font-serif font-bold text-[#1a1a1a]">
                    {editingNoticeId ? 'Edit Admin Notice' : 'Publish Admin Notice'}
                  </h3>
                </div>
                {editingNoticeId && (
                  <button type="button" onClick={cancelEdit} className="text-[10px] text-red-600 font-bold uppercase hover:underline">
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Notice Header</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Midterm Torah Grading Sequence"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#1a1a1a]/10 text-xs text-[#1a1a1a] focus:outline-none focus:border-[#b87333]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Priority Classification</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="w-full py-1.5 px-2 bg-white border border-[#1a1a1a]/10 text-xs text-[#1a1a1a] focus:outline-none"
                  >
                    <option value="info">General Info</option>
                    <option value="test_date">Test Schedule</option>
                    <option value="holiday">Holiday Notice</option>
                    <option value="urgent">Urgent Board Broadcast</option>
                  </select>
                </div>

                <div>
                  <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Target Date (Optional)</label>
                  <input
                    type="datetime-local"
                    value={newEventDate}
                    onChange={(e) => setNewEventDate(e.target.value)}
                    className="w-full px-2 py-1.5 bg-white border border-[#1a1a1a]/10 text-xs text-[#1a1a1a] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40]">Details & Syllabus Brief</label>
                  <button
                    type="button"
                    onClick={() => setEditorPreview(!editorPreview)}
                    className="text-[8px] px-2 py-0.5 border border-[#1a1a1a]/20 hover:bg-[#1a1a1a] hover:text-white uppercase tracking-wider font-bold transition flex items-center space-x-1 cursor-pointer"
                  >
                    {editorPreview ? <EyeOff className="h-2.5 w-2.5 mr-1" /> : <Eye className="h-2.5 w-2.5 mr-1" />}
                    <span>{editorPreview ? 'Edit Markup' : 'Live Preview'}</span>
                  </button>
                </div>

                {editorPreview ? (
                  <div className="w-full p-4 border border-[#1a1a1a]/10 bg-[#fcfaf7] text-xs max-h-[220px] min-h-[140px] overflow-y-auto text-left" id="notice-editor-preview">
                    <span className="text-[8px] font-bold uppercase tracking-widest text-[#5a5a40] block mb-2 border-b border-[#1a1a1a]/5 pb-1">Notice Live Preview</span>
                    <div 
                      dangerouslySetInnerHTML={{ __html: newContent || '<p class="text-stone-400 italic">No notes typed yet...</p>' }} 
                      className="exegesis-rendered-content text-xs text-[#1a1a1a] leading-relaxed select-text" 
                    />
                  </div>
                ) : (
                  <div className="flex flex-col" id="notice-editor-container">
                    <div className="flex items-center space-x-1 p-1 bg-[#f5f5f0] border border-b-0 border-[#1a1a1a]/10">
                      <button
                        type="button"
                        onClick={() => injectStyleForNotice('<strong>', '</strong>')}
                        className="p-1 hover:bg-stone-200 text-stone-700 cursor-pointer"
                        title="Bold"
                      >
                        <Bold className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => injectStyleForNotice('<em>', '</em>')}
                        className="p-1 hover:bg-stone-200 text-stone-700 cursor-pointer"
                        title="Italic"
                      >
                        <Italic className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => injectStyleForNotice('<h3>', '</h3>')}
                        className="p-1 hover:bg-stone-200 text-stone-700 cursor-pointer"
                        title="Heading 3"
                      >
                        <Heading className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => injectStyleForNotice('<blockquote>\n  "', '"\n</blockquote>')}
                        className="p-1 hover:bg-stone-200 text-stone-700 cursor-pointer"
                        title="Quote Block"
                      >
                        <Quote className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => injectStyleForNotice('<ul>\n  <li>', '</li>\n</ul>')}
                        className="p-1 hover:bg-stone-200 text-stone-700 cursor-pointer"
                        title="Unordered List"
                      >
                        <List className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <textarea
                      id="markup-notice-editor"
                      placeholder="Insert HTML or select text sections above to quick-style... (e.g. <strong>B</strong> or <em>I</em>)"
                      value={newContent}
                      onChange={(e) => setNewContent(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#1a1a1a]/10 text-xs font-mono focus:outline-none h-32 focus:border-[#b87333]"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                id="sumbit-notice-btn"
                className="w-full py-2 bg-[#1a1a1a] hover:bg-[#b87333] text-white text-[10px] font-bold uppercase tracking-widest cursor-pointer transition duration-150"
              >
                {editingNoticeId ? 'Save Changes' : 'Publish Notice Broadcast'}
              </button>
            </form>
          </div>
        ) : (
          /* Student Advisory column card */
          <div className="bg-[#fcfaf7] border border-[#1a1a1a]/10 p-5 text-left" id="studentnotices-guide">
            <h4 className="font-serif italic text-sm font-bold text-[#1a1a1a] mb-1.5 flex items-center space-x-1.5 border-b border-[#1a1a1a]/10 pb-1.5">
              <span>📚 Academic Pathway</span>
            </h4>
            <p className="text-xs font-serif text-[#5a5a40] leading-relaxed">
              Seminary Notice Board dispatches regular class advisories, critical assessment dates, and schedule amendments. Students are urged to monitor this stream.
            </p>

            <div className="mt-4 p-3 bg-white border border-[#1a1a1a]/10 text-[10px] text-[#5a5a40] font-serif italic leading-relaxed" id="academic-motto">
              "Veritas vos liberabit" — The truth shall set you free. Secure your study path by auditing schedule dates routinely.
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
