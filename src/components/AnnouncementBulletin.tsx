/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Megaphone, Shield, Plus, Trash2, Calendar, AlertTriangle, Clock, CheckSquare } from 'lucide-react';
import { Announcement } from '../types';
import { getAnnouncements, saveAnnouncement, removeAnnouncement, SimulatedUserState } from '../firebase';

interface AnnouncementBulletinProps {
  currentUser: SimulatedUserState | null;
}

export default function AnnouncementBulletin({ currentUser }: AnnouncementBulletinProps) {
  const [bulletins, setBulletins] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  // Administrative compiler states
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newType, setNewType] = useState<'info' | 'test_date' | 'holiday' | 'urgent'>('info');
  const [newEventDate, setNewEventDate] = useState('');

  const isAdmin = currentUser?.role === 'admin';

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
      id: 'ann-' + Date.now(),
      title: newTitle,
      content: newContent,
      type: newType,
      eventDate: newEventDate ? new Date(newEventDate).toISOString() : undefined,
      createdAt: new Date().toISOString()
    };

    try {
      await saveAnnouncement(item);
      setNewTitle('');
      setNewContent('');
      setNewEventDate('');
      setIsAdding(false);
      await fetchBulletins();
      alert('Bulletin notice published successfully to the Board.');
    } catch (err) {
      alert('Error publishing bulletin structure.');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Verify: expunge this public notice from the bulletin board?')) {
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
          
          {isAdmin && (
            <button
              onClick={() => setIsAdding(!isAdding)}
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
                        <button
                          onClick={() => handleDelete(bulletin.id)}
                          id={`btn-delete-ann-${bulletin.id}`}
                          className="p-1.5 text-stone-400 hover:text-red-700 transition cursor-pointer"
                          title="Expunge public notice"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="font-serif text-md font-bold text-[#1a1a1a] mt-3">{bulletin.title}</h3>
                  <p className="text-xs text-[#1a1a1a]/85 leading-relaxed mt-2 whitespace-pre-line font-serif pt-2 border-t border-[#1a1a1a]/10">{bulletin.content}</p>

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
              <div className="border-b border-[#1a1a1a]/10 pb-2 flex items-center space-x-1.5 font-serif">
                <Shield className="h-4 w-4 text-[#b87333]" />
                <h3 className="text-sm font-serif font-bold text-[#1a1a1a]">Publish Admin Notice</h3>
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
                <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Details & Syllabus Brief</label>
                <textarea
                  required
                  placeholder="Insert the complete newsletter details, class schedule notices, or syllabus outlines here..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#1a1a1a]/10 text-xs text-[#1a1a1a] focus:outline-none h-32"
                />
              </div>

              <button
                type="submit"
                id="sumbit-notice-btn"
                className="w-full py-2 bg-[#1a1a1a] hover:bg-[#b87333] text-white text-[10px] font-bold uppercase tracking-widest cursor-pointer transition duration-150"
              >
                Publish Notice Broadcast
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
