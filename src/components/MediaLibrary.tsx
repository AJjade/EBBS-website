/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { PlayCircle, Shield, Image, Film, FileText, Plus, Trash2, Youtube, ExternalLink, Calendar, HelpCircle, Edit2, Save, X } from 'lucide-react';
import { Resource } from '../types';
import { getResources, saveResource, removeResource, SimulatedUserState } from '../firebase';

interface MediaLibraryProps {
  currentUser: SimulatedUserState | null;
}

export default function MediaLibrary({ currentUser }: MediaLibraryProps) {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'all' | 'youtube' | 'image' | 'video' | 'document'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [selectedMedia, setSelectedMedia] = useState<Resource | null>(null);

  // Creator interface states
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<'youtube' | 'local_image' | 'local_video' | 'document'>('youtube');
  const [newUrl, setNewUrl] = useState('');
  const [newDescription, setNewDescription] = useState('');
  
  // Edit interface states
  const [editingMediaId, setEditingMediaId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');

  const isAdmin = currentUser?.role === 'admin';

  const fetchResources = async () => {
    setLoading(true);
    try {
      const list = await getResources();
      const newestFirst = [...list].sort((a, b) => (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0));
      setResources(list);
      if (newestFirst.length > 0 && !selectedMedia) {
        setSelectedMedia(newestFirst[0]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
    if (window.innerWidth < 1024) {
      setTimeout(() => {
        const videoEl = document.getElementById('media-viewer-stage');
        if (videoEl) {
          videoEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Secure YouTube URL converter to iframe-friendly embed format
  const getEmbedUrl = (rawUrl: string): string => {
    if (!rawUrl) return '';
    if (rawUrl.includes('/embed/')) return rawUrl;
    
    // Check form factor watch?v=ID or live/ID
    let videoId = '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|live\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = rawUrl.match(regExp);
    if (match && match[2].length === 11) {
      videoId = match[2];
    } else {
      // Direct string format if they just pasted the 11 character token
      if (rawUrl.length === 11) {
        videoId = rawUrl;
      }
    }

    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}`;
    }
    return rawUrl;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newUrl) {
      alert('Please fill out the resource title and media link.');
      return;
    }

    // Adapt link if youtube
    const finalizedUrl = newType === 'youtube' ? getEmbedUrl(newUrl) : newUrl;

    const resource: Resource = {
      id: 'res-' + Date.now(),
      title: newTitle,
      type: newType,
      url: finalizedUrl,
      description: newDescription,
      createdAt: new Date().toISOString()
    };

    try {
      await saveResource(resource);
      setNewTitle('');
      setNewUrl('');
      setNewDescription('');
      setIsAdding(false);
      await fetchResources();
      setSelectedMedia(resource);
    } catch (err) {
      alert('Error registering lecture resource.');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Verify: expunge this educational asset from the seminary archives?')) {
      if (currentUser?.role !== 'admin') {
        alert("Unauthorized: Administrator access required.");
        return;
      }
      const password = window.prompt("Security Check: Enter Password to delete resource:");
      if (password !== "onemoment150905" && password !== "Onemoment150905") {
        alert("Unauthorized: Incorrect password. Deletion cancelled.");
        return;
      }
      try {
        await removeResource(id);
        await fetchResources();
        if (selectedMedia?.id === id) {
          setSelectedMedia(null);
        }
      } catch (err) {
        alert('Permission lookup failed. Admin clearance required.');
      }
    }
  };

  const handleUpdate = async (res: Resource) => {
    const updatedResource = {
      ...res,
      title: editTitle,
      url: res.type === 'youtube' ? getEmbedUrl(editUrl) : editUrl
    };
    try {
      await saveResource(updatedResource);
      setEditingMediaId(null);
      await fetchResources();
      setSelectedMedia(updatedResource);
    } catch (err) {
      alert('Error updating resource.');
    }
  };

  const filteredResources = resources
    .filter(res => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'youtube') return res.type === 'youtube';
      if (activeFilter === 'image') return res.type === 'local_image';
      if (activeFilter === 'video') return res.type === 'local_video';
      if (activeFilter === 'document') return res.type === 'document';
      return true;
    })
    .sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime() || 0;
      const tb = new Date(b.createdAt || 0).getTime() || 0;
      return sortOrder === 'newest' ? tb - ta : ta - tb;
    });

  const getIcon = (type: string) => {
    switch (type) {
      case 'youtube': return <Youtube className="h-5 w-5 text-red-600" />;
      case 'local_image': return <Image className="h-5 w-5 text-indigo-600" />;
      case 'local_video': return <Film className="h-5 w-5 text-amber-600" />;
      default: return <FileText className="h-5 w-5 text-slate-600" />;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-[calc(100vh-10rem)]" id="media-library-dashboard">
      
      {/* Media Playback Desk (Left 8 Columns) */}
      <div className="lg:col-span-8 flex flex-col space-y-6" id="media-stage-area">
        
        {selectedMedia ? (
          <div className="bg-[#fcfaf7] border border-[#1a1a1a]/15 p-4 flex flex-col flex-1" id="media-viewer-stage">
            
            {/* Visual Screen Box */}
            <div className="bg-[#1a1a1a] overflow-hidden aspect-video relative flex items-center justify-center border border-[#1a1a1a]/10 mb-4" id="visual-frame-container">
              {selectedMedia.type === 'youtube' ? (
                <iframe
                  id="media-youtube-player"
                  src={selectedMedia.url}
                  title={selectedMedia.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full absolute inset-0"
                />
              ) : selectedMedia.type === 'local_image' || selectedMedia.type === 'document' ? (
                <img
                  src={selectedMedia.url}
                  alt={selectedMedia.title}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                  onError={(e) => {
                    // Fallback block if image fails to load
                    const target = e.target as HTMLImageElement;
                    target.src = 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=800';
                  }}
                />
              ) : (
                <div className="p-8 text-center flex flex-col items-center justify-center">
                  <PlayCircle className="h-16 w-16 text-[#059669]/80 animate-pulse mb-3" />
                  <p className="text-[#f5f5f0] text-sm font-bold uppercase tracking-wider">Simulated Video Stream Interface</p>
                  <p className="text-stone-400 text-xs mt-1 font-mono">{selectedMedia.url}</p>
                </div>
              )}
            </div>

            {/* Media Metadata info */}
            <div className="flex-1 flex flex-col justify-between" id="media-meta-card">
              <div>
                <div className="flex items-center justify-between mb-3 border-b border-[#1a1a1a]/10 pb-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#059669]">
                    {selectedMedia.type === 'youtube' ? 'Video Class' : selectedMedia.type === 'local_image' ? 'Diagram / Map' : 'Support Document'}
                  </span>
                  
                  <span className="text-[9px] text-[#1e4d38]/90 font-mono font-bold uppercase flex items-center space-x-1">
                    <Calendar className="h-3 w-3" />
                    <span>Resource Catalogued: {new Date(selectedMedia.createdAt).toLocaleDateString()}</span>
                  </span>
                </div>

                <h2 className="font-serif italic text-2xl font-bold text-[#1a1a1a] leading-tight mb-4">
                  {selectedMedia.title}
                </h2>

                <p className="text-sm font-serif text-[#1a1a1a]/85 leading-relaxed bg-[#f5f5f0]/80 border border-[#1a1a1a]/10 p-4">
                  {selectedMedia.description || "No supplemental syllabus notes loaded for this resource items. Please reference standard seminary materials."}
                </p>
              </div>

              {selectedMedia.type !== 'youtube' && (
                <div className="mt-6 pt-4 border-t border-[#1a1a1a]/10 flex justify-end" id="helper-external-link">
                  <a
                    href={selectedMedia.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest border border-[#1a1a1a] px-4 py-2 hover:bg-[#1a1a1a] hover:text-white transition duration-150 cursor-pointer"
                  >
                    <span>View Resource Link</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>

          </div>
        ) : (
          <div className="bg-transparent border border-[#1a1a1a]/10 p-16 text-center flex-1 flex flex-col justify-center items-center" id="media-library-instructions">
            <Film className="h-10 w-10 text-[#059669]/80 mb-3" />
            <h3 className="font-serif italic text-lg text-[#1a1a1a]">No Media Selected</h3>
            <p className="text-xs font-serif text-[#1e4d38] max-w-sm mt-1">
              Select visual resource assets from the archive explorer sidebars to study maps, diagrams, tables, or select video lectures.
            </p>
          </div>
        )}

      </div>

      {/* Archive Explorer (Right 4 Columns) */}
      <div className="lg:col-span-4 flex flex-col bg-[#fcfaf7] border border-[#1a1a1a]/10 p-6 h-full" id="media-archive-explorer">
        
        {/* Toggle Title Row */}
        <div className="flex justify-between items-center mb-6 border-b border-[#1a1a1a]/10 pb-3">
          <h3 className="font-serif text-md italic font-bold text-[#1a1a1a]">
            <span>Media Catalog</span>
          </h3>
          {isAdmin && (
            <button
              onClick={() => setIsAdding(!isAdding)}
              id="media-uploader-trigger"
              className="px-3 py-1.5 border border-[#1a1a1a] text-[#1a1a1a] text-[10px] font-bold uppercase tracking-widest hover:bg-[#1a1a1a] hover:text-white transition duration-150 cursor-pointer"
            >
              <Plus className="h-3 w-3 mr-1" />
              <span>Catalog Asset</span>
            </button>
          )}
        </div>

        {isAdding && isAdmin ? (
          /* ADMIN MEDIA LOADER FORM */
          <form onSubmit={handleCreate} className="bg-[#f5f5f0] border border-[#1a1a1a]/15 p-4 space-y-4 mb-6" id="media-catalog-form">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#1a1a1a] border-b border-[#1a1a1a]/10 pb-1 flex items-center space-x-1.5">
              <Shield className="h-3 w-3 text-[#059669]" />
              <span>New Syllabus Asset</span>
            </h4>

            <div>
              <label className="text-[9px] font-bold uppercase tracking-wider text-[#1e4d38] block mb-1">Asset Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Archeology of Jericho Slides"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#1a1a1a]/10 text-xs focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[9px] font-bold uppercase tracking-wider text-[#1e4d38] block mb-1">Category Class</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as any)}
                  className="w-full py-2 px-3 bg-white border border-[#1a1a1a]/10 text-xs text-slate-800"
                >
                  <option value="youtube">YouTube Embed</option>
                  <option value="local_image">Diagram / Image</option>
                  <option value="local_video">Media Stream URL</option>
                  <option value="document">PDF / Document URL</option>
                </select>
              </div>
              <div>
                <label className="text-[9px] font-bold uppercase tracking-wider text-[#1e4d38] block mb-1">Media URL</label>
                <input
                  type="text"
                  required
                  placeholder="Insert URL..."
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#1a1a1a]/10 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[9px] font-bold uppercase tracking-wider text-[#1e4d38] block mb-1">Description</label>
              <textarea
                placeholder="Theological annotations helping students navigate this visual slide or video segment..."
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#1a1a1a]/10 text-xs focus:outline-none h-16"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-1">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3 py-1.5 border border-[#1a1a1a]/20 text-[#1a1a1a]/70 hover:bg-[#fcfaf7] text-[10px] font-bold uppercase tracking-widest cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                id="submit-media-btn"
                className="px-3.5 py-1.5 bg-[#1a1a1a] text-white hover:bg-[#059669] transition-all text-[10px] font-bold uppercase tracking-widest cursor-pointer"
              >
                Add Asset
              </button>
            </div>
          </form>
        ) : null}

        {/* Media Type Taxonomy Selector & Sort Control */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6 pb-4 border-b border-[#1a1a1a]/10" id="syllabus-media-filters">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Catalog' },
              { id: 'youtube', label: 'Videos' },
              { id: 'image', label: 'Slides' },
              { id: 'document', label: 'Docs' },
            ].map(filter => (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id as any)}
                className={`px-3 py-1 text-[9px] font-bold uppercase tracking-wider transition cursor-pointer ${
                  activeFilter === filter.id
                    ? 'bg-[#059669] text-white'
                    : 'bg-[#f5f5f0] text-[#1a1a1a]/60 hover:bg-emerald-50'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Sort media resources"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
            className="px-2.5 py-1 bg-white border border-emerald-500/30 text-[9px] font-bold uppercase tracking-wider text-[#1e4d38] cursor-pointer focus:outline-none focus:border-[#059669]"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
          </select>
        </div>

        {/* Assets collection list */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[350px] lg:max-h-[550px]" id="syllabus-resource-tiles">
          {loading ? (
            <div className="text-center py-6 text-xs text-[#1a1a1a]/60 font-mono">Exploring media catalog...</div>
          ) : filteredResources.length === 0 ? (
            <div className="text-center py-10 text-[#1a1a1a]/60 border border-dashed border-[#1a1a1a]/15 p-4 italic font-serif text-sm">
              No matching assets on this shelf.
            </div>
          ) : (
            filteredResources.map(res => (
              <div
                key={res.id}
                id={`media-tile-${res.id}`}
                onClick={() => {
                  setSelectedMedia(res);
                  if (res.type === 'youtube' && window.innerWidth < 1024) {
                    const videoEl = document.getElementById('media-viewer-stage');
                    if (videoEl) {
                      videoEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                  }
                }}
                className={`p-3 border flex items-start justify-between cursor-pointer transition ${
                  selectedMedia?.id === res.id
                    ? 'bg-[#f5f5f0] border-l-4 border-l-[#059669] border-t-[#1a1a1a]/10 border-b-[#1a1a1a]/10 border-r-[#1a1a1a]/10'
                    : 'bg-white/40 border-[#1a1a1a]/10 hover:bg-white/80'
                }`}
              >
                <div className="flex items-start space-x-3 text-left">
                  <div className="mt-0.5 bg-[#f5f5f0] p-1.5 border border-[#1a1a1a]/10 flex items-center justify-center">
                    {getIcon(res.type)}
                  </div>
                  <div>
                    {editingMediaId === res.id ? (
                      <div className="flex flex-col gap-2">
                        <input
                           type="text"
                           value={editTitle}
                           onChange={(e) => setEditTitle(e.target.value)}
                           className="w-full px-2 py-1 bg-white border border-[#1a1a1a]/20 text-xs text-[#1a1a1a]"
                        />
                        <input
                           type="text"
                           value={editUrl}
                           onChange={(e) => setEditUrl(e.target.value)}
                           className="w-full px-2 py-1 bg-white border border-[#1a1a1a]/20 text-xs text-[#1a1a1a] font-mono"
                        />
                      </div>
                    ) : (
                      <>
                        <h5 className="font-serif italic font-medium text-xs text-[#1a1a1a] line-clamp-1">{res.title}</h5>
                        <p className="text-[8px] text-[#1e4d38] mt-1 font-bold uppercase tracking-wider">{res.type === 'youtube' ? 'Video Lesson' : res.type.replace('local_', '')}</p>
                      </>
                    )}
                  </div>
                </div>

                {isAdmin && (
                  <div className="flex flex-col gap-1">
                    {editingMediaId === res.id ? (
                      <>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdate(res);
                          }}
                          className="p-1 text-green-600 hover:text-green-800 transition cursor-pointer"
                          title="Save Changes"
                        >
                          <Save className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingMediaId(null);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                          title="Cancel"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingMediaId(res.id);
                            setEditTitle(res.title);
                            setEditUrl(res.url);
                          }}
                          className="p-1 text-slate-400 hover:text-indigo-700 transition cursor-pointer"
                          title="Edit Resource"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(res.id);
                          }}
                          className="p-1 text-slate-400 hover:text-red-700 transition cursor-pointer"
                          title="Delete Resource asset"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

      </div>

    </div>
  );
}
