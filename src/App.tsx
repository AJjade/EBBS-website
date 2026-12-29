/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Header from './components/Header';
import CommentarySystem from './components/CommentarySystem';
import MediaLibrary from './components/MediaLibrary';
import ResultLookup from './components/ResultLookup';
import AnnouncementBulletin from './components/AnnouncementBulletin';
import QuizEngine from './components/QuizEngine';
import { subscribeToAuth, SimulatedUserState, isSimulated, loginWithGoogle, setSimulatedUser, getQuizBannerSettings } from './firebase';
import { QuizBannerSettings } from './types';
import { BookOpen, Film, GraduationCap, Megaphone, ShieldAlert, LogIn, Activity, X, Award } from 'lucide-react';
// @ts-ignore
import ebbcHero2 from './ebbc-hero2.png';

export default function App() {
  const [currentUser, setCurrentUser] = useState<SimulatedUserState | null>(null);
  const [activeTab, setActiveTab] = useState<string>(() => localStorage.getItem('activeTab') || 'commentary');
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  
  const [quizBanner, setQuizBanner] = useState<QuizBannerSettings | null>(null);
  const [showQuizBanner, setShowQuizBanner] = useState(true);
  const [authNodeClicks, setAuthNodeClicks] = useState(0);
  const [showIntroCurtain, setShowIntroCurtain] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowIntroCurtain(false), 900);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    async function loadBanner() {
      const banner = await getQuizBannerSettings();
      setQuizBanner(banner);
    }
    loadBanner();
  }, []);

  const handleGoogleLogin = async () => {
    try {
      const user = await loginWithGoogle();
      if (user) {
        setCurrentUser(user);
        setShowLoginModal(false);
        setLoginError('');
      }
    } catch (err: any) {
      console.error(err);
      setLoginError(err.message || 'Federated sign-in failed. Inside Studio sandbox, please use the Administrator Passphrase.');
    }
  };

  useEffect(() => {
    if (authNodeClicks >= 7) {
      handleGoogleLogin();
      setAuthNodeClicks(0);
    }
  }, [authNodeClicks]);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    // Check if the credentials are correct for the admin account
    if (loginEmail === 'aruljudah17@gmail.com' && (loginPassword === 'Onemoment150905' || loginPassword === 'onemoment150905')) {
      const user: SimulatedUserState = {
        uid: 'simulated-admin-1',
        email: 'aruljudah17@gmail.com',
        name: 'J Arul Judah (Admin)',
        role: 'admin'
      };
      
      // Save simulated session in localstorage
      setSimulatedUser(user);
      setCurrentUser(user);
      
      // Auto-force simulation mode to bypass sandbox/iframe restrictions
      localStorage.setItem('bible_study_force_simulation', 'true');
      
      setShowLoginModal(false);
      setLoginError('');
      setLoginEmail('');
      setLoginPassword('');
      
      // Reload to activate forced-simulation mode settings
      window.location.reload();
    } else {
      setLoginError('Invalid administrator credentials.');
    }
  };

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
      case 'quiz':
        return <QuizEngine currentUser={currentUser} />;
      case 'announcements':
        return <AnnouncementBulletin currentUser={currentUser} />;
      default:
        return <CommentarySystem currentUser={currentUser} />;
    }
  };

  if (!authReady) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#fcfaf7] font-sans" id="app-loading-screen">
        <div className="animate-spin h-8 w-8 border-2 border-[#059669] border-t-transparent mb-4" />
        <p className="text-[10px] text-[#1e4d38] font-mono tracking-widest uppercase">Initializing El-Bethel Apostolic Ministries Exegesis Channels...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col font-sans text-[#1a1a1a] antialiased" id="app-root-container">
      {/* 0. Kinetic Motion-Graphics Intro Curtain */}
      <AnimatePresence>
        {showIntroCurtain && (
          <motion.div
            key="intro-curtain"
            className="fixed inset-0 z-[100] bg-gradient-to-br from-[#071d14] via-[#113826] to-[#1a4d34] flex flex-col items-center justify-center text-white select-none pointer-events-none"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center space-x-4 sm:space-x-6">
              {[
                { letter: 'E', tag: 'el-bethel' },
                { letter: 'B', tag: 'bible' },
                { letter: 'B', tag: 'study' },
                { letter: 'S', tag: 'living word' },
              ].map((item, idx) => (
                <motion.div
                  key={idx}
                  className="relative"
                  initial={{ y: 28, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: idx * 0.08, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span className="font-serif italic font-black text-5xl sm:text-7xl tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white to-emerald-300">
                    {item.letter}
                  </span>
                  <span className="block font-mono text-[8px] uppercase tracking-[0.25em] text-emerald-300/85 text-center mt-1">
                    {item.tag}
                  </span>
                </motion.div>
              ))}
            </div>
            <motion.div
              className="mt-8 w-48 h-[2px] bg-white/15 overflow-hidden rounded-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <motion.div
                className="h-full bg-gradient-to-r from-emerald-400 to-amber-200"
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 0.75, ease: 'easeInOut' }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. Header with brand and Authentication status */}
      <Header 
         currentUser={currentUser} 
         setCurrentUser={setCurrentUser} 
         activeTab={activeTab} 
         setActiveTab={setActiveTab} 
         onLoginClick={() => setShowLoginModal(true)}
      />



      {/* 2. Beautiful Centered 3D Pop-Up Bible Quiz Modal */}
      {quizBanner?.enabled && showQuizBanner && activeTab !== 'quiz' && (
        <div className="fixed inset-0 bg-[#071a12]/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease_out]">
          <motion.div
            initial={{ scale: 0.9, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="bg-gradient-to-b from-white via-[#f5fbf7] to-[#eaf6ee] border border-emerald-400/50 max-w-lg w-full p-6 sm:p-8 chamfer-card shadow-[0_30px_70px_rgba(5,150,105,0.35)] relative flex flex-col items-center text-center"
          >
            {/* Close button with 'X' */}
            <button 
              onClick={() => setShowQuizBanner(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-emerald-950 hover:bg-emerald-100/80 transition-all cursor-pointer z-10"
            >
              <X className="h-5 w-5" />
            </button>

            {/* 3D Floating Pop-Up Open Bible PNG */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="relative mb-5 w-44 h-28 rounded-xl overflow-hidden border border-emerald-400/45 bg-[#071d14] shadow-[0_14px_30px_-8px_rgba(5,150,105,0.45)] flex items-center justify-center"
            >
              <img
                src={ebbcHero2}
                alt="Open Holy Bible"
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071d14]/75 via-transparent to-transparent" />
              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-center gap-1.5 text-[9px] font-mono uppercase tracking-widest text-emerald-200 font-bold">
                <Award className="h-3.5 w-3.5 text-amber-300" />
                <span>Scripture Exam Portal</span>
              </div>
            </motion.div>

            {/* Header Titles */}
            <h2 className="font-serif italic text-2xl sm:text-3xl font-bold text-[#0f291e] tracking-tight leading-snug">
              {quizBanner.titleEn}
            </h2>
            <h3 className="font-serif italic text-xl sm:text-2xl font-bold text-[#047857] mt-1 tracking-wide">
              {quizBanner.titleTa}
            </h3>

            {/* Instruction Description */}
            <p className="text-xs text-stone-500 max-w-sm mx-auto mt-4 leading-relaxed font-sans font-medium">
              Join our online scripture examination portal. Explore interactive quizzes, test your bible study progress, and obtain official transcripts instantly!
            </p>

            {/* Call to action buttons */}
            <div className="mt-8 space-y-3 w-full max-w-sm">
              <button
                onClick={() => {
                  setActiveTab('quiz');
                  setShowQuizBanner(false);
                }}
                className="w-full bg-gradient-to-r from-[#059669] to-[#047857] hover:from-[#10b981] hover:to-[#059669] text-white py-3.5 px-6 font-serif italic text-sm font-bold tracking-wide transition-all duration-200 shadow-lg cursor-pointer flex items-center justify-center gap-2 chamfer-btn"
              >
                <span>Write Online Quiz Now / ஆன்லைன் தேர்வு எழுத</span>
              </button>
              
              <button
                onClick={() => setShowQuizBanner(false)}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 text-[11px] font-bold uppercase tracking-widest transition-all duration-200 cursor-pointer rounded-xs"
              >
                Continue to Homepage / இணையதளத்திற்கு செல்ல
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* 3. Primary Workspace Area — Full-Width 3D Super Book Folio Shell */}
      <main className="flex-1 max-w-[1600px] mx-auto w-full px-1.5 sm:px-3 lg:px-5 py-2.5 sm:py-5 book-stage" id="app-workspace">
        <div className="book-folio rounded-lg sm:rounded-r-xl sm:rounded-l-md p-0.5 sm:p-2.5 flex">
          {/* Embossed Leather & Copper Spine (visible on tablet/desktop) */}
          <aside className="hidden md:flex flex-col justify-between items-center w-10 shrink-0 book-spine rounded-l py-8 select-none" aria-hidden="true">
            <div className="w-full space-y-3">
              <div className="book-spine-rib" />
              <div className="book-spine-rib" />
            </div>
            <div className="rotate-180 [writing-mode:vertical-rl] text-[9px] font-serif tracking-[0.35em] uppercase text-emerald-200/90 font-bold">
              EBBS · LIVING WORD FOLIO
            </div>
            <div className="w-full space-y-3">
              <div className="book-spine-rib" />
              <div className="book-spine-rib" />
            </div>
          </aside>

          {/* Open Parchment Deck with 3D Page-Turn Transitions */}
          <div className="flex-1 min-w-0 parchment-deck rounded-lg sm:rounded-r-lg sm:rounded-l-sm md:rounded-l-none p-3.5 sm:p-6 lg:p-8 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                className="parchment-page-3d"
                initial={{ rotateY: -18, opacity: 0, scale: 0.985, x: -14 }}
                animate={{ rotateY: 0, opacity: 1, scale: 1, x: 0 }}
                exit={{ rotateY: 18, opacity: 0, scale: 0.985, x: 14 }}
                transition={{ type: 'spring', stiffness: 220, damping: 26 }}
              >
                {renderActiveTab()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* 4. Academy Footer */}
      <footer className="bg-[#071a12]/90 backdrop-blur-md border-t border-emerald-400/20 pt-8 pb-24 md:pb-8 mt-8 sm:mt-12" id="app-footer">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center text-xs text-emerald-100/80 gap-6">
          <div className="text-center sm:text-left">
            <p className="font-serif font-bold text-white text-sm">El-Bethel Bible Study</p>
            <p className="mt-0.5 font-serif text-emerald-300 text-[11.5px] leading-relaxed italic">"To grow in the Lord and to spread the truth"</p>
            <p className="mt-1.5 font-serif text-emerald-100/60 text-[10.5px] leading-relaxed">Dedicated to historical-grammatical classical study, analytical exegesis, and private student evaluation.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 group cursor-default">
            <div className="flex space-x-4 font-mono text-[9px] uppercase tracking-wider font-bold text-emerald-200/60 transition-colors duration-300 group-hover:text-emerald-300">
              <span id="footer-ingress-ssl">Cloud Ingress: SSL</span>
              <span 
                id="footer-auth-node"
                onClick={() => setAuthNodeClicks(prev => prev + 1)}
                className="cursor-pointer"
              >
                Auth: {isSimulated() ? "local node (simulator)" : "google federated node"}
              </span>
            </div>
            
            {!currentUser && (
              <button
                onClick={() => setShowLoginModal(true)}
                id="footer-btn-login"
                className="opacity-0 group-hover:opacity-100 transition-all duration-500 pointer-events-none group-hover:pointer-events-auto flex items-center justify-center text-[10px] uppercase font-mono font-bold tracking-widest text-[#059669] hover:text-white cursor-pointer bg-transparent hover:bg-[#059669]/90 border border-[#059669]/30 hover:border-[#059669] px-3 py-1.5 rounded-sm"
                title="Sign in with your administrator account"
              >
                <LogIn className="h-3.5 w-3.5 mr-1.5" />
                <span>Admin Login</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* 5. Mobile Tab Bar (sticky on small devices) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#071a12]/95 backdrop-blur-xl border-t border-emerald-400/25 px-4 py-2 flex justify-around items-center z-50 text-white" id="mobile-navigation-bar">
        {[
          { id: 'commentary', label: 'Commentary', icon: <BookOpen className="h-4.5 w-4.5" /> },
          { id: 'media', label: 'Library', icon: <Film className="h-4.5 w-4.5" /> },
          { id: 'results', label: 'Grades', icon: <GraduationCap className="h-4.5 w-4.5" /> },
          { id: 'quiz', label: 'Quiz', icon: <Activity className="h-4.5 w-4.5" /> },
          { id: 'announcements', label: 'Bulletin', icon: <Megaphone className="h-4.5 w-4.5" /> }
        ].map(tab => (
          <button
            key={tab.id}
            id={`m-tab-btn-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center p-1.5 transition-all shrink-0 ${
              activeTab === tab.id
                ? 'text-[#059669] font-bold'
                : 'text-stone-400'
            }`}
          >
            {tab.icon}
            <span className="text-[9px] mt-0.5 tracking-tighter uppercase font-semibold font-mono">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* 6. Admin Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-[#1a1a1a]/80 flex items-center justify-center z-[100] backdrop-blur-sm">
          <div className="bg-[#fcfaf7] border border-[#1a1a1a]/10 max-w-sm w-full mx-4 shadow-2xl relative">
            <div className="p-6">
              <h3 className="font-serif text-2xl font-bold italic tracking-tighter text-[#1a1a1a] mb-1">Academy Login</h3>
              <p className="text-[10px] font-mono tracking-wider text-[#1e4d38] uppercase font-bold mb-6">Restricted Administrator Access</p>
              
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-widest text-[#1e4d38] block mb-1">Email Identifier</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#1a1a1a]/20 text-xs font-mono focus:border-[#059669] focus:outline-none placeholder-[#1a1a1a]/30"
                    placeholder="Enter email..."
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-widest text-[#1e4d38] block mb-1">Passphrase</label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#1a1a1a]/20 text-xs font-mono focus:border-[#059669] focus:outline-none placeholder-[#1a1a1a]/30"
                    placeholder="Enter password..."
                  />
                </div>
                
                {loginError && <p className="text-[10px] text-red-600 font-bold uppercase tracking-wider">{loginError}</p>}
                
                <div className="pt-4 flex justify-between items-center border-t border-[#1a1a1a]/10 mt-6">
                  <button type="button" onClick={() => setShowLoginModal(false)} className="text-[9px] font-bold uppercase tracking-widest text-[#1a1a1a] hover:opacity-50 transition">Cancel</button>
                  
                  <div className="flex space-x-2 items-center">
                    {/* Google Login for Cloud Mode */}
                    {!isSimulated() && (
                      <button 
                        type="button" 
                        onClick={handleGoogleLogin} 
                        className="bg-[#3367d6] text-white px-3 py-2 text-[9px] font-mono font-bold uppercase tracking-wider hover:bg-[#2a56b3] transition-colors"
                      >
                        Sign in with Google
                      </button>
                    )}
                    <button type="submit" className="bg-[#1a1a1a] text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-[#059669] transition-colors">Authenticate</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
