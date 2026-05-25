/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import CommentarySystem from './components/CommentarySystem';
import MediaLibrary from './components/MediaLibrary';
import ResultLookup from './components/ResultLookup';
import AnnouncementBulletin from './components/AnnouncementBulletin';
import { subscribeToAuth, SimulatedUserState, isSimulated } from './firebase';
import { BookOpen, Film, GraduationCap, Megaphone, ShieldAlert } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<SimulatedUserState | null>(null);
  const [activeTab, setActiveTab] = useState<string>('commentary');
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'commentary':
        return <CommentarySystem currentUser={currentUser} />;
      case 'media':
        return <MediaLibrary currentUser={currentUser} />;
      case 'results':
        return <ResultLookup currentUser={currentUser} />;
      case 'announcements':
        return <AnnouncementBulletin currentUser={currentUser} />;
      default:
        return <CommentarySystem currentUser={currentUser} />;
    }
  };

  if (!authReady) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#fcfaf7] font-sans" id="app-loading-screen">
        <div className="animate-spin h-8 w-8 border-2 border-[#b87333] border-t-transparent mb-4" />
        <p className="text-[10px] text-[#5a5a40] font-mono tracking-widest uppercase">Initializing Veritas Exegesis Channels...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fcfaf7] flex flex-col font-sans text-[#1a1a1a] select-none antialiased" id="app-root-container">
      {/* 1. Header with brand and Authentication status */}
      <Header 
         currentUser={currentUser} 
         setCurrentUser={setCurrentUser} 
         activeTab={activeTab} 
         setActiveTab={setActiveTab} 
      />

      {/* 2. Banner Notification for Simulated Testing */}
      {isSimulated() && (
        <div id="simulation-banner" className="bg-[#fbf5ee] border-b border-[#1a1a1a]/10 py-2 px-4 text-center">
          <p className="text-[10px] sm:text-xs text-[#b87333] font-mono inline-flex items-center space-x-2 flex-wrap justify-center">
            <span className="bg-[#b87333] text-white px-1.5 py-[1px] font-bold uppercase text-[9px] tracking-wider shrink-0">Simulator Active</span>
            <span className="font-serif italic font-medium">Toggle administrative access or mock student logins via the top-right profile badge menu.</span>
          </p>
        </div>
      )}

      {/* 3. Primary Workspace Area */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8" id="app-workspace">
        {renderActiveTab()}
      </main>

      {/* 4. Academy Footer */}
      <footer className="bg-transparent border-t border-[#1a1a1a]/15 py-8 mt-16" id="app-footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center text-xs text-[#5a5a40] gap-6">
          <div className="text-center sm:text-left">
            <p className="font-serif font-bold text-[#1a1a1a] text-sm">Veritas Theological Seminary & Academy</p>
            <p className="mt-1 font-serif text-[#5a5a40] text-[11px] leading-relaxed">Dedicated to historical-grammatical classical study, analytical exegesis, and private student evaluation.</p>
          </div>
          <div className="flex space-x-4 font-mono text-[9px] uppercase tracking-wider font-bold">
            <span>Cloud Ingress: SSL</span>
            <span>Auth: google federated node</span>
          </div>
        </div>
      </footer>

      {/* 5. Mobile Tab Bar (sticky on small devices) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[#1a1a1a]/15 px-4 py-2 flex justify-around items-center z-50" id="mobile-navigation-bar">
        {[
          { id: 'commentary', label: 'Commentary', icon: <BookOpen className="h-4.5 w-4.5" /> },
          { id: 'media', label: 'Library', icon: <Film className="h-4.5 w-4.5" /> },
          { id: 'results', label: 'Grades', icon: <GraduationCap className="h-4.5 w-4.5" /> },
          { id: 'announcements', label: 'Bulletin', icon: <Megaphone className="h-4.5 w-4.5" /> }
        ].map(tab => (
          <button
            key={tab.id}
            id={`m-tab-btn-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center p-1.5 transition-all shrink-0 ${
              activeTab === tab.id
                ? 'text-[#b87333] font-bold'
                : 'text-stone-400'
            }`}
          >
            {tab.icon}
            <span className="text-[9px] mt-0.5 tracking-tighter uppercase font-semibold font-mono">{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
