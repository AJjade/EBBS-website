# Website Export: Holy Bible Seminary / Exam Portal

This markdown document contains the codebase of the website, including project configuration, main application entry points, and individual React components.

## Table of Contents

- [package.json](#packagejson)
- [vite.config.ts](#viteconfigts)
- [src/main.tsx](#srcmaintsx)
- [src/App.tsx](#srcapptsx)
- [src/types.ts](#srctypests)
- [src/index.css](#srcindexcss)
- [src/firebase.ts](#srcfirebasets)
- [src/components/AnnouncementBulletin.tsx](#srccomponentsannouncementbulletintsx)
- [src/components/CommentarySystem.tsx](#srccomponentscommentarysystemtsx)
- [src/components/ForgotRegistration.tsx](#srccomponentsforgotregistrationtsx)
- [src/components/Header.tsx](#srccomponentsheadertsx)
- [src/components/MediaLibrary.tsx](#srccomponentsmedialibrarytsx)
- [src/components/OfflineTestManager.tsx](#srccomponentsofflinetestmanagertsx)
- [src/components/QuizEngine.tsx](#srccomponentsquizenginetsx)
- [src/components/ResultLookup.tsx](#srccomponentsresultlookuptsx)

---

### <a id="packagejson"></a>package.json

```json
{
  "name": "react-example",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --port=3000 --host=0.0.0.0",
    "build": "vite build",
    "preview": "vite preview",
    "clean": "rm -rf dist server.js",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "@tailwindcss/vite": "^4.1.14",
    "@types/canvas-confetti": "^1.9.0",
    "@types/papaparse": "^5.5.2",
    "@vitejs/plugin-react": "^5.0.4",
    "canvas-confetti": "^1.9.4",
    "dotenv": "^17.2.3",
    "express": "^4.21.2",
    "firebase": "^12.13.0",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "papaparse": "^5.5.4",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "vite": "^6.2.3"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^22.14.0",
    "autoprefixer": "^10.4.21",
    "esbuild": "^0.25.0",
    "firebase-admin": "^14.0.0",
    "tailwindcss": "^4.1.14",
    "tsx": "^4.21.0",
    "typescript": "~5.8.2",
    "vite": "^6.2.3"
  }
}

```


---

### <a id="viteconfigts"></a>vite.config.ts

```typescript
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
        'react': path.resolve(process.cwd(), 'node_modules/react'),
        'react-dom': path.resolve(process.cwd(), 'node_modules/react-dom'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

```


---

### <a id="srcmaintsx"></a>src/main.tsx

```typescript
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

try {
  localStorage.removeItem('applet_sim_data');
  localStorage.removeItem('bible_study_local_quiz_results');
} catch (e) {}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

```


---

### <a id="srcapptsx"></a>src/App.tsx

```typescript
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
import QuizEngine from './components/QuizEngine';
import { subscribeToAuth, SimulatedUserState, isSimulated, loginWithGoogle, setSimulatedUser, getQuizBannerSettings } from './firebase';
import { QuizBannerSettings } from './types';
import { BookOpen, Film, GraduationCap, Megaphone, ShieldAlert, LogIn, Activity, X, Award } from 'lucide-react';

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
        <div className="animate-spin h-8 w-8 border-2 border-[#b87333] border-t-transparent mb-4" />
        <p className="text-[10px] text-[#5a5a40] font-mono tracking-widest uppercase">Initializing El-Bethel Apostolic Ministries Exegesis Channels...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fcfaf7] flex flex-col font-sans text-[#1a1a1a] antialiased" id="app-root-container">
      {/* 1. Header with brand and Authentication status */}
      <Header 
         currentUser={currentUser} 
         setCurrentUser={setCurrentUser} 
         activeTab={activeTab} 
         setActiveTab={setActiveTab} 
         onLoginClick={() => setShowLoginModal(true)}
      />



      {/* 2. Beautiful Centered Quiz Popup Modal */}
      {quizBanner?.enabled && showQuizBanner && activeTab !== 'quiz' && (
        <div className="fixed inset-0 bg-stone-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease_out]">
          <div className="bg-white border-2 border-[#b87333] max-w-lg w-full p-6 sm:p-8 rounded-sm shadow-2xl relative flex flex-col items-center text-center animate-[scaleIn_0.3s_ease_out]">
            {/* Close button with 'X' */}
            <button 
              onClick={() => setShowQuizBanner(false)}
              className="absolute top-4 right-4 p-1 rounded-full text-stone-400 hover:text-stone-800 hover:bg-stone-100 transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Icon / Emblem */}
            <div className="bg-[#fcfaf7] border border-[#b87333]/30 text-[#b87333] p-3.5 mb-5 rounded-sm flex items-center justify-center w-14 h-14 shadow-xs">
              <Award className="h-7 w-7 animate-pulse" />
            </div>

            {/* Header Titles */}
            <h2 className="font-serif italic text-2xl sm:text-3xl font-bold text-[#1a1a1a] tracking-tight leading-snug">
              {quizBanner.titleEn}
            </h2>
            <h3 className="font-serif italic text-xl sm:text-2xl font-bold text-[#b87333] mt-1 tracking-wide">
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
                className="w-full bg-[#1a1a1a] hover:bg-[#b87333] text-white py-3.5 px-6 font-serif italic text-sm font-bold tracking-wide transition-all duration-200 shadow-md cursor-pointer flex items-center justify-center gap-2 rounded-xs"
              >
                <span>Write Online Quiz Now / ஆன்லைன் தேர்வு எழுத</span>
              </button>
              
              <button
                onClick={() => setShowQuizBanner(false)}
                className="w-full bg-stone-100 hover:bg-stone-200 text-stone-700 py-3 text-[11px] font-bold uppercase tracking-widest transition-all duration-200 cursor-pointer rounded-xs"
              >
                Continue to Homepage / இணையதளத்திற்கு செல்ல
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Primary Workspace Area */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8" id="app-workspace">
        <div key={activeTab}>
          {renderActiveTab()}
        </div>
      </main>

      {/* 4. Academy Footer */}
      <footer className="bg-transparent border-t border-[#1a1a1a]/15 py-8 mt-16" id="app-footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center text-xs text-[#5a5a40] gap-6">
          <div className="text-center sm:text-left">
            <p className="font-serif font-bold text-[#1a1a1a] text-sm">El-Bethel Bible Study</p>
            <p className="mt-0.5 font-serif text-[#b87333] text-[11.5px] leading-relaxed italic">"To grow in the Lord and to spread the truth"</p>
            <p className="mt-1.5 font-serif text-[#5a5a40] text-[10.5px] leading-relaxed">Dedicated to historical-grammatical classical study, analytical exegesis, and private student evaluation.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 group cursor-default">
            <div className="flex space-x-4 font-mono text-[9px] uppercase tracking-wider font-bold text-[#5a5a40]/60 transition-colors duration-300 group-hover:text-[#b87333]">
              <span id="footer-ingress-ssl">Cloud Ingress: SSL</span>
              <span id="footer-auth-node">Auth: {isSimulated() ? "local node (simulator)" : "google federated node"}</span>
            </div>
            
            {!currentUser && (
              <button
                onClick={() => setShowLoginModal(true)}
                id="footer-btn-login"
                className="opacity-0 group-hover:opacity-100 transition-all duration-500 pointer-events-none group-hover:pointer-events-auto flex items-center justify-center text-[10px] uppercase font-mono font-bold tracking-widest text-[#b87333] hover:text-white cursor-pointer bg-transparent hover:bg-[#b87333]/90 border border-[#b87333]/30 hover:border-[#b87333] px-3 py-1.5 rounded-sm"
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
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[#1a1a1a]/15 px-4 py-2 flex justify-around items-center z-50" id="mobile-navigation-bar">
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
                ? 'text-[#b87333] font-bold'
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
              <p className="text-[10px] font-mono tracking-wider text-[#5a5a40] uppercase font-bold mb-6">Restricted Administrator Access</p>
              
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-widest text-[#5a5a40] block mb-1">Email Identifier</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#1a1a1a]/20 text-xs font-mono focus:border-[#b87333] focus:outline-none placeholder-[#1a1a1a]/30"
                    placeholder="Enter email..."
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-widest text-[#5a5a40] block mb-1">Passphrase</label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#1a1a1a]/20 text-xs font-mono focus:border-[#b87333] focus:outline-none placeholder-[#1a1a1a]/30"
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
                    <button type="submit" className="bg-[#1a1a1a] text-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-[#b87333] transition-colors">Authenticate</button>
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

```


---

### <a id="srctypests"></a>src/types.ts

```typescript
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'student' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  name: string;
  createdAt: any; // Firestore Timestamp or Date ISO string
}

export interface Post {
  id: string;
  title: string;
  bibleBook: string;
  bibleChapter: number;
  content: string; // HTML-rich editor text or Markdown
  contentTamil?: string;
  outlineKids?: string;
  outlineKidsTamil?: string;
  tags: string[];
  authorId: string;
  createdAt: any;
  updatedAt: any;
}

export interface Resource {
  id: string;
  title: string;
  type: 'youtube' | 'local_image' | 'local_video' | 'document';
  url: string; // YouTube URL/ID or media URL
  description: string;
  createdAt: any;
}

export interface QuizResult {
  id: string; // registrationNumber
  registrationNumber: string;
  studentName: string;
  quizTitle: string;
  score: number;
  totalMarks: number;
  remarks: string; // Can be used to store group 'A' or 'B'
  answers: string[];
  answersOverride?: Record<number, string>;
  createdAt: any;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'info' | 'test_date' | 'holiday' | 'urgent';
  eventDate?: any; // Optional event timestamp/date
  createdAt: any;
}

export interface TomorrowExamResult {
  id: string; // e.g. "student_reg"
  registrationNumber: string;
  studentName: string;
  answers: Record<string, string>; // e.g. {"1": "A", "2": "C"}
  score: number; // calculated marks using +5/-2
  percentage: number; // calculated percentage
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  previousScore?: number; // admin-supplied past marks
  answersOverride?: Record<string, string>; // admin-supplied override options
  createdAt: any;
}

export interface QuizDefinition {
  id: string; // The quiz ID, e.g. 'revelation-tamil'
  title: string; // E.g. 'வெளிப்படுத்தின விசேஷம் – 100 கடினமான வினா விடைகள்'
  durationMinutes: number; // E.g. 120
  questions: {
    questionText: string;
    questionText_ml?: string; // Malayalam translation
    options: Record<string, string>; // e.g. { A: 'மோசேக்கு', B: 'யோவானுக்கு', C: ... }
    options_ml?: Record<string, string>; // Malayalam options translation
    correctAnswer: string; // e.g. 'B'
  }[];
  createdAt: any;
  status?: 'active' | 'stopped';
  showSeconds?: boolean;
  showDurationInPortal?: boolean;
  showTimer?: boolean;
  showTimerHrs?: boolean;
  showTimerMins?: boolean;
  showTimerSecs?: boolean;
  hasNoTimeLimit?: boolean;
  studentOverrides?: Record<string, { hasNoTimeLimit: boolean; durationMinutes?: number; canAccessAfterStop?: boolean; language?: 'default' | 'ml' }>;
  isOffline?: boolean;
  resultsReleased?: boolean;
}

export interface QuizBannerSettings {
  enabled: boolean;
  titleEn: string;
  titleTa: string;
  whatsappNumber?: string;
  whatsappEnabled?: boolean;
  whatsappMessage?: string;
}

export interface QuizAttempt {
  id: string; // e.g. "revelation-tamil_student-reg"
  quizId: string;
  registrationNumber: string;
  studentName?: string;
  startTime: number; // Client timestamp or Date.now() when started
  remainingSeconds: number; // We update this every 10 seconds or when moving to next question
  answers: Record<number, string>; // Maps question index to selected answer option ('A', 'B', 'C', 'D')
  isCompleted: boolean;
  score?: number; // Calculated only when completed
  totalMarks?: number;
  lastUpdatedAt: any; // Firestore server timestamp or local Date.now()
}

export interface HelplineRequest {
  id: string; // unique ID
  enteredName: string;
  enteredPhone: string;
  enteredEmail?: string;
  group: 'A' | 'B';
  matchedId?: number | null;
  matchedName?: string | null;
  otpCode?: string;
  isVerified: boolean;
  createdAt: any;
}

export interface OfflineTestSet {
  id: string;
  title: string;
  questions: {
    qNum?: number;
    text: string;
    options?: {
      A: string;
      B: string;
      C: string;
      D: string;
    };
    correctAnswer: string;
  }[];
  createdAt: any;
}

export interface OfflineStudentResult {
  id: string; // e.g., "testSetId_regNumber"
  testSetId: string;
  registrationNumber: string;
  name: string;
  internals: Record<string, number>;
  answers: Record<string, string>; // "1": "A", "2": "B", ...
  offlineScore: number;
  totalScore: number;
  createdAt?: any;
}

export interface ConsolidatedGrade {
  id: string; // e.g. reg number or auto-generated
  name: string;
  registrationNumber: string;
  quiz1Mark?: number; // legacy
  quiz2Mark?: number; // legacy
  offlineExamMark?: number; // legacy
  group?: 'A' | 'B' | string;
  createdAt?: any;
  // New dynamic properties for CSV upload
  offlineQuizId?: string;
  internals?: Record<string, number>; // e.g. { "Internal 1": 50, "Internal 2": 49 }
  offlineAnswers?: Record<string, string>; // e.g. { "Q1": "A", "Q2": "B" }
  offlineScore?: number;
  totalScore?: number;
}




```


---

### <a id="srcindexcss"></a>src/index.css

```css
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,300..900;1,300..900&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&display=swap');
@import "tailwindcss";

@theme {
  --font-sans: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --font-serif: "Playfair Display", ui-serif, Georgia, serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
}

body {
  background-color: #fcfaf7;
  color: #1a1a1a;
  font-family: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
}

/* Custom drop-cap decoration */
.editorial-dropcap-english::first-letter {
  font-family: "Playfair Display", ui-serif, Georgia, serif;
  font-size: 2.25rem;
  float: left;
  margin-top: 0.12rem;
  margin-right: 0.5rem;
  line-height: 0.85;
  font-weight: 700;
  color: #b87333;
}

.editorial-dropcap-tamil::first-letter {
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 1.85rem;
  float: left;
  margin-top: 0.15rem;
  margin-right: 0.55rem;
  line-height: 0.9;
  font-weight: 700;
  color: #b87333;
}

/* Editorial exegesis content rules */
.exegesis-rendered-content h2 {
  font-family: "Playfair Display", ui-serif, Georgia, serif;
  font-size: 1.5rem;
  font-weight: 700;
  color: #1a1a1a;
  margin-top: 1.75rem;
  margin-bottom: 0.75rem;
}

.exegesis-rendered-content h3 {
  font-family: "Playfair Display", ui-serif, Georgia, serif;
  font-size: 1.25rem;
  font-weight: 700;
  color: #1a1a1a;
  margin-top: 1.5rem;
  margin-bottom: 0.5rem;
}

.exegesis-rendered-content p {
  font-family: "Playfair Display", ui-serif, Georgia, serif;
  font-size: 1.05rem;
  line-height: 1.8;
  color: #333;
  margin-bottom: 1.25rem;
}

.exegesis-rendered-content blockquote {
  border-left: 4px solid #b87333;
  padding-left: 1.5rem;
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
  font-family: "Playfair Display", ui-serif, Georgia, serif;
  font-style: italic;
  font-size: 1.2rem;
  color: #5a5a40;
  margin-top: 2rem;
  margin-bottom: 2rem;
  background-color: #f5f5f0;
}

.exegesis-rendered-content ul {
  list-style-type: square;
  padding-left: 1.5rem;
  margin-bottom: 1.25rem;
}

.exegesis-rendered-content li {
  margin-bottom: 0.5rem;
  font-family: "Playfair Display", ui-serif, Georgia, serif;
  font-size: 1.05rem;
}

/* Bilingual view controller support */
.view-en .lang-ta {
  display: none !important;
}
.view-ta .lang-en {
  display: none !important;
}
.view-dual .lang-ta {
  border-top: 2px dashed rgba(184, 115, 51, 0.2);
  margin-top: 2.5rem;
  padding-top: 2.5rem;
}

/* Audience view controller support (Kids K2 Outline vs Full Notes) */
.channel-kids .lang-en > div:nth-child(n+3),
.channel-kids .lang-ta > div:nth-child(n+3) {
  display: none !important;
}

.channel-all .lang-en > div:nth-child(2),
.channel-all .lang-ta > div:nth-child(2) {
  display: none !important;
}

/* Responsive header hero mask for smooth edges with centered bible focus */
.header-hero-mask {
  mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 1) 32%, rgba(0, 0, 0, 0) 78%);
  -webkit-mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 1) 32%, rgba(0, 0, 0, 0) 78%);
}

@media (min-width: 768px) {
  .header-hero-mask {
    mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 1) 42%, rgba(0, 0, 0, 0) 82%);
    -webkit-mask-image: radial-gradient(circle at center, rgba(0, 0, 0, 1) 42%, rgba(0, 0, 0, 0) 82%);
  }
}



```


---

### <a id="srcfirebasets"></a>src/firebase.ts

```typescript
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { 
  initializeFirestore,
  getFirestore, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  query, 
  orderBy, 
  limit, 
  getDocFromServer,
  getDocsFromServer,
  Timestamp,
  where,
  serverTimestamp
} from 'firebase/firestore';
import { Post, Resource, QuizResult, Announcement, UserProfile, TomorrowExamResult, QuizDefinition, QuizAttempt, QuizBannerSettings, HelplineRequest, ConsolidatedGrade, OfflineTestSet, OfflineStudentResult } from './types';
import { TORAH_SEED_POSTS } from './data/torahNotes';
import { STUDENTS_A, STUDENTS_B, AK_A, AK_B } from './data/quizData';
import { REVELATION_QUIZ } from './data/revelationQuiz';

// Operation Types defined by specs
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let firebaseApp: any = null;
let db: any = null;
let auth: any = null;
let useSimulation = true;
let connectionValidated = false;
let connectionPromise: Promise<boolean> | null = null;

function isConnectionError(error: any): boolean {
  if (!error) return false;
  const msg = error.message ? String(error.message) : String(error);
  const lowerMsg = msg.toLowerCase();
  return (
    lowerMsg.includes('offline') ||
    lowerMsg.includes('unavailable') ||
    lowerMsg.includes('could not reach') ||
    lowerMsg.includes('network') ||
    lowerMsg.includes('failed to connect') ||
    lowerMsg.includes('connection failed') ||
    lowerMsg.includes('fail times') ||
    lowerMsg.includes('connection-failed')
  );
}

export async function ensureConnection(): Promise<boolean> {
  if (useSimulation) return false;
  if (connectionValidated) return true;
  if (!connectionPromise) {
    connectionPromise = (async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
        connectionValidated = true;
        console.log("Firestore connection validated successfully.");
        return true;
      } catch (err) {
        console.warn("Firestore connection check not answered or is currently offline. Operating dynamically in fully-featured local simulator.");
        useSimulation = true;
        return false;
      }
    })();
  }
  return connectionPromise;
}

// Attemp to load firebase-applet-config.json safely
const configFiles = (import.meta as any).glob('../firebase-applet-config.json', { eager: true });
const hasConfig = Object.keys(configFiles).length > 0;

let firebaseConfig: any = null;

if (hasConfig) {
  try {
    const configModule: any = Object.values(configFiles)[0];
    firebaseConfig = configModule.default || configModule;
  } catch (err) {
    console.warn("Failed to read firebase-applet-config.json:", err);
  }
}

// Detect environment variables (for Vercel or manual configuration)
const env = (import.meta as any).env || {};
const envApiKey = env.VITE_FIREBASE_API_KEY;
const envProjectId = env.VITE_FIREBASE_PROJECT_ID;
const envAppId = env.VITE_FIREBASE_APP_ID;

// Environmental variables override the hardcoded applet configuration file if provided
// ONLY merge if firebase-applet-config is empty or missing a projectId
if (envApiKey && envProjectId && envAppId && (!firebaseConfig || !firebaseConfig.projectId)) {
  firebaseConfig = {
    ...firebaseConfig,
    apiKey: envApiKey,
    projectId: envProjectId,
    appId: envAppId,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || `${envProjectId}.firebaseapp.com`,
    firestoreDatabaseId: env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || undefined,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || `${envProjectId}.firebasestorage.app`,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || undefined,
  };
  console.log("Firebase config loaded from environment variables successfully.");
} else if (firebaseConfig?.projectId) {
  console.log("Firebase config loaded from firebase-applet-config.json successfully.");
}

if (firebaseConfig && firebaseConfig.apiKey) {
  try {
    const finalDbId = firebaseConfig.firestoreDatabaseId || undefined;
    console.log("Initializing Firestore for project:", firebaseConfig.projectId, "with Database ID:", finalDbId || '(default)');
    firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = initializeFirestore(firebaseApp, {}, finalDbId);
    auth = getAuth(firebaseApp);
    
    // Allow forcing simulation mode to bypass sandbox/iframe Google Auth blocks
    if (localStorage.getItem('bible_study_force_simulation') === 'true') {
      useSimulation = true;
      console.log("Operating in Forced Simulation Mode by administrator preference.");
    } else {
      useSimulation = false;
      console.log("Firebase initialized successfully in Cloud Mode with DB ID:", firebaseConfig.firestoreDatabaseId || "(default)");
    }
  } catch (err) {
    console.warn("Failed to initialize Firebase SDK, falling back to Local Simulator Mode.", err);
    useSimulation = true;
  }
} else {
  console.log("No firebase-applet-config.json or matching environment variables found. Operating in Local Simulator Mode.");
}

// Global state for Simulated Auth
export interface SimulatedUserState {
  uid: string;
  email: string;
  name: string;
  role: 'student' | 'admin';
}

const SIMULATED_USER_KEY = 'bible_study_simulated_user';
const STORAGE_PREFIX = 'bible_study_local_';

// Initial dummy database for simulator (beautiful seed data)
const SEED_POSTS: Post[] = TORAH_SEED_POSTS;

const SEED_RESOURCES: Resource[] = [
  {
    id: 'res-5',
    title: 'Teaching Video: Part 2',
    description: 'Bible Study Teaching Video Part 2',
    url: 'https://www.youtube.com/embed/nnjjIt4XVcw',
    createdAt: '2026-05-26T11:40:56.564Z',
    type: 'youtube'
  },
  {
    id: 'res-4',
    type: 'youtube',
    url: 'https://www.youtube.com/embed/k8o4iHI0oLg',
    createdAt: '2026-05-26T11:40:56.564Z',
    title: 'Teaching Video: Part 1',
    description: 'Bible Study Teaching Video Part 1'
  }
];

// Construct complete organic student records database for Firebase seeding (Groups A & B)
const SEED_RESULTS: QuizResult[] = [];

function calcScoreSpecial(answers: string[], key: string[]) {
  return answers.reduce((acc: number, ans: string, i: number) => acc + (ans === key[i] ? 1 : 0), 0);
}

Object.values(STUDENTS_A).forEach((s: any) => {
  const scoreVal = calcScoreSpecial(s.answers, AK_A);
  SEED_RESULTS.push({
    id: `A_${s.id}`,
    registrationNumber: String(s.id),
    studentName: s.name,
    quizTitle: 'May 2026 Quiz',
    score: scoreVal,
    totalMarks: 100,
    remarks: 'A',
    answers: s.answers,
    answersOverride: {},
    createdAt: '2026-05-26T12:00:00.000Z'
  });
});

Object.values(STUDENTS_B).forEach((s: any) => {
  const scoreVal = calcScoreSpecial(s.answers, AK_B);
  SEED_RESULTS.push({
    id: `B_${s.id}`,
    registrationNumber: String(s.id),
    studentName: s.name,
    quizTitle: 'May 2026 Quiz',
    score: scoreVal,
    totalMarks: 100,
    remarks: 'B',
    answers: s.answers,
    answersOverride: {},
    createdAt: '2026-05-26T12:00:00.000Z'
  });
});

const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    title: 'Torah Exam for Adults',
    eventDate: '2026-06-13T08:30:00.000Z',
    createdAt: '2026-05-26T17:14:44.661Z',
    type: 'test_date',
    content: 'All students enrolled in the Biblical Foundations pathway must complete the Pentateuch comprehensive quiz. Ensure your registration serial is valid before starting.',
    id: 'ann-1779815684661'
  },
  {
    title: 'Torah Exam for Kids',
    eventDate: '2026-06-12T11:00:00.000Z',
    type: 'test_date',
    createdAt: '2026-05-23T12:00:00.000Z',
    content: 'All students enrolled in the Biblical Foundations pathway must complete the Pentateuch comprehensive quiz. Ensure your registration serial is valid before starting.',
    id: 'ann-2'
  }
];

// Helper to interact with Local Storage
function getSimData<T>(key: string, seed: T[]): T[] {
  const local = localStorage.getItem(STORAGE_PREFIX + key);
  if (!local) {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(seed));
    return seed;
  }
  const parsed = JSON.parse(local);
  if (Array.isArray(parsed) && seed.length > 0 && (seed[0] as any).id !== undefined) {
    let changed = false;
    const seedMap = new Map(seed.map((item: any) => [item.id, item]));
    
    // Update existing items in localStorage with their latest seed counterparts
    const updated = parsed.map((item: any) => {
      const seedItem = seedMap.get(item.id);
      if (seedItem) {
        const merged = { ...item, ...seedItem };
        if (JSON.stringify(merged) !== JSON.stringify(item)) {
          changed = true;
        }
        return merged;
      }
      return item;
    });

    // Add brand new seed items that aren't in localStorage yet
    const existingIds = new Set(parsed.map((item: any) => item.id));
    seed.forEach((seedItem: any) => {
      if (!existingIds.has(seedItem.id)) {
        updated.push(seedItem);
        changed = true;
      }
    });

    if (changed) {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(updated));
    }
    return updated as T[];
  }
  return parsed as T[];
}

function saveSimData<T>(key: string, data: T[]): void {
  localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(data));
}

// Handler for Firestore Permission / Runtime Errors
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentAuthUser = auth ? auth.currentUser : null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentAuthUser?.uid,
      email: currentAuthUser?.email,
      emailVerified: currentAuthUser?.emailVerified,
      isAnonymous: currentAuthUser?.isAnonymous,
      tenantId: currentAuthUser?.tenantId,
      providerInfo: currentAuthUser?.providerData?.map((p: any) => ({
        providerId: p.providerId,
        email: p.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error Exception raised: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test Firebase connection as required by rules
export async function testConnection() {
  return ensureConnection();
}

// Run basic check
testConnection();

export const isSimulated = () => useSimulation;

// --- AUTH SERVICES ---
type AuthListener = (user: SimulatedUserState | null) => void;
const authListeners: Set<AuthListener> = new Set();

let simulatedUser: SimulatedUserState | null = null;
const storedUser = localStorage.getItem(SIMULATED_USER_KEY);
if (storedUser) {
  try {
    simulatedUser = JSON.parse(storedUser);
  } catch (e) {
    localStorage.removeItem(SIMULATED_USER_KEY);
  }
}

export function subscribeToAuth(callback: AuthListener) {
  authListeners.add(callback);
  
  // If there's an active simulated user stored in LocalStorage, prioritize that (bypasses Google Auth iframe restrictions)
  if (simulatedUser) {
    callback(simulatedUser);
  }

  let unsubscribeReal = () => {};
  if (!useSimulation && auth) {
    unsubscribeReal = onAuthStateChanged(auth, async (user: User | null) => {
      // Only set user if there is no active local simulated user
      if (!simulatedUser) {
        if (user) {
          const isAdminUser = user.email === 'aruljudah17@gmail.com';
          callback({
            uid: user.uid,
            email: user.email || '',
            name: user.displayName || 'Authorized Scholar',
            role: isAdminUser ? 'admin' : 'student'
          });
        } else {
          callback(null);
        }
      }
    });
  } else if (!simulatedUser) {
    callback(null);
  }

  return () => {
    authListeners.delete(callback);
    unsubscribeReal();
  };
}

export async function loginWithGoogle(): Promise<SimulatedUserState | null> {
  if (!useSimulation && auth) {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    if (result.user) {
      const isAdminUser = result.user.email === 'aruljudah17@gmail.com';
      return {
        uid: result.user.uid,
        email: result.user.email || '',
        name: result.user.displayName || 'Authorized Scholar',
        role: isAdminUser ? 'admin' : 'student'
      };
    }
    return null;
  } else {
    // Local simulation login. We default to the requested admin user aruljudah17@gmail.com
    // or let the student create a profile. Let's design a quick simulation login helper.
    const user: SimulatedUserState = {
      uid: 'simulated-admin-1',
      email: 'aruljudah17@gmail.com',
      name: 'J Arul Judah (Admin)',
      role: 'admin'
    };
    simulatedUser = user;
    localStorage.setItem(SIMULATED_USER_KEY, JSON.stringify(simulatedUser));
    authListeners.forEach(listener => listener(simulatedUser));
    return user;
  }
}

export async function logoutUser() {
  simulatedUser = null;
  localStorage.removeItem(SIMULATED_USER_KEY);
  // Also clear the force-simulation flag on logout so they can choose again
  localStorage.removeItem('bible_study_force_simulation');
  authListeners.forEach(listener => listener(null));
  
  if (!useSimulation && auth) {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("Firebase signOut error:", e);
    }
  }
}

// Helper to switch user roles in Simulation Mode for rich testing
export function setSimulatedUser(user: SimulatedUserState | null) {
  simulatedUser = user;
  if (user) {
    localStorage.setItem(SIMULATED_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(SIMULATED_USER_KEY);
  }
  authListeners.forEach(listener => listener(simulatedUser));
}

// --- DATABASE DATA WRAPPERS ---

// 1. POSTS (Commentary notes)
export async function getPosts(): Promise<Post[]> {
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'posts';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: Post[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
          updatedAt: d.updatedAt?.toDate?.() ? d.updatedAt.toDate().toISOString() : d.updatedAt,
        } as Post);
      });
      if (list.length === 0) {
        console.log("Seeding empty posts in Firestore...");
        const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
        for (const post of SEED_POSTS) {
          if (isAdminUser) {
            try {
              await savePost(post);
            } catch (err) {
              console.warn("Could not seed individual post (expected for non-admins):", err);
            }
          }
        }
        return SEED_POSTS;
      }
      return list;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getPosts();
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    // Safe automatic local storage migration for simulated posts
    const raw = localStorage.getItem(STORAGE_PREFIX + 'posts');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.some((p: any) => p.id === 'post-1' || p.id === 'post-2' || (p.id === 'genesis-exegesis' && p.content.length < 5000)) || !parsed.some((p: any) => p.bibleBook === 'Isaiah')) {
          localStorage.removeItem(STORAGE_PREFIX + 'posts');
        }
      } catch (e) {
        localStorage.removeItem(STORAGE_PREFIX + 'posts');
      }
    }
    return getSimData<Post>('posts', SEED_POSTS);
  }
}

export async function savePost(post: Post): Promise<void> {
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `posts/${post.id}`;
    try {
      const rightNow = new Date();
      const createdAtDate = post.createdAt ? new Date(post.createdAt) : rightNow;
      const payload = {
        ...post,
        createdAt: Timestamp.fromDate(createdAtDate),
        updatedAt: Timestamp.fromDate(rightNow)
      };
      await setDoc(doc(db, 'posts', post.id), payload);
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return savePost(post);
      }
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<Post>('posts', SEED_POSTS);
    const existingIndex = list.findIndex(p => p.id === post.id);
    const rightNow = new Date().toISOString();
    if (existingIndex >= 0) {
      list[existingIndex] = {
        ...post,
        updatedAt: rightNow
      };
    } else {
      list.push({
        ...post,
        createdAt: rightNow,
        updatedAt: rightNow
      });
    }
    saveSimData<Post>('posts', list);
  }
}

export async function removePost(id: string): Promise<void> {
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `posts/${id}`;
    try {
      await deleteDoc(doc(db, 'posts', id));
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return removePost(id);
      }
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<Post>('posts', SEED_POSTS);
    const filtered = list.filter(p => p.id !== id);
    saveSimData<Post>('posts', filtered);
  }
}

// 2. RESOURCES (Media library lessons)
export async function getResources(): Promise<Resource[]> {
  if (!useSimulation && db) {
    const path = 'resources';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: Resource[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
        } as Resource);
      });
      if (list.length === 0) {
        console.log("Seeding empty resources in Firestore...");
        const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
        for (const res of SEED_RESOURCES) {
          if (isAdminUser) {
            try {
              await saveResource(res);
            } catch (err) {
              console.warn("Could not seed individual resource (expected for non-admins):", err);
            }
          }
        }
        return SEED_RESOURCES;
      }
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<Resource>('resources', SEED_RESOURCES);
  }
}

export async function saveResource(resource: Resource): Promise<void> {
  if (!useSimulation && db) {
    const path = `resources/${resource.id}`;
    try {
      const createdAtDate = resource.createdAt ? new Date(resource.createdAt) : new Date();
      const payload = {
        ...resource,
        createdAt: Timestamp.fromDate(createdAtDate)
      };
      await setDoc(doc(db, 'resources', resource.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<Resource>('resources', SEED_RESOURCES);
    const existingIndex = list.findIndex(r => r.id === resource.id);
    if (existingIndex >= 0) {
      list[existingIndex] = {
        ...resource,
        createdAt: list[existingIndex].createdAt
      };
    } else {
      list.push({
        ...resource,
        createdAt: new Date().toISOString()
      });
    }
    saveSimData<Resource>('resources', list);
  }
}

export async function removeResource(id: string): Promise<void> {
  if (!useSimulation && db) {
    const path = `resources/${id}`;
    try {
      await deleteDoc(doc(db, 'resources', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<Resource>('resources', SEED_RESOURCES);
    const filtered = list.filter(r => r.id !== id);
    saveSimData<Resource>('resources', filtered);
  }
}

// 3. ANNOUNCEMENTS (Bulletin updates)
export async function getAnnouncements(): Promise<Announcement[]> {
  if (!useSimulation && db) {
    const path = 'announcements';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: Announcement[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
          eventDate: d.eventDate?.toDate?.() ? d.eventDate.toDate().toISOString() : d.eventDate,
        } as Announcement);
      });
      if (list.length === 0) {
        console.log("Seeding empty announcements in Firestore...");
        const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
        for (const ann of SEED_ANNOUNCEMENTS) {
          if (isAdminUser) {
            try {
              await saveAnnouncement(ann);
            } catch (err) {
              console.warn("Could not seed individual announcement (expected for non-admins):", err);
            }
          }
        }
        return SEED_ANNOUNCEMENTS;
      }
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<Announcement>('announcements', SEED_ANNOUNCEMENTS);
  }
}

export async function saveAnnouncement(announcement: Announcement): Promise<void> {
  if (!useSimulation && db) {
    const path = `announcements/${announcement.id}`;
    try {
      const createdAtDate = announcement.createdAt ? new Date(announcement.createdAt) : new Date();
      const payload = {
        ...announcement,
        createdAt: Timestamp.fromDate(createdAtDate),
        eventDate: announcement.eventDate ? Timestamp.fromDate(new Date(announcement.eventDate)) : null
      };
      await setDoc(doc(db, 'announcements', announcement.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<Announcement>('announcements', SEED_ANNOUNCEMENTS);
    const existingIndex = list.findIndex(a => a.id === announcement.id);
    const eventTime = announcement.eventDate ? new Date(announcement.eventDate).toISOString() : undefined;
    if (existingIndex >= 0) {
      list[existingIndex] = {
        ...announcement,
        createdAt: list[existingIndex].createdAt || new Date().toISOString(),
        eventDate: eventTime
      };
    } else {
      list.push({
        ...announcement,
        createdAt: new Date().toISOString(),
        eventDate: eventTime
      });
    }
    saveSimData<Announcement>('announcements', list);
  }
}

export async function removeAnnouncement(id: string): Promise<void> {
  if (!useSimulation && db) {
    const path = `announcements/${id}`;
    try {
      await deleteDoc(doc(db, 'announcements', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<Announcement>('announcements', SEED_ANNOUNCEMENTS);
    const filtered = list.filter(a => a.id !== id);
    saveSimData<Announcement>('announcements', filtered);
  }
}

// 4. QUIZ RESULTS (Student lookups)
// This is securely single-lookup ONLY (`get`) based on registration serial
export async function getQuizResultByReg(regNum: string): Promise<QuizResult | null> {
  const sanitized = regNum.trim();
  if (!useSimulation && db) {
    const path = `quiz_results/${sanitized}`;
    try {
      const docRef = doc(db, 'quiz_results', sanitized);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const d = snapshot.data();
        return {
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
        } as QuizResult;
      }
      return null;
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, path);
      return null;
    }
  } else {
    const list = getSimData<QuizResult>('quiz_results', SEED_RESULTS);
    const match = list.find(r => r.registrationNumber.toUpperCase() === sanitized.toUpperCase());
    return match || null;
  }
}

// Admins listing all quiz scores (Pillar 8 restricts this to admins)
export async function getAllQuizResults(): Promise<QuizResult[]> {
  if (!useSimulation && db) {
    const path = 'quiz_results';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      let list: QuizResult[] = [];
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
        } as QuizResult);
      });

      // Synchronize Group A & B seed numbers from latest raw dataset
      const validSeedIds = new Set(SEED_RESULTS.map(r => r.id));
      const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
      
      // Delete old seed numbers from Firestore if they were discarded
      for (const item of list) {
        if ((item.id.startsWith('A_') || item.id.startsWith('B_')) && !validSeedIds.has(item.id)) {
          if (isAdminUser) {
            try {
              await deleteDoc(doc(db, path, item.id));
              console.log("Deleted old record:", item.id);
            } catch (err) {}
          }
        }
      }

      // Filter list memory
      list = list.filter(r => (!r.id.startsWith('A_') && !r.id.startsWith('B_')) || validSeedIds.has(r.id));

      const existingIds = new Set(list.map(r => r.id));

      // Append new seed records to Firestore if missing (handles both kids & adults)
      for (const seed of SEED_RESULTS) {
        if (!existingIds.has(seed.id)) {
           list.push(seed);
           if (isAdminUser) {
             try {
               await saveQuizResult(seed);
               console.log("Seeding missing record to Firestore:", seed.id);
             } catch (err) {}
           }
        }
      }

      if (list.length === 0) {
        console.log("Seeding empty quiz results in Firestore...");
        for (const res of SEED_RESULTS) {
          list.push(res);
          if (isAdminUser) {
            try {
              await saveQuizResult(res);
            } catch (err) {
              console.warn("Could not seed individual quiz result (expected for non-admins):", err);
            }
          }
        }
        return list;
      }
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<QuizResult>('quiz_results', SEED_RESULTS);
  }
}

export async function saveQuizResult(result: QuizResult): Promise<void> {
  const sanitizedId = result.id ? result.id.trim() : result.registrationNumber.trim();
  if (!useSimulation && db) {
    const path = `quiz_results/${sanitizedId}`;
    try {
      const createdAtDate = result.createdAt ? new Date(result.createdAt) : new Date();
      const payload = {
        ...result,
        id: sanitizedId,
        createdAt: Timestamp.fromDate(createdAtDate)
      };
      await setDoc(doc(db, 'quiz_results', sanitizedId), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<QuizResult>('quiz_results', SEED_RESULTS);
    const existingIndex = list.findIndex(r => r.id === sanitizedId);
    const newResult = {
      ...result,
      id: sanitizedId,
      createdAt: result.createdAt || new Date().toISOString()
    };
    if (existingIndex >= 0) {
      list[existingIndex] = newResult;
    } else {
      list.push(newResult);
    }
    saveSimData<QuizResult>('quiz_results', list);
  }
}

export async function removeQuizResult(regNum: string): Promise<void> {
  const sanitized = regNum.trim();
  if (!useSimulation && db) {
    const path = `quiz_results/${sanitized}`;
    try {
      await deleteDoc(doc(db, 'quiz_results', sanitized));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<QuizResult>('quiz_results', SEED_RESULTS);
    const filtered = list.filter(r => r.registrationNumber.toUpperCase() !== sanitized.toUpperCase());
    saveSimData<QuizResult>('quiz_results', filtered);
  }
}

const SEED_TOMORROW_ANSWER_KEY: Record<string, string> = {
  "1": "C",
  "2": "B",
  "3": "B",
  "4": "C",
  "5": "A",
  "6": "B",
  "7": "C",
  "8": "D",
  "9": "C",
  "10": "C",
  "11": "B",
  "12": "C",
  "13": "B",
  "14": "C",
  "15": "B",
  "16": "C",
  "17": "C",
  "18": "B",
  "19": "C",
  "20": "B",
  "21": "C",
  "22": "C",
  "23": "C",
  "24": "C",
  "25": "B",
  "26": "D",
  "27": "C",
  "28": "C",
  "29": "D",
  "30": "A",
  "31": "A",
  "32": "B",
  "33": "C",
  "34": "B",
  "35": "A",
  "36": "C",
  "37": "C",
  "38": "B",
  "39": "C",
  "40": "B",
  "41": "B",
  "42": "C",
  "43": "D",
  "44": "B",
  "45": "C",
  "46": "C",
  "47": "B",
  "48": "A",
  "49": "C",
  "50": "D",
  "51": "C",
  "52": "B",
  "53": "C",
  "54": "C",
  "55": "C",
  "56": "B",
  "57": "D",
  "58": "A",
  "59": "B",
  "60": "B",
  "61": "B",
  "62": "C",
  "63": "C",
  "64": "C",
  "65": "B",
  "66": "B",
  "67": "D",
  "68": "A",
  "69": "B",
  "70": "D",
  "71": "B",
  "72": "A",
  "73": "D",
  "74": "B",
  "75": "A",
  "76": "C",
  "77": "D",
  "78": "C",
  "79": "B",
  "80": "C",
  "81": "B",
  "82": "B",
  "83": "C",
  "84": "A",
  "85": "C",
  "86": "B",
  "87": "C",
  "88": "B",
  "89": "D",
  "90": "B",
  "91": "B",
  "92": "C",
  "93": "C",
  "94": "C",
  "95": "B",
  "96": "D",
  "97": "C",
  "98": "B",
  "99": "B",
  "100": "C"
};

const SEED_TOMORROW_EXAM_RESULTS: TomorrowExamResult[] = [
  {
    "id": "708516",
    "registrationNumber": "708516",
    "studentName": "Mr. Jabez Devaprasanna",
    "answers": {
      "1": "C",
      "2": "B",
      "3": "B",
      "4": "C",
      "5": "A",
      "6": "B",
      "7": "C",
      "8": "D",
      "9": "C",
      "10": "C",
      "11": "B",
      "12": "B",
      "13": "B",
      "14": "C",
      "15": "B",
      "16": "C",
      "17": "B",
      "18": "B",
      "19": "C",
      "20": "A",
      "21": "C",
      "22": "C",
      "23": "B",
      "24": "C",
      "25": "B",
      "26": "C",
      "27": "C",
      "28": "C",
      "29": "D",
      "30": "A",
      "31": "A",
      "32": "B",
      "33": "C",
      "34": "B",
      "35": "A",
      "36": "C",
      "37": "C",
      "38": "B",
      "39": "C",
      "40": "B",
      "41": "B",
      "42": "C",
      "43": "D",
      "44": "B",
      "45": "C",
      "46": "A",
      "47": "B",
      "48": "B",
      "49": "D",
      "50": "D",
      "51": "C",
      "52": "C",
      "53": "C",
      "54": "C",
      "55": "C",
      "56": "D",
      "57": "C",
      "58": "A",
      "59": "B",
      "60": "B",
      "61": "A",
      "62": "C",
      "63": "C",
      "64": "C",
      "65": "B",
      "66": "B",
      "67": "D",
      "68": "A",
      "69": "D",
      "70": "D",
      "71": "A",
      "72": "B",
      "73": "D",
      "74": "B",
      "75": "A",
      "76": "C",
      "77": "D",
      "78": "B",
      "79": "B",
      "80": "D",
      "81": "B",
      "82": "B",
      "83": "C",
      "84": "C",
      "85": "B",
      "86": "B",
      "87": "C",
      "88": "B",
      "89": "D",
      "90": "B",
      "91": "B",
      "92": "D",
      "93": "C",
      "94": "C",
      "95": "A",
      "96": "D",
      "97": "C",
      "98": "A",
      "99": "B",
      "100": "C"
    },
    "score": 346,
    "percentage": 69.2,
    "correctCount": 78,
    "incorrectCount": 22,
    "unattemptedCount": 0,
    "previousScore": 74,
    "createdAt": "2026-06-12T12:00:00.000Z"
  },
  {
    "id": "669336",
    "registrationNumber": "669336",
    "studentName": "Christina Deepa",
    "answers": {
      "1": "C",
      "2": "B",
      "3": "B",
      "4": "C",
      "5": "A",
      "6": "B",
      "7": "A",
      "8": "D",
      "9": "C",
      "10": "D",
      "11": "B",
      "12": "C",
      "13": "A",
      "14": "C",
      "15": "B",
      "16": "C",
      "17": "C",
      "18": "B",
      "19": "C",
      "20": "C",
      "21": "C",
      "22": "C",
      "23": "D",
      "24": "C",
      "25": "B",
      "26": "B",
      "27": "C",
      "28": "B",
      "29": "A",
      "30": "A",
      "31": "A",
      "32": "B",
      "33": "C",
      "34": "D",
      "35": "A",
      "36": "C",
      "37": "C",
      "38": "B",
      "39": "C",
      "40": "B",
      "41": "B",
      "42": "C",
      "43": "D",
      "44": "B",
      "45": "C",
      "46": "C",
      "47": "B",
      "48": "A",
      "49": "C",
      "50": "D",
      "51": "C",
      "52": "B",
      "53": "C",
      "54": "D",
      "55": "C",
      "56": "B",
      "57": "D",
      "58": "A",
      "59": "B",
      "60": "B",
      "61": "A",
      "62": "C",
      "63": "C",
      "64": "C",
      "65": "B",
      "66": "B",
      "67": "D",
      "68": "A",
      "69": "D",
      "70": "D",
      "71": "A",
      "72": "A",
      "73": "D",
      "74": "B",
      "75": "A",
      "76": "A",
      "77": "D",
      "78": "C",
      "79": "D",
      "80": "D",
      "81": "B",
      "82": "B",
      "83": "C",
      "84": "A",
      "85": "C",
      "86": "B",
      "87": "C",
      "88": "B",
      "89": "D",
      "90": "B",
      "91": "B",
      "92": "D",
      "93": "C",
      "94": "C",
      "95": "B",
      "96": "D",
      "97": "C",
      "98": "B",
      "99": "D",
      "100": "C"
    },
    "score": 374,
    "percentage": 74.8,
    "correctCount": 82,
    "incorrectCount": 18,
    "unattemptedCount": 0,
    "previousScore": 74,
    "createdAt": "2026-06-12T12:00:00.000Z"
  },
  {
    "id": "273172",
    "registrationNumber": "273172",
    "studentName": "B. Parthasarathy - John",
    "answers": {
      "1": "D",
      "2": "D",
      "3": "D",
      "4": "C",
      "5": "A",
      "6": "C",
      "7": "C",
      "8": "D",
      "9": "D",
      "10": "C",
      "11": "D",
      "12": "D",
      "13": "C",
      "14": "D",
      "15": "A",
      "16": "B",
      "17": "C",
      "18": "B",
      "19": "D",
      "20": "D",
      "21": "A",
      "22": "B",
      "23": "B",
      "24": "A",
      "25": "B",
      "26": "D",
      "27": "C",
      "28": "B",
      "29": "D",
      "30": "B",
      "31": "C",
      "32": "C",
      "33": "D",
      "34": "D",
      "35": "B",
      "36": "B",
      "37": "C",
      "38": "C",
      "39": "D",
      "40": "B",
      "41": "D",
      "42": "A",
      "43": "C",
      "44": "B",
      "45": "C",
      "46": "C",
      "47": "B",
      "48": "C",
      "49": "C",
      "50": "B",
      "51": "D",
      "52": "A",
      "53": "B",
      "54": "B",
      "55": "A",
      "56": "A",
      "57": "A",
      "58": "D",
      "59": "A",
      "60": "B",
      "61": "A",
      "62": "A",
      "63": "D",
      "64": "B",
      "65": "C",
      "66": "A",
      "67": "B",
      "68": "C",
      "69": "A",
      "70": "D",
      "71": "C",
      "72": "B",
      "73": "B",
      "74": "B",
      "75": "B",
      "76": "B",
      "77": "D",
      "78": "D",
      "79": "D",
      "80": "C",
      "81": "B",
      "82": "A",
      "83": "B",
      "84": "C",
      "85": "B",
      "86": "C",
      "87": "C",
      "88": "D",
      "89": "D",
      "90": "C",
      "91": "A",
      "92": "D",
      "93": "B",
      "94": "D",
      "95": "A",
      "96": "A",
      "97": "D",
      "98": "D",
      "99": "B",
      "100": "D"
    },
    "score": -11,
    "percentage": -2.2,
    "correctCount": 27,
    "incorrectCount": 73,
    "unattemptedCount": 0,
    "previousScore": 31,
    "createdAt": "2026-06-12T12:00:00.000Z"
  },
  {
    "id": "330710",
    "registrationNumber": "330710",
    "studentName": "Mr. Joshua Nathan",
    "answers": {
      "1": "B",
      "2": "B",
      "3": "B",
      "4": "C",
      "5": "B",
      "6": "B",
      "7": "A",
      "8": "C",
      "9": "C",
      "10": "A",
      "11": "A",
      "12": "C",
      "13": "B",
      "14": "D",
      "15": "B",
      "16": "D",
      "17": "B",
      "18": "B",
      "19": "A",
      "20": "C",
      "21": "A",
      "22": "C",
      "23": "B",
      "24": "C",
      "25": "C",
      "26": "D",
      "27": "C",
      "28": "B",
      "29": "B",
      "30": "A",
      "31": "D",
      "32": "B",
      "33": "C",
      "34": "B",
      "35": "A",
      "36": "D",
      "37": "C",
      "38": "B",
      "39": "A",
      "40": "B",
      "41": "D",
      "42": "C",
      "43": "A",
      "44": "B",
      "45": "C",
      "46": "C",
      "47": "B",
      "48": "A",
      "49": "B",
      "50": "D",
      "51": "C",
      "52": "B",
      "53": "D",
      "54": "C",
      "55": "C",
      "56": "D",
      "57": "D",
      "58": "A",
      "59": "C",
      "60": "B",
      "61": "A",
      "62": "B",
      "63": "A",
      "64": "A",
      "65": "A",
      "66": "B",
      "67": "A",
      "68": "B",
      "69": "D",
      "70": "D",
      "71": "C",
      "72": "A",
      "73": "A",
      "74": "D",
      "75": "A",
      "76": "C",
      "77": "D",
      "78": "C",
      "79": "D",
      "80": "C",
      "81": "B",
      "82": "B",
      "83": "C",
      "84": "A",
      "85": "D",
      "86": "B",
      "87": "C",
      "88": "D",
      "89": "D",
      "90": "B",
      "91": "B",
      "92": "B",
      "93": "C",
      "94": "C",
      "95": "C",
      "96": "D",
      "97": "C",
      "98": "C",
      "99": "B",
      "100": "C"
    },
    "score": 206,
    "percentage": 41.2,
    "correctCount": 58,
    "incorrectCount": 42,
    "unattemptedCount": 0,
    "previousScore": 44,
    "createdAt": "2026-06-12T12:00:00.000Z"
  },
  {
    "id": "359093",
    "registrationNumber": "359093",
    "studentName": "W. Antony Matthew",
    "answers": {
      "1": "C",
      "2": "B",
      "3": "D",
      "4": "C",
      "5": "B",
      "6": "B",
      "7": "C",
      "8": "D",
      "9": "C",
      "10": "D",
      "11": "B",
      "12": "A",
      "13": "D",
      "14": "B",
      "15": "A",
      "16": "C",
      "17": "B",
      "18": "B",
      "19": "A",
      "20": "A",
      "21": "C",
      "22": "C",
      "23": "D",
      "24": "C",
      "25": "B",
      "26": "D",
      "27": "C",
      "28": "D",
      "29": "C",
      "30": "A",
      "31": "A",
      "32": "A",
      "33": "C",
      "34": "B",
      "35": "C",
      "36": "C",
      "37": "C",
      "38": "B",
      "39": "D",
      "40": "B",
      "41": "B",
      "42": "C",
      "43": "B",
      "44": "B",
      "45": "C",
      "46": "D",
      "47": "B",
      "48": "A",
      "49": "D",
      "50": "B",
      "51": "C",
      "52": "B",
      "53": "D",
      "54": "D",
      "55": "A",
      "56": "A",
      "57": "D",
      "58": "A",
      "59": "B",
      "60": "B",
      "61": "D",
      "62": "C",
      "63": "D",
      "64": "B",
      "65": "B",
      "66": "B",
      "67": "D",
      "68": "B",
      "69": "D",
      "70": "B",
      "71": "A",
      "72": "A",
      "73": "D",
      "74": "C",
      "75": "A",
      "76": "D",
      "77": "C",
      "78": "B",
      "79": "A",
      "80": "A",
      "81": "B",
      "82": "C",
      "83": "C",
      "84": "A",
      "85": "D",
      "86": "D",
      "87": "D",
      "88": "A",
      "89": "D",
      "90": "A",
      "91": "B",
      "92": "D",
      "93": "C",
      "94": "C",
      "95": "D",
      "96": "B",
      "97": "C",
      "98": "B",
      "99": "C",
      "100": "C"
    },
    "score": 171,
    "percentage": 34.2,
    "correctCount": 53,
    "incorrectCount": 47,
    "unattemptedCount": 0,
    "previousScore": 46,
    "createdAt": "2026-06-12T12:00:00.000Z"
  }
];

// --- TOMORROW'S EXAM SERVICES (+5/-2 marking) ---

export async function getTomorrowAnswerKey(): Promise<Record<string, string>> {
  if (!useSimulation && db) {
    const path = 'exam_settings/tomorrow_answer_key';
    try {
      const docRef = doc(db, 'exam_settings', 'tomorrow_answer_key');
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        return snapshot.data().keyMap || SEED_TOMORROW_ANSWER_KEY;
      }
      await setDoc(docRef, { keyMap: SEED_TOMORROW_ANSWER_KEY });
      return SEED_TOMORROW_ANSWER_KEY;
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, path);
      return SEED_TOMORROW_ANSWER_KEY;
    }
  } else {
    const local = localStorage.getItem(STORAGE_PREFIX + 'tomorrow_answer_key');
    if (!local) {
      localStorage.setItem(STORAGE_PREFIX + 'tomorrow_answer_key', JSON.stringify(SEED_TOMORROW_ANSWER_KEY));
      return SEED_TOMORROW_ANSWER_KEY;
    }
    return JSON.parse(local);
  }
}

export async function saveTomorrowAnswerKey(keyMap: Record<string, string>): Promise<void> {
  if (!useSimulation && db) {
    const path = 'exam_settings/tomorrow_answer_key';
    try {
      await setDoc(doc(db, 'exam_settings', 'tomorrow_answer_key'), { keyMap });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    localStorage.setItem(STORAGE_PREFIX + 'tomorrow_answer_key', JSON.stringify(keyMap));
  }
}

export async function getTomorrowExamResults(): Promise<TomorrowExamResult[]> {
  if (!useSimulation && db) {
    const path = 'tomorrow_exam_results';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: TomorrowExamResult[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
        } as TomorrowExamResult);
      });
      if (list.length === 0) {
        console.log("Seeding empty tomorrow exam results in Firestore...");
        const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
        for (const res of SEED_TOMORROW_EXAM_RESULTS) {
          if (isAdminUser) {
            try {
              await saveTomorrowExamResult(res);
            } catch (e) {}
          }
        }
        return SEED_TOMORROW_EXAM_RESULTS;
      }
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<TomorrowExamResult>('tomorrow_exam_results', SEED_TOMORROW_EXAM_RESULTS);
  }
}

export async function getTomorrowExamResultByReg(regNum: string): Promise<TomorrowExamResult | null> {
  const sanitized = regNum.trim();
  if (!useSimulation && db) {
    const path = `tomorrow_exam_results/${sanitized}`;
    try {
      const docRef = doc(db, 'tomorrow_exam_results', sanitized);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const d = snapshot.data();
        return {
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
        } as TomorrowExamResult;
      }
      return null;
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, path);
      return null;
    }
  } else {
    const list = getSimData<TomorrowExamResult>('tomorrow_exam_results', SEED_TOMORROW_EXAM_RESULTS);
    const match = list.find(r => r.registrationNumber.toUpperCase() === sanitized.toUpperCase());
    return match || null;
  }
}

export async function saveTomorrowExamResult(result: TomorrowExamResult): Promise<void> {
  const sanitizedId = result.id ? result.id.trim() : result.registrationNumber.trim();
  if (!useSimulation && db) {
    const path = `tomorrow_exam_results/${sanitizedId}`;
    try {
      const createdAtDate = result.createdAt ? new Date(result.createdAt) : new Date();
      const payload = {
        ...result,
        id: sanitizedId,
        createdAt: Timestamp.fromDate(createdAtDate)
      };
      await setDoc(doc(db, 'tomorrow_exam_results', sanitizedId), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<TomorrowExamResult>('tomorrow_exam_results', SEED_TOMORROW_EXAM_RESULTS);
    const existingIndex = list.findIndex(r => r.id === sanitizedId);
    const newResult = {
      ...result,
      id: sanitizedId,
      createdAt: result.createdAt || new Date().toISOString()
    };
    if (existingIndex >= 0) {
      list[existingIndex] = newResult;
    } else {
      list.push(newResult);
    }
    saveSimData<TomorrowExamResult>('tomorrow_exam_results', list);
  }
}

export async function removeTomorrowExamResult(regNum: string): Promise<void> {
  const sanitized = regNum.trim();
  if (!useSimulation && db) {
    const path = `tomorrow_exam_results/${sanitized}`;
    try {
      await deleteDoc(doc(db, 'tomorrow_exam_results', sanitized));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<TomorrowExamResult>('tomorrow_exam_results', SEED_TOMORROW_EXAM_RESULTS);
    const filtered = list.filter(r => r.registrationNumber.toUpperCase() !== sanitized.toUpperCase());
    saveSimData<TomorrowExamResult>('tomorrow_exam_results', filtered);
  }
}

export interface BackupData {
  posts: Post[];
  resources: Resource[];
  announcements: Announcement[];
  quizResults: QuizResult[];
  tomorrowExamResults?: TomorrowExamResult[];
  tomorrowAnswerKey?: Record<string, string>;
}

export async function exportAllData(): Promise<BackupData> {
  const posts = await getPosts();
  const resources = await getResources();
  const announcements = await getAnnouncements();
  const quizResults = await getAllQuizResults();
  const tomorrowExamResults = await getTomorrowExamResults();
  const tomorrowAnswerKey = await getTomorrowAnswerKey();
  return { posts, resources, announcements, quizResults, tomorrowExamResults, tomorrowAnswerKey };
}

export async function importAllData(data: BackupData): Promise<{ successCovers: string[] }> {
  const covers: string[] = [];
  if (Array.isArray(data.posts)) {
    for (const post of data.posts) {
      await savePost(post);
    }
    covers.push(`${data.posts.length} commentaries`);
  }
  if (Array.isArray(data.resources)) {
    for (const res of data.resources) {
      await saveResource(res);
    }
    covers.push(`${data.resources.length} resource lessons`);
  }
  if (Array.isArray(data.announcements)) {
    for (const ann of data.announcements) {
      await saveAnnouncement(ann);
    }
    covers.push(`${data.announcements.length} bulletin updates`);
  }
  if (Array.isArray(data.quizResults)) {
    for (const res of data.quizResults) {
      await saveQuizResult(res);
    }
    covers.push(`${data.quizResults.length} student grades`);
  }
  if (Array.isArray(data.tomorrowExamResults)) {
    for (const res of data.tomorrowExamResults) {
      await saveTomorrowExamResult(res);
    }
    covers.push(`${data.tomorrowExamResults.length} tomorrow exam grades`);
  }
  if (data.tomorrowAnswerKey) {
    await saveTomorrowAnswerKey(data.tomorrowAnswerKey);
    covers.push(`tomorrow exam answer key`);
  }
  return { successCovers: covers };
}

// --- QUIZ BANNER SERVICES ---
export async function getQuizBannerSettings(): Promise<QuizBannerSettings> {
  const defaultSettings: QuizBannerSettings = { 
    enabled: true, 
    titleEn: "Online Quiz", 
    titleTa: "ஆன்லைன் தேர்வு",
    whatsappEnabled: true,
    whatsappNumber: "", // Empty by default, allows admin to insert theirs
    whatsappMessage: "Hello! I forgot my registration number. Please help me retrieve it.\nMy Name is: \nMy Email is: "
  };
  if (!useSimulation && db) {
    const docRef = doc(db, 'exam_settings', 'quiz_banner');
    try {
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const data = snapshot.data();
        return {
          ...defaultSettings,
          ...data
        } as QuizBannerSettings;
      }
      return defaultSettings;
    } catch (e) {
      return defaultSettings;
    }
  } else {
    const local = localStorage.getItem(STORAGE_PREFIX + 'quiz_banner');
    if (local) {
      try { 
        return {
          ...defaultSettings,
          ...JSON.parse(local)
        } as QuizBannerSettings; 
      } catch (e) {}
    }
    return defaultSettings;
  }
}

export async function saveQuizBannerSettings(settings: QuizBannerSettings): Promise<void> {
  if (!useSimulation && db) {
    await setDoc(doc(db, 'exam_settings', 'quiz_banner'), settings);
  } else {
    localStorage.setItem(STORAGE_PREFIX + 'quiz_banner', JSON.stringify(settings));
  }
}

// --- QUIZ ENGINE SERVICES ---
export async function getQuizDefinitions(): Promise<QuizDefinition[]> {
  if (!useSimulation && db) {
    const path = 'quiz_definitions';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: QuizDefinition[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({ ...d, createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt } as QuizDefinition);
      });
      if (list.length === 0) {
        console.log("Seeding empty quiz_definitions in Firestore...");
        const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
        if (isAdminUser && REVELATION_QUIZ.length > 0) {
          try {
            await saveQuizDefinition(REVELATION_QUIZ[0]);
          } catch (e) {}
        }
        return REVELATION_QUIZ;
      }
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<QuizDefinition>('quiz_definitions', REVELATION_QUIZ);
  }
}

export async function getQuizDefinition(id: string): Promise<QuizDefinition | null> {
  if (!useSimulation && db) {
    const path = `quiz_definitions/${id}`;
    try {
      const docRef = doc(db, 'quiz_definitions', id);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const d = snapshot.data();
        return { ...d, createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt } as QuizDefinition;
      }
      return null;
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, path);
      return null;
    }
  } else {
    const list = getSimData<QuizDefinition>('quiz_definitions', REVELATION_QUIZ);
    return list.find(q => q.id === id) || null;
  }
}

export async function saveQuizDefinition(quiz: QuizDefinition): Promise<void> {
  if (!useSimulation && db) {
    const path = `quiz_definitions/${quiz.id}`;
    try {
      const createdAtDate = quiz.createdAt ? new Date(quiz.createdAt) : new Date();
      const payload = { ...quiz, createdAt: Timestamp.fromDate(createdAtDate) };
      await setDoc(doc(db, 'quiz_definitions', quiz.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<QuizDefinition>('quiz_definitions', []);
    const existingIndex = list.findIndex(q => q.id === quiz.id);
    const updated = { ...quiz, createdAt: quiz.createdAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<QuizDefinition>('quiz_definitions', list);
  }
}

export async function deleteQuizDefinition(id: string): Promise<void> {
  if (!useSimulation && db) {
    const path = `quiz_definitions/${id}`;
    try {
      await deleteDoc(doc(db, 'quiz_definitions', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<QuizDefinition>('quiz_definitions', []);
    const filtered = list.filter(q => q.id !== id);
    saveSimData<QuizDefinition>('quiz_definitions', filtered);
  }
}

export async function getQuizAttempt(id: string): Promise<QuizAttempt | null> {
  if (!useSimulation && db) {
    const path = `quiz_attempts/${id}`;
    try {
      const docRef = doc(db, 'quiz_attempts', id);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const d = snapshot.data();
        return { ...d, lastUpdatedAt: d.lastUpdatedAt?.toDate?.() ? d.lastUpdatedAt.toDate().toISOString() : d.lastUpdatedAt } as QuizAttempt;
      }
      return null;
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, path);
      return null;
    }
  } else {
    const list = getSimData<QuizAttempt>('quiz_attempts', []);
    return list.find(a => a.id === id) || null;
  }
}

export async function saveQuizAttempt(attempt: QuizAttempt): Promise<void> {
  if (!useSimulation && db) {
    const path = `quiz_attempts/${attempt.id}`;
    try {
      const lastUpdatedDate = attempt.lastUpdatedAt ? new Date(attempt.lastUpdatedAt) : new Date();
      const payload = { ...attempt, lastUpdatedAt: Timestamp.fromDate(lastUpdatedDate) };
      await setDoc(doc(db, 'quiz_attempts', attempt.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<QuizAttempt>('quiz_attempts', []);
    const existingIndex = list.findIndex(a => a.id === attempt.id);
    const updated = { ...attempt, lastUpdatedAt: attempt.lastUpdatedAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<QuizAttempt>('quiz_attempts', list);
  }
}

export async function deleteQuizAttempt(id: string): Promise<void> {
  if (!useSimulation && db) {
    const path = `quiz_attempts/${id}`;
    try {
      await deleteDoc(doc(db, 'quiz_attempts', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<QuizAttempt>('quiz_attempts', []);
    const filtered = list.filter(a => a.id !== id);
    saveSimData<QuizAttempt>('quiz_attempts', filtered);
  }
}

export async function getAllQuizAttempts(quizId: string): Promise<QuizAttempt[]> {
  if (!useSimulation && db) {
    const path = 'quiz_attempts';
    try {
      const q = query(collection(db, path), orderBy('lastUpdatedAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: QuizAttempt[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        if (d.quizId === quizId) {
          list.push({ ...d, lastUpdatedAt: d.lastUpdatedAt?.toDate?.() ? d.lastUpdatedAt.toDate().toISOString() : d.lastUpdatedAt } as QuizAttempt);
        }
      });
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    const list = getSimData<QuizAttempt>('quiz_attempts', []);
    return list.filter(a => a.quizId === quizId);
  }
}

export async function saveHelplineRequest(requestData: HelplineRequest): Promise<void> {
  if (!useSimulation && db) {
    const path = 'helpline_requests';
    try {
      const payload = {
        ...requestData,
        createdAt: requestData.createdAt ? Timestamp.fromDate(new Date(requestData.createdAt)) : Timestamp.now()
      };
      await setDoc(doc(db, 'helpline_requests', requestData.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<HelplineRequest>('helpline_requests', []);
    const existingIndex = list.findIndex(r => r.id === requestData.id);
    const updated = { ...requestData, createdAt: requestData.createdAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<HelplineRequest>('helpline_requests', list);
  }
}

export async function getAllHelplineRequests(): Promise<HelplineRequest[]> {
  if (!useSimulation && db) {
    const path = 'helpline_requests';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: HelplineRequest[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt
        } as HelplineRequest);
      });
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<HelplineRequest>('helpline_requests', []);
  }
}

export async function getConsolidatedGrades(): Promise<ConsolidatedGrade[]> {
  if (!useSimulation && db) {
    const path = 'consolidated_grades';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: ConsolidatedGrade[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt
        } as ConsolidatedGrade);
      });
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    const list = getSimData<ConsolidatedGrade>('consolidated_grades', [
      { id: 'DN1001', name: 'Dinesh Nehemiah', registrationNumber: 'DN1001', internals: {}, offlineAnswers: {}, offlineScore: 0, totalScore: 0, group: 'A' }
    ]);
    if (!list.find(g => g.name === 'Dinesh Nehemiah')) {
      list.push({ id: 'DN1001', name: 'Dinesh Nehemiah', registrationNumber: 'DN1001', internals: {}, offlineAnswers: {}, offlineScore: 0, totalScore: 0, group: 'A' });
      saveSimData('consolidated_grades', list);
    }
    return list;
  }
}

export async function saveConsolidatedGrade(grade: ConsolidatedGrade): Promise<void> {
  if (!useSimulation && db) {
    const path = 'consolidated_grades';
    try {
      const payload = {
        ...grade,
        createdAt: grade.createdAt ? Timestamp.fromDate(new Date(grade.createdAt)) : Timestamp.now()
      };
      await setDoc(doc(db, path, grade.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<ConsolidatedGrade>('consolidated_grades', []);
    const existingIndex = list.findIndex(r => r.id === grade.id);
    const updated = { ...grade, createdAt: grade.createdAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<ConsolidatedGrade>('consolidated_grades', list);
  }
}

export async function removeConsolidatedGrade(id: string): Promise<void> {
  if (!useSimulation && db) {
    const path = 'consolidated_grades';
    try {
      await deleteDoc(doc(db, path, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    let list = getSimData<ConsolidatedGrade>('consolidated_grades', []);
    list = list.filter(r => r.id !== id);
    saveSimData<ConsolidatedGrade>('consolidated_grades', list);
  }
}

export async function getOfflineTestSets(): Promise<OfflineTestSet[]> {
  if (!useSimulation && db) {
    const path = 'offline_test_sets';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: OfflineTestSet[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt
        } as OfflineTestSet);
      });
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<OfflineTestSet>('offline_test_sets', []);
  }
}

export async function saveOfflineTestSet(testSet: OfflineTestSet): Promise<void> {
  if (!useSimulation && db) {
    const path = 'offline_test_sets';
    try {
      const payload = {
        ...testSet,
        createdAt: testSet.createdAt || serverTimestamp()
      };
      await setDoc(doc(db, path, testSet.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<OfflineTestSet>('offline_test_sets', []);
    const existingIndex = list.findIndex(r => r.id === testSet.id);
    const updated = { ...testSet, createdAt: testSet.createdAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<OfflineTestSet>('offline_test_sets', list);
  }
}

export async function removeOfflineTestSet(id: string): Promise<void> {
  if (!useSimulation && db) {
    const path = 'offline_test_sets';
    try {
      await deleteDoc(doc(db, path, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    let list = getSimData<OfflineTestSet>('offline_test_sets', []);
    list = list.filter(r => r.id !== id);
    saveSimData<OfflineTestSet>('offline_test_sets', list);
  }
}

export async function getOfflineStudentResults(testSetId?: string): Promise<OfflineStudentResult[]> {
  if (!useSimulation && db) {
    const path = 'offline_student_results';
    try {
      let q = query(collection(db, path));
      if (testSetId) {
        q = query(collection(db, path), where('testSetId', '==', testSetId));
      }
      const snapshot = await getDocs(q);
      const list: OfflineStudentResult[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt
        } as OfflineStudentResult);
      });
      // sorting client side for easier mock support
      return list.sort((a, b) => {
         const ca = a.createdAt ? new Date(a.createdAt).getTime() : 0;
         const cb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
         return cb - ca;
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    let results = getSimData<OfflineStudentResult>('offline_student_results', []);
    if (testSetId) {
      results = results.filter(r => r.testSetId === testSetId);
    }
    return results;
  }
}

export async function saveOfflineStudentResult(result: OfflineStudentResult): Promise<void> {
  if (!useSimulation && db) {
    const path = 'offline_student_results';
    try {
      const payload = {
        ...result,
        createdAt: result.createdAt || serverTimestamp()
      };
      await setDoc(doc(db, path, result.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<OfflineStudentResult>('offline_student_results', []);
    const existingIndex = list.findIndex(r => r.id === result.id);
    const updated = { ...result, createdAt: result.createdAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<OfflineStudentResult>('offline_student_results', list);
  }
}

export async function removeOfflineStudentResult(id: string): Promise<void> {
  if (!useSimulation && db) {
    const path = 'offline_student_results';
    try {
      await deleteDoc(doc(db, path, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    let list = getSimData<OfflineStudentResult>('offline_student_results', []);
    list = list.filter(r => r.id !== id);
    saveSimData<OfflineStudentResult>('offline_student_results', list);
  }
}




```


---

### <a id="srccomponentsannouncementbulletintsx"></a>src/components/AnnouncementBulletin.tsx

```typescript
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

```


---

### <a id="srccomponentscommentarysystemtsx"></a>src/components/CommentarySystem.tsx

```typescript
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, Plus, Filter, Edit, Trash2, BookOpen, Tag, Calendar, User, Eye, EyeOff, Bold, Italic, Heading, Quote, List, Landmark } from 'lucide-react';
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

```


---

### <a id="srccomponentsforgotregistrationtsx"></a>src/components/ForgotRegistration.tsx

```typescript
import React, { useState, useEffect } from 'react';
import { STUDENTS_A, STUDENTS_B } from '../data/quizData';
import { getQuizBannerSettings, saveHelplineRequest } from '../firebase';
import { QuizBannerSettings, HelplineRequest } from '../types';
import { HelpCircle, Search, CheckCircle, AlertCircle, Phone, RefreshCw, X } from 'lucide-react';

export default function ForgotRegistration() {
  const [isOpen, setIsOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [groupSelect, setGroupSelect] = useState<'A' | 'B'>('A');
  const [bannerSettings, setBannerSettings] = useState<QuizBannerSettings | null>(null);
  
  // State for step-by-step lookup
  const [curStep, setCurStep] = useState<'WARNING' | 'INPUT' | 'VERIFIED' | 'FAILED'>('WARNING');
  const [verifiedStudent, setVerifiedStudent] = useState<any | null>(null);
  const [currentRequestId, setCurrentRequestId] = useState('');

  useEffect(() => {
    // Expose a global hook so clicking from parent components can open this helpline
    (window as any).openForgotRegistrationHelpline = () => {
      setIsOpen(true);
      setCurStep('WARNING');
      setTimeout(() => {
        document.getElementById('forgot-reg-helpline')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
    };
    return () => {
      delete (window as any).openForgotRegistrationHelpline;
    };
  }, []);

  useEffect(() => {
    async function loadBanner() {
      const s = await getQuizBannerSettings();
      setBannerSettings(s);
    }
    loadBanner();
  }, []);

  const normalizeString = (str: string): string => {
    if (!str) return '';
    return str
      .toLowerCase()
      // Remove common pre/suffixes like mr., mrs., miss., baby, dr., etc.
      .replace(/\b(mr|mrs|miss|dr|baby)\.?\b/gi, '')
      // Remove standard single-letter initials followed by dot or space
      .replace(/\b[a-z]\.?\s/gi, ' ')
      .replace(/\s\b[a-z]\.?$/gi, ' ')
      // Clean non-[#] or non-alphanumeric chars
      .replace(/[^a-z0-9\s]/gi, '')
      .trim()
      .replace(/\s+/g, ' '); // collapse extra spaces
  };

  const handleVerifyNamePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    if (!phoneInput.trim()) return;

    const normQuery = normalizeString(nameInput);
    if (!normQuery) return;

    const sourceGroup = groupSelect === 'A' ? STUDENTS_A : STUDENTS_B;
    let foundMatch: any = null;

    for (const id of Object.keys(sourceGroup)) {
      const record = sourceGroup[Number(id)];
      const normRecord = normalizeString(record.name);

      if (normRecord.includes(normQuery) || normQuery.includes(normRecord)) {
        foundMatch = record;
        break;
      }
    }

    // Save helpline request
    const reqId = 'hlp_' + Date.now();
    setCurrentRequestId(reqId);

    const record: HelplineRequest = {
      id: reqId,
      enteredName: nameInput,
      enteredPhone: phoneInput,
      group: groupSelect,
      matchedId: foundMatch ? foundMatch.id : null,
      matchedName: foundMatch ? foundMatch.name : null,
      isVerified: !!foundMatch,
      createdAt: new Date().toISOString()
    };

    try {
      await saveHelplineRequest(record);
    } catch (err) {
      console.warn("Failed to create helpline log in database:", err);
    }

    if (foundMatch) {
      setVerifiedStudent(foundMatch);
      setCurStep('VERIFIED');
    } else {
      setCurStep('FAILED');
    }
  };


  const handleReset = () => {
    setNameInput('');
    setPhoneInput('');
    setVerifiedStudent(null);
    setCurStep('WARNING');
  };

  const hasConfiguredSupport = bannerSettings?.whatsappEnabled && bannerSettings?.whatsappNumber;
  const cleanedAdminPhone = bannerSettings?.whatsappNumber ? bannerSettings.whatsappNumber.replace(/[^0-9]/g, '') : '';

  if (!isOpen) {
    return (
      <div id="forgot-reg-helpline" className="w-full text-center py-4">
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setCurStep('WARNING');
          }}
          className="text-emerald-600 hover:underline text-xs font-sans font-medium cursor-pointer transition-colors"
        >
          forgot my register number
        </button>
      </div>
    );
  }

  return (
    <div id="forgot-reg-helpline" className="w-full max-w-2xl mx-auto bg-white border border-stone-200 shadow-xs p-5 sm:p-6 text-left mt-8">
      {/* Header section with step badges and close button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-4 mb-4">
        <div className="flex items-start gap-2.5">
          <div className="p-2 bg-emerald-50 text-emerald-700 rounded-sm">
            <HelpCircle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-serif italic font-bold text-lg text-stone-950">Forgot Registration ID Helpline</h3>
            <p className="text-xs text-stone-500 leading-snug">
              Securely retrieve your registration key or submit an administrative review instantly.
            </p>
          </div>
        </div>

        {/* Step progress labels */}
        <div className="flex items-center gap-3 self-start sm:self-center">
          <div className="flex gap-1.5">
            <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-xs ${curStep === 'WARNING' || curStep === 'INPUT' ? 'bg-[#1a1a1a] text-white' : 'bg-stone-100 text-stone-400'}`}>
              Step 1
            </span>
            <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-xs ${curStep === 'VERIFIED' || curStep === 'FAILED' ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-400'}`}>
              Result
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              handleReset();
            }}
            className="p-1 hover:bg-stone-100 text-stone-400 hover:text-stone-700 rounded-sm transition-colors cursor-pointer"
            title="Close helpline"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {curStep === 'WARNING' && (
        <div className="animate-[fadeIn_0.3s_ease_forwards] space-y-5">
           <div className="p-4 sm:p-5 bg-rose-50 border border-rose-200 rounded-sm flex items-start gap-3">
             <AlertCircle className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
             <div>
               <h4 className="font-bold text-rose-900 text-sm mb-1 uppercase tracking-wider">Warning / எச்சரிக்கை</h4>
               <p className="text-sm text-rose-800 leading-relaxed font-medium mb-3">
                 If you are eager to know others' marks, remember you can cheat the website AI and even people, but you cannot cheat God. God is watching. So, be genuine to find your number alone. Be honest that you lost your number.
               </p>
               <p className="text-sm text-rose-800 leading-relaxed font-medium mb-2 opacity-90">
                 மற்றவர்களின் மதிப்பெண்களைத் தெரிந்துகொள்ள உங்களுக்கு ஆவலாக இருந்தால், நீங்கள் இணையதள AI-ஐயும் மனிதர்களையும் ஏமாற்றலாம் என்பதை நினைவில் கொள்ளுங்கள், ஆனால் உங்களால் கடவுளை ஏமாற்ற முடியாது. கடவுள் பார்த்துக் கொண்டிருக்கிறார். எனவே, உங்கள் எண்ணை மட்டும் கண்டுபிடிக்க உண்மையாக இருங்கள். உங்கள் எண்ணை மறந்துவிட்டீர்கள் என்பதில் நேர்மையாக இருங்கள்.
               </p>
             </div>
           </div>
           
           <div className="flex justify-end pt-2">
             <button
               onClick={() => setCurStep('INPUT')}
               className="bg-[#1a1a1a] hover:bg-[#b87333] text-white px-6 py-3 font-bold uppercase tracking-wider text-xs rounded-sm transition-colors cursor-pointer flex items-center shadow-sm"
             >
               Yes, I am genuine. I lost my number. / ஆம், நான் உண்மையானவன்(ள்).
             </button>
           </div>
        </div>
      )}

      {curStep === 'INPUT' && (
        <form onSubmit={handleVerifyNamePhone} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-1">
                Your Full Name <span className="text-rose-500">*</span>
              </label>
              <input 
                type="text"
                required
                placeholder="e.g. Joshua Nathan"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 p-2.5 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white rounded-sm font-medium"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-stone-500 mb-1">
                WhatsApp Phone Number <span className="text-rose-500">*</span>
              </label>
              <input 
                type="text"
                required
                placeholder="e.g. 861xxxxxxx"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 p-2.5 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white rounded-sm font-mono"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-6">
              <span className="block text-[10px] font-bold uppercase tracking-widest text-stone-500">Your Exam Group</span>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-stone-700 select-none">
                  <input 
                    type="radio"
                    name="userGrp"
                    checked={groupSelect === 'A'}
                    onChange={() => setGroupSelect('A')}
                    className="rounded-full text-emerald-600 focus:ring-emerald-500 border-stone-200"
                  />
                  Kids (Group A)
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-stone-700 select-none">
                  <input 
                    type="radio"
                    name="userGrp"
                    checked={groupSelect === 'B'}
                    onChange={() => setGroupSelect('B')}
                    className="rounded-full text-emerald-600 focus:ring-emerald-500 border-stone-200"
                  />
                  Adults (Group B)
                </label>
              </div>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto bg-[#1a1a1a] hover:bg-[#b87333] tracking-wider text-white px-6 py-2.5 text-xs font-bold uppercase rounded-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Search className="h-4 w-4" /> Verify Details
            </button>
          </div>
        </form>
      )}


      {curStep === 'VERIFIED' && verifiedStudent && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-sm flex items-start gap-3 animate-[fadeIn_0.2s_ease_forwards]">
          <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Registration Verified & Disclosed</span>
            <div className="text-sm font-bold text-stone-900 mt-1">Greetings, {verifiedStudent.name}!</div>
            <p className="text-xs text-stone-600 mt-1">We completed your free identity authorization match correctly. Please copy your key number below:</p>
            <div className="mt-3 bg-white border border-emerald-300 p-3 rounded-sm flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
              <div>
                <span className="block text-[8px] uppercase tracking-widest text-[#5a5a40] font-bold">Your ID Number</span>
                <span className="text-lg font-mono font-bold text-[#b87333] select-all">{verifiedStudent.id}</span>
              </div>
              <div className="text-xs text-stone-500 bg-stone-50 px-2 py-1 rounded-sm border border-stone-200">
                Use this ID in the login field or grades lookup above.
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-stone-200/50 text-right">
              <button
                onClick={handleReset}
                className="bg-stone-800 hover:bg-stone-950 text-white font-bold uppercase px-4 py-2 text-[10px] tracking-wider transition-colors rounded-sm cursor-pointer"
              >
                Clear / Lookup Another
              </button>
            </div>
          </div>
        </div>
      )}

      {curStep === 'FAILED' && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-sm animate-[fadeIn_0.2s_ease_forwards]">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800">Verification Match Pending Review</span>
              <p className="text-xs text-stone-700 mt-1.5 leading-relaxed">
                Thank you for completing the OTP test. Your lookup credentials (Name: <strong className="font-semibold">"{nameInput}"</strong>, Group: <strong className="font-semibold">Group {groupSelect}</strong>, Ph: <strong className="font-semibold font-mono">{phoneInput}</strong>) have been securely logged in our system.
              </p>
              <p className="text-xs text-stone-600 mt-2 leading-relaxed">
                Our administrators will review your lookup detail maps manually and contact you on WhatsApp shortly to provide your registration ID details.
              </p>
              
              {hasConfiguredSupport && (
                <div className="mt-4 pt-3 border-t border-rose-200/50">
                  <p className="text-xs text-stone-500 leading-relaxed max-w-lg mb-3">
                    If you require immediate assistance, click below to ping our support queue directly on WhatsApp:
                  </p>
                  <a
                    href={`https://wa.me/${cleanedAdminPhone}?text=${encodeURIComponent(`Hello! I verified my details but need registration key lookup.\nMy Name: ${nameInput}\nPhone: ${phoneInput}\nGroup: Group ${groupSelect}\nPlease assist.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 font-bold uppercase tracking-wider text-[10.5px] rounded-sm transition-all duration-200 items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Phone className="h-3.5 w-3.5" /> Contact Admin on WhatsApp
                  </a>
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-[#b87333]/10 text-right">
                <button
                  onClick={handleReset}
                  className="bg-stone-800 hover:bg-stone-950 text-white font-bold uppercase px-4 py-2 text-[10px] tracking-wider transition-colors rounded-sm cursor-pointer"
                >
                  Clear / Start Over
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

```


---

### <a id="srccomponentsheadertsx"></a>src/components/Header.tsx

```typescript
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BookOpen, Shield, Cloud, CloudOff, LogIn, LogOut, UserCheck, Download, Upload, Database, Check, AlertCircle } from 'lucide-react';
import { loginWithGoogle, logoutUser, isSimulated, SimulatedUserState, setSimulatedUser, exportAllData, importAllData, BackupData } from '../firebase';
// @ts-ignore
import ebbcHero2 from '../ebbc-hero2.png';

interface HeaderProps {
  currentUser: SimulatedUserState | null;
  setCurrentUser: React.Dispatch<React.SetStateAction<SimulatedUserState | null>>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLoginClick: () => void;
}

export default function Header({ currentUser, setCurrentUser, activeTab, setActiveTab, onLoginClick }: HeaderProps) {
  const simulated = isSimulated();
  const [showMigrateModal, setShowMigrateModal] = useState(false);
  const [migrateStatus, setMigrateStatus] = useState<{ type: 'idle' | 'success' | 'error'; message: string }>({ type: 'idle', message: '' });
  const [isProcessing, setIsProcessing] = useState(false);

  const handleExportBackup = async () => {
    setIsProcessing(true);
    setMigrateStatus({ type: 'idle', message: '' });
    try {
      const data = await exportAllData();
      const stringified = JSON.stringify(data, null, 2);
      const blob = new Blob([stringified], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `el_bethel_database_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setMigrateStatus({ type: 'success', message: 'Backup file generated and downloaded successfully! This file contains all your commentaries, videos, bulletin boards, and quiz metrics.' });
    } catch (err: any) {
      setMigrateStatus({ type: 'error', message: 'Export failed: ' + err.message });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setMigrateStatus({ type: 'idle', message: '' });
    
    const fileReader = new FileReader();
    fileReader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text) ?? {};
        
        if (!parsed.posts || !parsed.resources || !parsed.announcements || !parsed.quizResults) {
          throw new Error("Invalid format. The database backup must contain commentaries, videos, bulletins and quiz results collections.");
        }

        const { successCovers } = await importAllData(parsed as BackupData);
        setMigrateStatus({ 
          type: 'success', 
          message: `Restore complete! Successfully imported: ${successCovers.join(', ')}. Re-syncing view...` 
        });
        
        setTimeout(() => {
          window.location.reload();
        }, 2200);
      } catch (err: any) {
        let msg = err.message || String(err);
        if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
          msg = 'Permission Denied! To upload files directly to your live database, you must first switch target database to "Live Cloud Firestore" and authenticate as aruljudah17@gmail.com by clicking "Sign in with Google" at the bottom-right login panel.';
        }
        setMigrateStatus({ type: 'error', message: 'Restoration failed: ' + msg });
      } finally {
        setIsProcessing(false);
        e.target.value = '';
      }
    };
    fileReader.readAsText(file);
  };

  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
  };

  const toggleSimulatedRole = () => {
    if (!currentUser) return;
    const nextRole = currentUser.role === 'admin' ? 'student' : 'admin';
    const updated: SimulatedUserState = {
      ...currentUser,
      role: nextRole,
      name: nextRole === 'admin' ? 'J Arul Judah (Admin)' : 'Enoch Miller (Student)'
    };
    setCurrentUser(updated);
    setSimulatedUser(updated);
  };

  return (
    <header className="w-full flex flex-col" id="app-header">
      
      {/* Layer 1: Ultimate Hero Brand Banner */}
      <div className="bg-gradient-to-br from-[#121211] via-[#1f1f1d] to-[#0a0a0a] text-white border-b-2 border-[#b87333]/30 relative overflow-hidden py-10 px-4 sm:px-8 lg:px-12 flex flex-col sm:flex-row justify-between items-center gap-6 shadow-md select-none">
        {/* Subtle gold line accent underlay at the bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#b87333]/10 via-[#b87333] to-[#b87333]/10"></div>
        
        {/* Left Section: Radiant Academic Seal, Brand Title & Motto Statement */}
        <div className="relative z-10 flex flex-col items-center sm:items-start text-center sm:text-left max-w-xl">
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 mb-4">
            {/* Elegant Radiant Open Bible Holy Seal Icon */}
            <div className="relative flex items-center justify-center w-20 h-20 text-[#b87333] shrink-0 bg-[#0f0f0f]/60 rounded-full border border-[#b87333]/15 shadow-inner">
              {/* Radiating Light Rays fanning upwards */}
              <svg className="absolute -top-3 w-16 h-10 animate-pulse text-[#b87333]/50" viewBox="0 0 100 50" fill="none" stroke="currentColor" strokeWidth="1.5">
                <line x1="50" y1="48" x2="50" y2="4" />
                <line x1="50" y1="48" x2="25" y2="8" />
                <line x1="50" y1="48" x2="10" y2="22" />
                <line x1="50" y1="48" x2="75" y2="8" />
                <line x1="50" y1="48" x2="90" y2="22" />
                <line x1="50" y1="48" x2="35" y2="12" />
                <line x1="50" y1="48" x2="65" y2="12" />
                <circle cx="50" cy="4" r="1.5" fill="currentColor" />
                <circle cx="25" cy="8" r="1" fill="currentColor" />
                <circle cx="75" cy="8" r="1" fill="currentColor" />
              </svg>
              {/* Classic Book Vector Outline */}
              <svg className="w-11 h-11 mt-2.5 text-[#b87333]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
            </div>

            {/* Typography brand layout matching the requested style */}
            <div className="flex flex-col">
              <h1 className="font-serif text-5xl sm:text-6xl font-black italic tracking-tight uppercase text-transparent bg-clip-text bg-gradient-to-r from-[#ffffff] via-[#f7f5f0] to-[#ded9cf] leading-none">EBBS</h1>
              <p className="text-[10px] sm:text-[11.5px] font-bold uppercase tracking-[0.2em] text-[#b87333]/90 mt-1 font-sans">
                El-Bethel Bible Study
              </p>
            </div>
          </div>

          {/* Golden/White elegant scripture motto text */}
          <p className="text-sm sm:text-base italic font-serif text-[#ded9cf] tracking-wide leading-relaxed max-w-lg mt-1 font-medium">
            "To grow in the Lord and spread the Truth"
          </p>
          
          {/* Custom golden separator element at the bottom */}
          <div className="w-24 h-[1.5px] bg-[#b87333]/80 rounded-full mt-3"></div>
        </div>

        {/* Right Section: Artistic high-fidelity photorealistic rendering of open Scripture Volume with elegant Olive branch layers */}
        <div 
          className="absolute inset-0 w-full pointer-events-none overflow-hidden z-0 select-none header-hero-mask"
        >
          {/* Warm background radial spotlight glow (gorgeously centered) */}
          <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] rounded-full bg-[#b87333]/30 blur-3xl z-10 pointer-events-none"></div>

          {/* Genuine, high-fidelity classic open Holy Scripture volume image (beautifully centered and blended) */}
          <img 
            src={ebbcHero2} 
            alt="Open Scripture Volume" 
            className="w-full h-full object-cover object-center opacity-[0.38] md:opacity-[0.72] scale-105 md:scale-100 transition-all duration-700 mix-blend-lighten"
            referrerPolicy="no-referrer"
          />

          {/* Elegant Leftward Ambient Shadow Gradient Cover to guarantee text legibility on all devices - DESKTOP ONLY */}
          <div className="hidden md:block absolute inset-y-0 left-0 bg-gradient-to-r from-[#121211] via-[#121211]/95 via-[#1f1f1d]/75 to-transparent w-[50%] z-20"></div>

          {/* Soft ambient center wash overlay on mobile to keep centered text ultra-legible */}
          <div className="md:hidden absolute inset-0 bg-gradient-to-r from-[#121211]/90 via-[#121211]/45 to-[#121211]/90 z-20"></div>

          {/* Top/Bottom ambient vignette frame overlays for seamless blending */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#121211] via-transparent to-[#0a0a0a] z-20"></div>

          {/* Right edge smooth blend back to the background color - DESKTOP ONLY */}
          <div className="hidden md:block absolute inset-y-0 right-0 bg-gradient-to-l from-[#0a0a0a] via-[#0a0a0a]/80 to-transparent w-[15%] z-20"></div>

        </div>
      </div>

      {/* Layer 2: Secondary Navigation, Actions & System Status Toolbar */}
      <div className="sticky top-0 z-[49] bg-[#1a1a19]/95 backdrop-blur-md border-b border-[#b87333]/25 shadow-lg" id="app-nav-toolbar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-14 sm:h-16 items-center">
            
            {/* Mini Brand Indicator on Scroll / Sticky context */}
            <div 
              className="flex items-center space-x-2 cursor-pointer group" 
              onClick={() => setActiveTab('commentary')}
              id="mini-brand"
            >
              <div className="w-8 h-8 bg-[#0f0f0f] text-[#b87333] flex items-center justify-center rounded-sm border border-[#b87333]/20 shadow-inner transition-transform duration-200 group-hover:scale-105">
                <BookOpen className="h-4.5 w-4.5" />
              </div>
              <div className="flex flex-col">
                <span className="font-serif text-sm font-bold tracking-tight text-white leading-none">EBBS</span>
                <span className="text-[7.5px] uppercase tracking-wider text-[#b87333] font-bold font-sans mt-0.5">Exegesis Series</span>
              </div>
            </div>

            {/* Navigation Tabs (Centered visually) */}
            <nav className="hidden md:flex space-x-6 lg:space-x-8" id="desktop-nav">
              {[
                { id: 'commentary', label: 'Commentary' },
                { id: 'media', label: 'Library' },
                { id: 'results', label: 'Student evaluation' },
                { id: 'quiz', label: 'Quiz' },
                { id: 'announcements', label: 'Announcements' }
              ].map(tab => (
                <button
                  key={tab.id}
                  id={`tab-btn-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`text-[10.5px] font-bold uppercase tracking-widest hover:text-[#b87333] transition-all cursor-pointer relative py-1 ${
                    activeTab === tab.id
                      ? 'text-white'
                      : 'text-[#ded9cf]/70'
                  }`}
                >
                  {tab.label}
                  {activeTab === tab.id && (
                    <span className="absolute bottom-[-4px] left-0 right-0 h-[2px] bg-[#b87333]" />
                  )}
                </button>
              ))}
            </nav>

            {/* Right Side System Badges & Authorized Administrative Actions */}
            <div className="flex items-center space-x-3" id="header-right-actions">

              {/* Database Sync Status Badge (Only shown to Admin) */}
              {currentUser?.role === 'admin' && (
                <div 
                  id="db-status-badge"
                  className={`flex items-center space-x-1.5 px-2.5 py-1 text-[8.5px] uppercase font-mono font-bold tracking-wider rounded-sm ${
                    simulated 
                      ? 'bg-[#121211]/80 text-[#9f9f8c] border border-white/10' 
                      : 'bg-[#b87333]/15 text-[#b87333] border border-[#b87333]/30'
                  }`}
                  title={simulated ? "Operating in local simulation mode" : "Connected to Live Cloud Database"}
                >
                  {simulated ? (
                    <>
                      <CloudOff className="h-2.5 w-2.5 text-[#9f9f8c]" />
                      <span>Simulator</span>
                    </>
                  ) : (
                    <>
                      <Cloud className="h-2.5 w-2.5 text-[#b87333] animate-pulse" />
                      <span>Cloud Live</span>
                    </>
                  )}
                </div>
              )}

              {/* Backup & Migrate option for Admin */}
              {currentUser?.role === 'admin' && (
                <button
                  onClick={() => {
                    setShowMigrateModal(true);
                    setMigrateStatus({ type: 'idle', message: '' });
                  }}
                  id="btn-migrate-data"
                  className="flex items-center space-x-1.5 px-2.5 py-1.5 bg-[#b87333]/15 border border-[#b87333]/30 text-[#b87333] hover:bg-[#b87333] hover:text-white hover:border-[#b87333]/40 text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer rounded-sm"
                  title="Export database or restore a backup file to migrate Firestore instances"
                >
                  <Database className="h-3 w-3" />
                  <span className="hidden sm:inline">Backup & Migrate</span>
                  <span className="sm:hidden">Backup</span>
                </button>
              )}

              {/* Simulated Role Switching Panel for testing */}
              {currentUser && (
                <button
                  onClick={toggleSimulatedRole}
                  id="toggle-sim-role"
                  className="hidden lg:flex items-center space-x-1.5 px-2.5 py-1.5 bg-[#121211] border border-[#b87333]/20 text-[#ded9cf] text-[9px] font-bold uppercase tracking-wider hover:bg-[#b87333] hover:text-white hover:border-[#b87333]/40 transition-all cursor-pointer rounded-sm"
                  title="Toggle between Student and Administrator view"
                >
                  <Shield className="h-3 w-3 text-[#b87333]" />
                  <span>View: {currentUser.role === 'admin' ? 'Admin' : 'Student'}</span>
                </button>
              )}

              {/* Current user authorization profile status */}
              {currentUser && (
                <div className="flex items-center space-x-3" id="user-profile-badge">
                  <div className="text-right hidden sm:block">
                    <p className="text-[9.5px] font-bold uppercase tracking-widest text-white leading-none">{currentUser.name}</p>
                    <p className="text-[8.5px] text-[#ded9cf]/50 font-mono mt-1 leading-none">{currentUser.email}</p>
                  </div>
                  
                  <button
                    onClick={handleLogout}
                    id="btn-logout"
                    className="text-[9px] font-bold uppercase tracking-widest border border-white/15 px-2.5 py-1.5 hover:bg-white hover:text-[#1a1a1a] text-[#ded9cf] transition-all cursor-pointer flex items-center space-x-1 rounded-sm"
                    title="Sign Out"
                  >
                    <LogOut className="h-3 w-3" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>

      {/* Database Migration Portal Modal Overlay */}
      {showMigrateModal && (
        <div className="fixed inset-0 bg-[#1a1a1a]/80 flex items-center justify-center z-[100] backdrop-blur-sm p-4">
          <div className="bg-[#fcfaf7] border border-[#1a1a1a]/10 max-w-lg w-full shadow-2xl relative overflow-hidden flex flex-col">
            {/* Top color border ornament */}
            <div className="h-[4px] bg-gradient-to-r from-[#b87333]/30 via-[#b87333] to-[#b87333]/30"></div>
            
            <div className="p-6 overflow-y-auto max-h-[85vh]">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-serif text-2xl font-bold italic tracking-tighter text-[#1a1a1a] mb-1">Database Migration Portal</h3>
                  <p className="text-[10px] font-mono tracking-wider text-[#5a5a40] uppercase font-bold">Cloud Migration & Offsite Backups</p>
                </div>
                <button 
                  onClick={() => setShowMigrateModal(false)}
                  className="text-stone-400 hover:text-stone-700 font-bold text-lg font-mono px-2"
                >
                  ✕
                </button>
              </div>

              <div className="bg-white border border-[#b87333]/20 p-4 mb-6 rounded-xs">
                <p className="text-xs text-[#1a1a1a] leading-relaxed">
                  This administration portal helps you migrate all data from <strong className="text-[#b87333]">El-Bethel Bible Study</strong> safely. 
                  You can download your entire current database (commentaries, videos, bulletin boards, and quiz metrics) to a single portable JSON backup file, 
                  then upload it directly into your manually provisioned Firebase Firestore project config.
                </p>
              </div>

              {/* Status Message Display */}
              {migrateStatus.type !== 'idle' && (
                <div className={`p-3.5 mb-6 text-xs flex items-start space-x-2 border rounded-xs ${
                  migrateStatus.type === 'success' 
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200/60' 
                    : 'bg-rose-50 text-rose-800 border-rose-200/60'
                }`}>
                  {migrateStatus.type === 'success' ? (
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5 animate-bounce" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 font-sans">{migrateStatus.message}</div>
                </div>
              )}

              <div className="space-y-6">
                
                {/* Section 1: Export Data */}
                <div className="border border-stone-200/65 bg-white p-4">
                  <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-[#1a1a1a] mb-1.5 flex items-center">
                    <Download className="h-3.5 w-3.5 text-[#b87333] mr-1.5" />
                    Step 1: Save Offsite Backup (Export JSON)
                  </h4>
                  <p className="text-[11px] text-[#5a5a40] mb-3.5 leading-relaxed">
                    Downloads a secure `.json` database snapshot containing all commentaries, sermons, student grades and announcements.
                  </p>
                  <button
                    onClick={handleExportBackup}
                    disabled={isProcessing}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 bg-[#1a1a1a] hover:bg-[#b87333] text-white text-[10.5px] font-bold uppercase tracking-widest transition-colors duration-300 disabled:opacity-45 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>{isProcessing ? "Processing Backup..." : "Export Full Database JSON"}</span>
                  </button>
                </div>

                {/* Section 2: Import Data */}
                <div className="border border-stone-200/65 bg-white p-4">
                  <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-[#1a1a1a] mb-1.5 flex items-center">
                    <Upload className="h-3.5 w-3.5 text-[#b87333] mr-1.5" />
                    Step 2: Load / Restore Backup (Import JSON)
                  </h4>
                  <p className="text-[11px] text-[#5a5a40] mb-3.5 leading-relaxed">
                    Restore database data from your saved backup file. This will merge backup records directly into whichever active database storage is connected (Simulation Mode or live Cloud Firestore).
                  </p>
                  
                  <label className="block w-full">
                    <span className="sr-only">Choose backup file</span>
                    <div className="border border-dashed border-stone-300 hover:border-[#b87333] transition-colors p-4 flex flex-col items-center justify-center text-center cursor-pointer bg-[#fcfaf7]">
                      <Upload className="h-6 w-6 text-[#b87333]/70 mb-1.5 animate-pulse" />
                      <span className="text-[11.5px] font-bold text-[#1a1a1a] uppercase tracking-wider">Select Backup File</span>
                      <span className="text-[9.5px] text-[#5a5a40] mt-0.5">Click to browse your computer</span>
                    </div>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportBackup}
                      disabled={isProcessing}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Section 3: Target Environment Switch */}
                <div className="border border-[#b87333]/30 bg-[#b87333]/5 p-4 rounded-xs">
                  <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-[#1a1a1a] mb-1.5 flex items-center">
                    <Database className="h-3.5 w-3.5 text-[#b87333] mr-1.5" />
                    Bypass Iframe & Target Storage Environment
                  </h4>
                  <p className="text-[11px] text-[#5a5a40] mb-3 leading-relaxed">
                    Currently connected to: <strong className="text-[#b87333]">{simulated ? "Local Sandbox Simulator" : "Live Cloud Firestore"}</strong>
                  </p>
                  <button
                    onClick={() => {
                      const currentlyForced = localStorage.getItem('bible_study_force_simulation') === 'true';
                      if (currentlyForced) {
                        localStorage.removeItem('bible_study_force_simulation');
                      } else {
                        localStorage.setItem('bible_study_force_simulation', 'true');
                      }
                      window.location.reload();
                    }}
                    className="w-full flex items-center justify-center space-x-2 py-2 border border-[#b87333]/40 bg-[#fcfaf7] hover:bg-[#b87333]/10 text-[#b87333] text-[9.5px] font-bold uppercase tracking-wider transition-colors duration-200 cursor-pointer"
                  >
                    <span>{simulated ? "Switch to Live Cloud Firestore" : "Switch to Local Sandbox Simulator"}</span>
                  </button>
                </div>

                {/* Migration instructions context */}
                <div className="border-t border-stone-200 pt-4">
                  <h5 className="text-[9.5px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">How to complete your migration:</h5>
                  <ol className="text-[10px] text-stone-500 list-decimal pl-4 space-y-1 leading-relaxed">
                    <li>Log in as admin (Simulation Mode) and click <strong>"Export Full Database JSON"</strong> above to download your data file.</li>
                    <li>Create your brand new manual project in the Firebase Console.</li>
                    <li>Add your manual Firebase Config variables on Vercel as environment variables (prefixed with <code className="font-mono text-[9px] text-[#b87333] font-bold">VITE_FIREBASE_</code>).</li>
                    <li>Launch your app via Vercel, log in with your administrative account, open this Portal, and select your backup file to instantly populate your new manual live Firebase database!</li>
                  </ol>
                </div>

              </div>

              <div className="mt-8 pt-4 border-t border-stone-200 flex justify-end">
                <button
                  onClick={() => setShowMigrateModal(false)}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer"
                >
                  Close Portal
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </header>
  );
}

```


---

### <a id="srccomponentsmedialibrarytsx"></a>src/components/MediaLibrary.tsx

```typescript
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
      setResources(list);
      if (list.length > 0 && !selectedMedia) {
        setSelectedMedia(list[0]);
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

  const filteredResources = resources.filter(res => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'youtube') return res.type === 'youtube';
    if (activeFilter === 'image') return res.type === 'local_image';
    if (activeFilter === 'video') return res.type === 'local_video';
    if (activeFilter === 'document') return res.type === 'document';
    return true;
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
                  <PlayCircle className="h-16 w-16 text-[#b87333]/80 animate-pulse mb-3" />
                  <p className="text-[#f5f5f0] text-sm font-bold uppercase tracking-wider">Simulated Video Stream Interface</p>
                  <p className="text-stone-400 text-xs mt-1 font-mono">{selectedMedia.url}</p>
                </div>
              )}
            </div>

            {/* Media Metadata info */}
            <div className="flex-1 flex flex-col justify-between" id="media-meta-card">
              <div>
                <div className="flex items-center justify-between mb-3 border-b border-[#1a1a1a]/10 pb-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#b87333]">
                    {selectedMedia.type === 'youtube' ? 'Video Class' : selectedMedia.type === 'local_image' ? 'Diagram / Map' : 'Support Document'}
                  </span>
                  
                  <span className="text-[9px] text-[#5a5a40]/90 font-mono font-bold uppercase flex items-center space-x-1">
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
            <Film className="h-10 w-10 text-[#b87333]/80 mb-3" />
            <h3 className="font-serif italic text-lg text-[#1a1a1a]">No Media Selected</h3>
            <p className="text-xs font-serif text-[#5a5a40] max-w-sm mt-1">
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
              <Shield className="h-3 w-3 text-[#b87333]" />
              <span>New Syllabus Asset</span>
            </h4>

            <div>
              <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Asset Title</label>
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
                <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Category Class</label>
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
                <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Media URL</label>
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
              <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Description</label>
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
                className="px-3.5 py-1.5 bg-[#1a1a1a] text-white hover:bg-[#b87333] transition-all text-[10px] font-bold uppercase tracking-widest cursor-pointer"
              >
                Add Asset
              </button>
            </div>
          </form>
        ) : null}

        {/* Media Type Taxonomy Selector */}
        <div className="flex flex-wrap gap-1.5 mb-6 pb-4 border-b border-[#1a1a1a]/10" id="syllabus-media-filters">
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
                  ? 'bg-[#1a1a1a] text-[#fcfaf7]'
                  : 'bg-[#f5f5f0] text-[#1a1a1a]/60 hover:bg-stone-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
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
                    ? 'bg-[#f5f5f0] border-l-4 border-l-[#b87333] border-t-[#1a1a1a]/10 border-b-[#1a1a1a]/10 border-r-[#1a1a1a]/10'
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
                        <p className="text-[8px] text-[#5a5a40] mt-1 font-bold uppercase tracking-wider">{res.type === 'youtube' ? 'Video Lesson' : res.type.replace('local_', '')}</p>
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

```


---

### <a id="srccomponentsofflinetestmanagertsx"></a>src/components/OfflineTestManager.tsx

```typescript
import React, { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { OfflineTestSet, OfflineStudentResult } from '../types';
import { getOfflineTestSets, saveOfflineTestSet, removeOfflineTestSet, getOfflineStudentResults, saveOfflineStudentResult, removeOfflineStudentResult } from '../firebase';
import { Trash2, Edit2, Save, X, Plus, Upload, CheckCircle2 } from 'lucide-react';

export default function OfflineTestManager() {
  const [testSets, setTestSets] = useState<OfflineTestSet[]>([]);
  const [selectedTestSetId, setSelectedTestSetId] = useState<string>('');
  const [results, setResults] = useState<OfflineStudentResult[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [isCreatingTestSet, setIsCreatingTestSet] = useState(false);
  const [editingTestSetId, setEditingTestSetId] = useState<string | null>(null);
  
  const [newTestTitle, setNewTestTitle] = useState('');
  const [newTestQuestions, setNewTestQuestions] = useState('');
  const [newTestAnswerKey, setNewTestAnswerKey] = useState('');

  const [editingResultId, setEditingResultId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});

  useEffect(() => {
    fetchTestSets();
  }, []);

  useEffect(() => {
    if (selectedTestSetId) {
      fetchResults(selectedTestSetId);
    } else {
      setResults([]);
    }
  }, [selectedTestSetId]);

  const fetchTestSets = async () => {
    const data = await getOfflineTestSets();
    setTestSets(data);
  };

  const fetchResults = async (testSetId: string) => {
    const data = await getOfflineStudentResults(testSetId);
    setResults(data);
  };

  const parseTextOptions = (rawText: string) => {
    const lines = rawText.split('\n').map(l => l.trim()).filter(l => l);
    const parsed: Record<number, string> = {};
    for (const line of lines) {
      const match = line.match(/^(?:###\s*)?(?:Q)?(\d+)[\-\.\)\s]+(.+)$/i);
      if (match) {
         // Ignore lines that just look like options if they somehow match, though starting with letter won't match \d+
         parsed[parseInt(match[1])] = match[2];
      }
    }
    return parsed;
  };

  const calculateScore = (answers: Record<string, string>, internals: Record<string, number>, testSet: OfflineTestSet) => {
    let offlineScore = 0;
    testSet.questions.forEach((q: any, idx) => {
       const qKey = `Q${q.qNum || (idx + 1)}`;
       const ans = answers[qKey]?.toUpperCase();
       if (ans) {
         const correctAnswers = q.correctAnswer.split('/').map((s: string) => s.trim());
         if (correctAnswers.includes(ans)) {
           offlineScore++;
         }
       }
    });

    const internalsTotal = Object.values(internals).reduce((sum, val) => sum + (val || 0), 0);
    return { offlineScore, totalScore: offlineScore + internalsTotal };
  };

  const handleCreateTestSet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestTitle.trim()) return alert("Title is required");
    
    // Parse Questions
    const questionsMatch = newTestQuestions.match(/###\s*(\d+)\.[\s\S]*?(?=(?:###\s*\d+\.|$))/gi);
    const parsedQuestions: any[] = [];
    
    if (questionsMatch) {
      questionsMatch.forEach(qm => {
        const lines = qm.split('\n').map(l => l.trim()).filter(l => l);
        const numMatch = lines[0].match(/###\s*(\d+)\./i);
        if (!numMatch) return;
        const number = parseInt(numMatch[1]);
        const text = lines[0].replace(/###\s*\d+\.\s*/i, '').trim();
        const aMatch = lines.find(l => l.toUpperCase().startsWith('A)'));
        const bMatch = lines.find(l => l.toUpperCase().startsWith('B)'));
        const cMatch = lines.find(l => l.toUpperCase().startsWith('C)'));
        const dMatch = lines.find(l => l.toUpperCase().startsWith('D)'));
        
        parsedQuestions[number] = {
          text,
          options: {
            A: aMatch ? aMatch.substring(2).trim() : '',
            B: bMatch ? bMatch.substring(2).trim() : '',
            C: cMatch ? cMatch.substring(2).trim() : '',
            D: dMatch ? dMatch.substring(2).trim() : '',
          }
        };
      });
    } else {
      // Fallback for simple line-by-line parsing if the strict format isn't used
      const lines = newTestQuestions.split('\n').map(l => l.trim()).filter(l => l);
      for (const line of lines) {
        const match = line.match(/^(?:###\s*)?(?:Q)?(\d+)[\-\.\)\s]+(.+)$/i);
        if (match) {
           parsedQuestions[parseInt(match[1])] = { text: match[2] };
        }
      }
    }

    const parsedAnswers = parseTextOptions(newTestAnswerKey);

    const questions: any[] = [];
    
    // Support up to 100 questions, based on whatever is provided
    for (let i = 1; i <= 150; i++) {
       const qObj = parsedQuestions[i];
       const aText = parsedAnswers[i];
       if (qObj && aText) {
         questions.push({ 
           qNum: i,
           text: qObj.text, 
           options: qObj.options,
           correctAnswer: aText.toUpperCase() 
         });
       }
    }

    if (questions.length === 0) {
      return alert("Could not parse any questions/answers. Please ensure format is like '1. text' or '1-A'.");
    }

    setLoading(true);
    const newTestSet: OfflineTestSet = {
      id: editingTestSetId || Date.now().toString(),
      title: newTestTitle.trim(),
      questions,
      createdAt: editingTestSetId ? (testSets.find(t => t.id === editingTestSetId)?.createdAt || new Date().toISOString()) : new Date().toISOString()
    };

    await saveOfflineTestSet(newTestSet);
    
    if (editingTestSetId) {
      const existingResults = await getOfflineStudentResults(newTestSet.id);
      for (const r of existingResults) {
        const { offlineScore, totalScore } = calculateScore(r.answers || (r as any).offlineAnswers || {}, r.internals || {}, newTestSet);
        r.offlineScore = offlineScore;
        r.totalScore = totalScore;
        await saveOfflineStudentResult(r);
      }
      await fetchResults(newTestSet.id);
    }
    
    await fetchTestSets();
    setIsCreatingTestSet(false);
    setEditingTestSetId(null);
    setNewTestTitle('');
    setNewTestQuestions('');
    setNewTestAnswerKey('');
    setSelectedTestSetId(newTestSet.id);
    setLoading(false);
  };

  const handleDeleteTestSet = async (id: string) => {
    if (!confirm("Are you sure you want to delete this test set and all its results?")) return;
    setLoading(true);
    await removeOfflineTestSet(id);
    const testResults = await getOfflineStudentResults(id);
    for (const r of testResults) {
      await removeOfflineStudentResult(r.id);
    }
    if (selectedTestSetId === id) setSelectedTestSetId('');
    await fetchTestSets();
    setLoading(false);
  };

  const handleEditTestSet = (id: string) => {
    const testSet = testSets.find(t => t.id === id);
    if (!testSet) return;
    
    setNewTestTitle(testSet.title);
    
    const qText = testSet.questions.map((q: any) => {
      let str = `### ${q.qNum || ''}. ${q.text}\n\n`;
      if (q.options && (q.options.A || q.options.B || q.options.C || q.options.D)) {
         if (q.options.A) str += `A) ${q.options.A}\n`;
         if (q.options.B) str += `B) ${q.options.B}\n`;
         if (q.options.C) str += `C) ${q.options.C}\n`;
         if (q.options.D) str += `D) ${q.options.D}\n`;
      }
      return str.trim();
    }).join('\n\n');
    
    setNewTestQuestions(qText);
    
    const aText = testSet.questions.map((q: any) => `${q.qNum || ''}-${q.correctAnswer}`).join('\n');
    setNewTestAnswerKey(aText);
    
    setEditingTestSetId(id);
    setIsCreatingTestSet(true);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!selectedTestSetId) {
      alert("Please select a Test Set first.");
      return;
    }

    const testSet = testSets.find(t => t.id === selectedTestSetId);
    if (!testSet) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (parsedFile) => {
        setLoading(true);
        let count = 0;
        for (const row of parsedFile.data as any[]) {
          const regNo = row['Reg. No.'] || row['registrationNumber'] || row['Reg No'] || row['id'];
          const name = row['Name'] || row['name'] || row['Student Name'];
          if (!regNo) continue;

          let internals: Record<string, number> = {};
          let answers: Record<string, string> = {};
          
          Object.keys(row).forEach(key => {
            const val = (row[key] || '').toString().trim();
            if (key.toLowerCase().startsWith('internal') || key.toLowerCase().startsWith('quiz')) {
              const numVal = parseFloat(val.split('/')[0]);
              if (!isNaN(numVal)) internals[key] = numVal;
            } else if (key.match(/^Q\d+$/i)) {
              answers[key.toUpperCase()] = val.toUpperCase();
            }
          });

          let offlineScore = 0;
          testSet.questions.forEach((q: any, idx) => {
             const qKey = `Q${q.qNum || (idx + 1)}`;
             const ans = answers[qKey]?.toUpperCase();
             if (ans) {
               const correctAnswers = q.correctAnswer.split('/').map((s: string) => s.trim());
               if (correctAnswers.includes(ans)) {
                 offlineScore++;
               }
             }
          });
          const internalsTotal = Object.values(internals).reduce((sum, val) => sum + (val || 0), 0);

          const result: OfflineStudentResult = {
            id: `${selectedTestSetId}_${regNo}`,
            testSetId: selectedTestSetId,
            registrationNumber: regNo,
            name: name || 'Unknown',
            internals,
            answers,
            offlineScore,
            totalScore: offlineScore + internalsTotal,
          };

          await saveOfflineStudentResult(result);
          count++;
        }
        await fetchResults(selectedTestSetId);
        setLoading(false);
        alert(`Successfully imported ${count} student results!`);
      }
    });
  };

  const handleDeleteResult = async (id: string) => {
    if (!confirm("Delete this student's result?")) return;
    setLoading(true);
    await removeOfflineStudentResult(id);
    await fetchResults(selectedTestSetId);
    setLoading(false);
  };

  const startEditing = (res: OfflineStudentResult) => {
    setEditingResultId(res.id);
    setEditForm({ ...res });
  };

  const handleSaveEdit = async () => {
    if (!editForm || !selectedTestSetId) return;
    setLoading(true);
    
    const testSet = testSets.find(t => t.id === selectedTestSetId);
    if (!testSet) {
       setLoading(false);
       return;
    }

    const { offlineScore, totalScore } = calculateScore(editForm.answers, editForm.internals, testSet);
    const updatedResult = { ...editForm, offlineScore, totalScore };

    await saveOfflineStudentResult(updatedResult);
    await fetchResults(selectedTestSetId);
    setEditingResultId(null);
    setLoading(false);
  };

  return (
    <div className="w-full space-y-6">
       <div className="flex justify-between items-center mb-6">
         <h2 className="text-xl font-serif font-bold text-[#1a1a1a]">Offline Test Manager</h2>
         <button
           onClick={() => {
             if (isCreatingTestSet) {
                setIsCreatingTestSet(false);
                setEditingTestSetId(null);
                setNewTestTitle('');
                setNewTestQuestions('');
                setNewTestAnswerKey('');
             } else {
                setIsCreatingTestSet(true);
             }
           }}
           className="px-4 py-2 bg-[#1a1a1a] text-white text-xs font-bold uppercase tracking-wider flex items-center space-x-2"
         >
           {isCreatingTestSet ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
           <span>{isCreatingTestSet ? 'Cancel' : 'Create New Test Set'}</span>
         </button>
       </div>

       {isCreatingTestSet && (
         <div className="bg-white border border-[#1a1a1a]/10 p-6">
           <h3 className="font-serif italic font-bold text-lg mb-4 text-[#b87333]">{editingTestSetId ? 'Edit Offline Test Set' : 'Create New Offline Test Set'}</h3>
           <form onSubmit={handleCreateTestSet} className="space-y-4">
             <div>
               <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Test Title</label>
               <input
                 type="text"
                 required
                 value={newTestTitle}
                 onChange={e => setNewTestTitle(e.target.value)}
                 className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-sm focus:outline-none focus:border-[#b87333]"
                 placeholder="e.g. Grand Finale Exam 2024"
               />
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                 <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Questions (Format: 1. Text)</label>
                 <textarea
                   required
                   value={newTestQuestions}
                   onChange={e => setNewTestQuestions(e.target.value)}
                   className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-sm focus:outline-none focus:border-[#b87333] h-48 font-mono text-xs"
                   placeholder={`### 1. Question text?

A) Option 1
B) Option 2
C) Option 3
D) Option 4`}
                 />
               </div>
               <div>
                 <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-1">Answer Key (Format: 1-A)</label>
                 <textarea
                   required
                   value={newTestAnswerKey}
                   onChange={e => setNewTestAnswerKey(e.target.value)}
                   className="w-full px-3 py-2 border border-[#1a1a1a]/10 text-sm focus:outline-none focus:border-[#b87333] h-48 font-mono text-xs"
                   placeholder={`1-A
2-B
3-C`}
                 />
               </div>
             </div>
             <button
               type="submit"
               disabled={loading}
               className="w-full py-3 bg-[#b87333] hover:bg-[#a06020] text-white text-xs font-bold uppercase tracking-widest transition-colors"
             >
               {loading ? 'Saving...' : 'Save Test Set'}
             </button>
           </form>
         </div>
       )}

       <div className="bg-[#f5f5f0] border border-[#1a1a1a]/10 p-6 flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold uppercase text-[#5a5a40] mb-2">Select Test Set</label>
            <select
              value={selectedTestSetId}
              onChange={e => setSelectedTestSetId(e.target.value)}
              className="w-full px-4 py-2 border border-[#1a1a1a]/10 bg-white text-sm focus:outline-none focus:border-[#b87333]"
            >
              <option value="">-- Choose Test Set --</option>
              {testSets.map(t => (
                <option key={t.id} value={t.id}>{t.title} ({t.questions?.length || 0} Questions)</option>
              ))}
            </select>
          </div>
          {selectedTestSetId && (
            <div className="flex space-x-2">
              <label className="cursor-pointer px-4 py-2 bg-white border border-[#1a1a1a]/10 hover:border-[#b87333] text-[#1a1a1a] text-xs font-bold uppercase tracking-wider flex items-center space-x-2 transition-colors">
                <Upload className="h-4 w-4 text-[#b87333]" />
                <span>Import CSV</span>
                <input type="file" accept=".csv" className="hidden" onChange={handleImportCSV} disabled={loading} />
              </label>
              <button
                onClick={() => handleEditTestSet(selectedTestSetId)}
                className="px-4 py-2 bg-white text-[#1a1a1a] text-xs font-bold uppercase tracking-wider flex items-center space-x-2 border border-[#1a1a1a]/10 hover:border-[#b87333]"
              >
                <Edit2 className="h-4 w-4" />
                <span>Edit Test</span>
              </button>
              <button
                onClick={() => handleDeleteTestSet(selectedTestSetId)}
                className="px-4 py-2 bg-[#fbf0f0] text-[#8a2020] text-xs font-bold uppercase tracking-wider flex items-center space-x-2 border border-[#e8baba] hover:bg-[#f5e0e0]"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete Test</span>
              </button>
            </div>
          )}
       </div>

       {selectedTestSetId && results.length > 0 && (
         <div className="bg-white border border-[#1a1a1a]/10 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-[#f5f5f0] border-b border-[#1a1a1a]/10 text-[10px] font-bold uppercase tracking-widest text-[#5a5a40]">
                   <th className="p-3">Reg No.</th>
                   <th className="p-3">Name</th>
                   <th className="p-3">Internals</th>
                   <th className="p-3">Q1-Q{testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100} Score</th>
                   <th className="p-3">Total Score</th>
                   <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1a]/5">
                 {results.map(res => {
                    const isEditing = editingResultId === res.id;
                    return (
                      <tr key={res.id} className="hover:bg-[#f5f5f0]/50 text-sm">
                         <td className="p-3 font-mono text-[#1a1a1a]">{res.registrationNumber}</td>
                         <td className="p-3 font-serif italic text-[#1a1a1a] font-bold">{res.name}</td>
                         <td className="p-3 font-mono text-xs text-[#5a5a40]">
                           {isEditing ? (
                              <div className="space-y-1">
                                {Object.entries(editForm.internals).map(([k, v]) => (
                                  <div key={k} className="flex items-center space-x-2">
                                    <span className="w-20 truncate">{k}</span>
                                    <input 
                                      type="number" 
                                      value={v as number} 
                                      onChange={e => setEditForm({...editForm, internals: {...editForm.internals, [k]: parseFloat(e.target.value) || 0}})}
                                      className="w-16 border px-1"
                                    />
                                  </div>
                                ))}
                              </div>
                           ) : (
                              Object.entries(res.internals || {}).map(([k, v]) => (
                                <div key={k}>{k}: {v as number}</div>
                              ))
                           )}
                         </td>
                         <td className="p-3">
                            <span className="font-bold text-[#b87333]">{res.offlineScore}</span> / {testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100}
                            {isEditing && (
                              <div className="mt-2 p-2 bg-[#f5f5f0] border border-[#1a1a1a]/10 max-h-32 overflow-y-auto font-mono text-[10px]">
                                {Object.entries(editForm.answers).sort((a,b)=>parseInt(a[0].replace('Q',''))-parseInt(b[0].replace('Q',''))).map(([q, ans]) => (
                                   <div key={q} className="flex items-center justify-between mb-1">
                                     <span>{q}</span>
                                     <input 
                                       type="text" 
                                       value={ans as string} 
                                       onChange={e => setEditForm({...editForm, answers: {...editForm.answers, [q]: e.target.value.toUpperCase()}})}
                                       className="w-10 border text-center uppercase"
                                       maxLength={1}
                                     />
                                   </div>
                                ))}
                              </div>
                            )}
                         </td>
                         <td className="p-3 text-lg font-serif font-black">
                           {res.totalScore}
                           <span className="text-xs text-[#5a5a40] font-sans ml-1 opacity-70 font-normal">/ {(testSets.find(t=>t.id===selectedTestSetId)?.questions.length || 100) + (res.internals ? Object.keys(res.internals).length * 50 : 0)}</span>
                         </td>
                         <td className="p-3 text-right">
                           {isEditing ? (
                             <div className="flex justify-end space-x-2">
                               <button onClick={handleSaveEdit} className="p-1.5 text-white bg-[#2d6b2a] hover:bg-[#1f4a1d]" title="Save"><CheckCircle2 className="h-4 w-4" /></button>
                               <button onClick={() => setEditingResultId(null)} className="p-1.5 text-white bg-[#5a5a40]" title="Cancel"><X className="h-4 w-4" /></button>
                             </div>
                           ) : (
                             <div className="flex justify-end space-x-2">
                               <button onClick={() => startEditing(res)} className="p-1.5 text-[#5a5a40] hover:bg-[#e0e0d5]" title="Edit"><Edit2 className="h-4 w-4" /></button>
                               <button onClick={() => handleDeleteResult(res.id)} className="p-1.5 text-[#8a2020] hover:bg-[#fbf0f0]" title="Delete"><Trash2 className="h-4 w-4" /></button>
                             </div>
                           )}
                         </td>
                      </tr>
                    )
                 })}
              </tbody>
            </table>
         </div>
       )}
    </div>
  )
}

```


---

### <a id="srccomponentsquizenginetsx"></a>src/components/QuizEngine.tsx

```typescript
import React, { useState, useEffect, useRef } from 'react';
import { 
  getQuizDefinitions, saveQuizDefinition, deleteQuizDefinition, getQuizAttempt, saveQuizAttempt, 
  SimulatedUserState, deleteQuizAttempt,
  getAllQuizAttempts, getQuizBannerSettings, saveQuizBannerSettings, getAllHelplineRequests
 } from '../firebase';
import { QuizDefinition, QuizAttempt, QuizBannerSettings, HelplineRequest } from '../types';
import ForgotRegistration from './ForgotRegistration';
import { 
  Play, StopCircle, Clock, CheckCircle, CheckCircle2, ChevronLeft, ChevronRight, Save, Key, AlertTriangle, User, Users, Database, BookOpen,
  Edit, Trash2, Plus, X, Trash, RefreshCw, Globe
} from 'lucide-react';
import { STUDENTS_A, STUDENTS_B } from '../data/quizData';

const getDynamicScore = (attempt: QuizAttempt, quiz: QuizDefinition) => {
  if (!attempt || !attempt.answers || !quiz || !quiz.questions) return 0;
  let corr = 0;
  quiz.questions.forEach((q, idx) => {
    if (attempt.answers[idx] === q.correctAnswer) corr++;
  });
  return corr;
};

export default function QuizEngine({ currentUser }: { currentUser: SimulatedUserState | null }) {
  const [quizzes, setQuizzes] = useState<QuizDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState<QuizDefinition | null>(null);
  
  // Registration
  const [quizRegNums, setQuizRegNums] = useState<Record<string, string>>({});
  
  // Admin Leaderboard states
  const [adminLeaderboardQuiz, setAdminLeaderboardQuiz] = useState<QuizDefinition | null>(null);
  const [adminLeaderboardAttempts, setAdminLeaderboardAttempts] = useState<QuizAttempt[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  
  // Attempt handling
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);

  // Admin New Quiz
  const [isAddingQuiz, setIsAddingQuiz] = useState(false);
  const [newQuizRawText, setNewQuizRawText] = useState('');
  const [newQuizRawKeys, setNewQuizRawKeys] = useState('');
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizDuration, setNewQuizDuration] = useState('120');
  const [newQuizNoOfQuestions, setNewQuizNoOfQuestions] = useState('');
  const [newQuizShowSeconds, setNewQuizShowSeconds] = useState(false);
  const [newQuizShowDurationInPortal, setNewQuizShowDurationInPortal] = useState(false);
  const [newQuizShowTimer, setNewQuizShowTimer] = useState(true);
  const [newQuizShowTimerHrs, setNewQuizShowTimerHrs] = useState(true);
  const [newQuizShowTimerMins, setNewQuizShowTimerMins] = useState(true);
  const [newQuizShowTimerSecs, setNewQuizShowTimerSecs] = useState(false);
  const [newQuizHasNoTimeLimit, setNewQuizHasNoTimeLimit] = useState(false);
  const [newQuizIsOffline, setNewQuizIsOffline] = useState(false);
  const [newQuizResultsReleased, setNewQuizResultsReleased] = useState(false);

  // Admin Edit Quiz
  const [editingQuiz, setEditingQuiz] = useState<QuizDefinition | null>(null);
  const [editingQuizSelectIndex, setEditingQuizSelectIndex] = useState(0);
  const [overrideStudentId, setOverrideStudentId] = useState("");
  const [overrideMode, setOverrideMode] = useState("unlimited");
  const [overrideDuration, setOverrideDuration] = useState("120");
  const [overrideCanAccessAfterStop, setOverrideCanAccessAfterStop] = useState(false);
  const [overrideLanguage, setOverrideLanguage] = useState<'default' | 'ml'>('default');
  const [bulkMalayalamText, setBulkMalayalamText] = useState("");
  const [showMlFields, setShowMlFields] = useState(false);

  // Admin Banner Settings
  const [bannerSettings, setBannerSettings] = useState<QuizBannerSettings>({ enabled: false, titleEn: '', titleTa: '' });
  const [isEditingBanner, setIsEditingBanner] = useState(false);
  const [helplineLogs, setHelplineLogs] = useState<HelplineRequest[]>([]);
  const [loadingHelpline, setLoadingHelpline] = useState(false);

  // Quiz Start Flow
  const [showRegInputFor, setShowRegInputFor] = useState<string | null>(null);

  // Quiz Logs Flow
  const [viewingLogsForQuiz, setViewingLogsForQuiz] = useState<QuizDefinition | null>(null);
  const [quizLogs, setQuizLogs] = useState<QuizAttempt[]>([]);
  const [loadingQuizLogs, setLoadingQuizLogs] = useState(false);
  const [logsSubTab, setLogsSubTab] = useState<'view' | 'upload_offline'>('view');
  const [offlineStudentId, setOfflineStudentId] = useState("");
  const [offlineAnswersRaw, setOfflineAnswersRaw] = useState("");
  const [offlineSubmitError, setOfflineSubmitError] = useState("");
  const [offlineSubmitSuccess, setOfflineSubmitSuccess] = useState("");
  const [showPendingStudents, setShowPendingStudents] = useState(false);

  useEffect(() => {
    loadQuizzes();
    loadBannerSettings();
  }, []);

  const loadQuizLogs = async (quiz: QuizDefinition) => {
    setViewingLogsForQuiz(quiz);
    setLoadingQuizLogs(true);
    try {
      const logs = await getAllQuizAttempts(quiz.id);
      setQuizLogs(logs);
    } catch (e) {
      console.warn("Failed loading quiz logs:", e);
    } finally {
      setLoadingQuizLogs(false);
    }
  };

  const handleUnlockAttempt = async (log: QuizAttempt) => {
    if (!viewingLogsForQuiz) return;
    const confirmUnlock = window.confirm(`Are you sure you want to unlock the attempt for ${log.studentName} (${log.registrationNumber})? This will let them resume the exam from where they left off.`);
    if (!confirmUnlock) return;

    try {
      const regUpper = String(log.registrationNumber).toUpperCase();
      const studentOverride = viewingLogsForQuiz.studentOverrides?.[regUpper];
      const isUnlimited = viewingLogsForQuiz.hasNoTimeLimit || studentOverride?.hasNoTimeLimit;
      const duration = isUnlimited ? 0 : (studentOverride?.durationMinutes ?? viewingLogsForQuiz.durationMinutes);
      
      const updated: QuizAttempt = {
        ...log,
        isCompleted: false,
        remainingSeconds: duration * 60,
        lastUpdatedAt: new Date().toISOString()
      };
      
      await saveQuizAttempt(updated);
      alert(`Attempt unlocked successfully for ${log.studentName}.`);
      await loadQuizLogs(viewingLogsForQuiz);
    } catch (err) {
      console.error("Failed to unlock attempt:", err);
      alert("Failed to unlock attempt.");
    }
  };

  const handleResetAttempt = async (log: QuizAttempt) => {
    if (!viewingLogsForQuiz) return;
    const confirmReset = window.confirm(`Are you sure you want to COMPLETELY RESET the attempt for ${log.studentName} (${log.registrationNumber})? This will delete all their current answers, and they will start the exam fresh.`);
    if (!confirmReset) return;

    if (currentUser?.role !== 'admin') {
      alert("Unauthorized: Administrator access required.");
      return;
    }

    const password = window.prompt("Security Check: Enter Password to perform Reset Fresh:");
    if (password !== "onemoment150905" && password !== "Onemoment150905") {
      alert("Unauthorized: Incorrect password. Reset cancelled.");
      return;
    }

    try {
      await deleteQuizAttempt(log.id);
      alert(`Attempt completely reset for ${log.studentName}.`);
      await loadQuizLogs(viewingLogsForQuiz);
    } catch (err) {
      console.error("Failed to reset attempt:", err);
      alert("Failed to reset attempt.");
    }
  };

  const handleForceSubmitAttempt = async (log: QuizAttempt) => {
    if (!viewingLogsForQuiz) return;
    const confirmForceSubmit = window.confirm(`Are you sure you want to force submit the active attempt for ${log.studentName} (${log.registrationNumber})?`);
    if (!confirmForceSubmit) return;

    try {
      let score = 0;
      const answers = log.answers || {};
      viewingLogsForQuiz.questions.forEach((q, idx) => {
        const ans = answers[idx];
        if (ans === q.correctAnswer) {
          score += 1;
        }
      });

      const finalAttempt: QuizAttempt = {
        ...log,
        isCompleted: true,
        score,
        totalMarks: viewingLogsForQuiz.questions.length,
        lastUpdatedAt: new Date().toISOString()
      };

      await saveQuizAttempt(finalAttempt);
      alert(`Exam successfully submitted for ${log.studentName}.`);
      await loadQuizLogs(viewingLogsForQuiz);
    } catch (err) {
      console.error("Failed to force submit attempt:", err);
      alert("Failed to force submit attempt.");
    }
  };

  useEffect(() => {
    if (isEditingBanner && currentUser?.role === 'admin') {
      loadHelplineLogs();
    }
  }, [isEditingBanner]);

  const loadHelplineLogs = async () => {
    setLoadingHelpline(true);
    try {
      const logs = await getAllHelplineRequests();
      setHelplineLogs(logs);
    } catch (e) {
      console.warn("Failed loading registration helpline logs:", e);
    } finally {
      setLoadingHelpline(false);
    }
  };

  const loadBannerSettings = async () => {
    const s = await getQuizBannerSettings();
    setBannerSettings(s);
  };

  const handleSaveBannerSettings = async () => {
    await saveQuizBannerSettings(bannerSettings);
    setIsEditingBanner(false);
    alert('Banner settings saved.');
  };

  const loadQuizzes = async () => {
    setLoading(true);
    const qs = await getQuizDefinitions();
    setQuizzes(qs);
    setLoading(false);
  };

  const parseQuizAdmin = async () => {
    const rawText = newQuizRawText;
    const rawKey = newQuizRawKeys;
    const questionsMatch = rawText.match(/### (\d+)\.\s(.*?)\n\nA\)\s(.*?)\nB\)\s(.*?)\nC\)\s(.*?)\nD\)\s(.*?)(?=\n\n###|$)/gs);
    const keyDict: Record<string, string> = {};
    rawKey.split('\n').forEach(line => {
      const p = line.split('-');
      if (p.length === 2) keyDict[p[0].trim()] = p[1].trim();
    });

    let questions: any[] = [];
    if (questionsMatch) {
      questionsMatch.forEach(qm => {
        const lines = qm.split('\n');
        const numMatch = lines[0].match(/### (\d+)\./);
        if (!numMatch) return;
        const number = numMatch[1];
        const text = lines[0].replace(/### \d+\.\s/, '').trim();
        const aMatch = lines.find(l => l.startsWith('A) '));
        const bMatch = lines.find(l => l.startsWith('B) '));
        const cMatch = lines.find(l => l.startsWith('C) '));
        const dMatch = lines.find(l => l.startsWith('D) '));
        
        questions.push({
          questionText: text,
          options: {
            A: aMatch ? aMatch.replace('A)', '').trim() : '',
            B: bMatch ? bMatch.replace('B)', '').trim() : '',
            C: cMatch ? cMatch.replace('C)', '').trim() : '',
            D: dMatch ? dMatch.replace('D)', '').trim() : '',
          },
          correctAnswer: keyDict[number] || 'A' // Default if missing
        });
      });
    }

    if (questions.length === 0) {
      alert("No questions matched. Please check your text format.");
      return;
    }

    // Slice to the requested number of questions if configured and valid
    const limit = parseInt(newQuizNoOfQuestions);
    if (!isNaN(limit) && limit > 0) {
      questions = questions.slice(0, limit);
    }

    const newQuiz: QuizDefinition = {
      id: `quiz-${Date.now()}`,
      title: newQuizTitle || 'Untitled Quiz',
      durationMinutes: newQuizHasNoTimeLimit ? 0 : (parseInt(newQuizDuration) || 120),
      createdAt: new Date().toISOString(),
      status: 'active',
      questions,
      showSeconds: newQuizShowSeconds,
      showDurationInPortal: newQuizShowDurationInPortal,
      showTimer: newQuizShowTimer,
      showTimerHrs: newQuizShowTimerHrs,
      showTimerMins: newQuizShowTimerMins,
      showTimerSecs: newQuizShowTimerSecs,
      hasNoTimeLimit: newQuizHasNoTimeLimit,
      isOffline: newQuizIsOffline,
      resultsReleased: newQuizResultsReleased
    };

    await saveQuizDefinition(newQuiz);
    setIsAddingQuiz(false);
    setNewQuizRawText('');
    setNewQuizRawKeys('');
    setNewQuizTitle('');
    setNewQuizNoOfQuestions('');
    setNewQuizShowSeconds(false);
    setNewQuizShowDurationInPortal(false);
    setNewQuizShowTimer(true);
    setNewQuizShowTimerHrs(true);
    setNewQuizShowTimerMins(true);
    setNewQuizShowTimerSecs(false);
    setNewQuizHasNoTimeLimit(false);
    setNewQuizIsOffline(false);
    setNewQuizResultsReleased(false);
    loadQuizzes();
  };

  const handleStartEditQuiz = (quiz: QuizDefinition) => {
    // Deep copy question list to avoid modifying in-place before saving
    const copiedQuestions = quiz.questions.map(q => ({
      questionText: q.questionText || '',
      options: {
        A: q.options?.A || '',
        B: q.options?.B || '',
        C: q.options?.C || '',
        D: q.options?.D || ''
      },
      correctAnswer: q.correctAnswer || 'A'
    }));
    setEditingQuiz({
      ...quiz,
      questions: copiedQuestions
    });
    setEditingQuizSelectIndex(0);
  };

  const handleDeleteQuiz = async (quizId: string) => {
    if (window.confirm("Are you sure you want to permanently delete this quiz module? This cannot be undone.")) {
      if (currentUser?.role !== 'admin') {
        alert("Unauthorized: Administrator access required.");
        return;
      }
      const password = window.prompt("Security Check: Enter Password to delete this quiz:");
      if (password !== "onemoment150905" && password !== "Onemoment150905") {
        alert("Unauthorized: Incorrect password. Deletion cancelled.");
        return;
      }
      setLoading(true);
      await deleteQuizDefinition(quizId);
      await loadQuizzes();
      setLoading(false);
    }
  };

  const handleEditQuestionText = (text: string) => {
    if (!editingQuiz) return;
    const updatedQs = [...editingQuiz.questions];
    updatedQs[editingQuizSelectIndex] = {
      ...updatedQs[editingQuizSelectIndex],
      questionText: text
    };
    setEditingQuiz({ ...editingQuiz, questions: updatedQs });
  };

  const handleEditOptionText = (optKey: string, value: string) => {
    if (!editingQuiz) return;
    const updatedQs = [...editingQuiz.questions];
    updatedQs[editingQuizSelectIndex] = {
      ...updatedQs[editingQuizSelectIndex],
      options: {
        ...updatedQs[editingQuizSelectIndex].options,
        [optKey]: value
      }
    };
    setEditingQuiz({ ...editingQuiz, questions: updatedQs });
  };

  const handleEditCorrectAnswer = (value: string) => {
    if (!editingQuiz) return;
    const updatedQs = [...editingQuiz.questions];
    updatedQs[editingQuizSelectIndex] = {
      ...updatedQs[editingQuizSelectIndex],
      correctAnswer: value
    };
    setEditingQuiz({ ...editingQuiz, questions: updatedQs });
  };

  const handleDeleteQuestion = (qIdx: number) => {
    if (!editingQuiz) return;
    if (editingQuiz.questions.length <= 1) {
      alert("A quiz must have at least one question.");
      return;
    }
    const updatedQs = editingQuiz.questions.filter((_, idx) => idx !== qIdx);
    setEditingQuiz({ ...editingQuiz, questions: updatedQs });
    if (editingQuizSelectIndex >= updatedQs.length) {
      setEditingQuizSelectIndex(updatedQs.length - 1);
    }
  };

  const handleAddQuestion = () => {
    if (!editingQuiz) return;
    const newQ = {
      questionText: 'New Question text/கருத்து?',
      options: { A: 'Option A', B: 'Option B', C: 'Option C', D: 'Option D' },
      correctAnswer: 'A'
    };
    const updatedQs = [...editingQuiz.questions, newQ];
    setEditingQuiz({ ...editingQuiz, questions: updatedQs });
    setEditingQuizSelectIndex(updatedQs.length - 1);
  };

  const handleParseMalayalamQuestions = (rawText: string) => {
    if (!editingQuiz) return;
    if (!rawText.trim()) {
      alert("Please paste the Malayalam questions first.");
      return;
    }
    const questionsMatch = rawText.match(/### (\d+)\.\s(.*?)\n\nA\)\s(.*?)\nB\)\s(.*?)\nC\)\s(.*?)\nD\)\s(.*?)(?=\n\n###|$)/gs);
    if (!questionsMatch || questionsMatch.length === 0) {
      alert("No questions matched. Please check your text format.");
      return;
    }

    const updatedQs = [...editingQuiz.questions];
    let mergedCount = 0;

    questionsMatch.forEach(qm => {
      const lines = qm.split('\n');
      const numMatch = lines[0].match(/### (\d+)\./);
      if (!numMatch) return;
      const qIndex = parseInt(numMatch[1]) - 1; // 0-based index
      if (qIndex >= 0 && qIndex < updatedQs.length) {
        const text = lines[0].replace(/### \d+\.\s/, '').trim();
        const aMatch = lines.find(l => l.startsWith('A) ') || l.startsWith('A)'));
        const bMatch = lines.find(l => l.startsWith('B) ') || l.startsWith('B)'));
        const cMatch = lines.find(l => l.startsWith('C) ') || l.startsWith('C)'));
        const dMatch = lines.find(l => l.startsWith('D) ') || l.startsWith('D)'));

        updatedQs[qIndex] = {
          ...updatedQs[qIndex],
          questionText_ml: text,
          options_ml: {
            A: aMatch ? aMatch.replace(/^A\)\s*/, '').trim() : '',
            B: bMatch ? bMatch.replace(/^B\)\s*/, '').trim() : '',
            C: cMatch ? cMatch.replace(/^C\)\s*/, '').trim() : '',
            D: dMatch ? dMatch.replace(/^D\)\s*/, '').trim() : '',
          }
        };
        mergedCount++;
      }
    });

    setEditingQuiz({ ...editingQuiz, questions: updatedQs });
    setBulkMalayalamText("");
    alert(`Successfully parsed and merged Malayalam translations for ${mergedCount} questions!`);
  };

  const handleSaveEditedQuiz = async () => {
    if (!editingQuiz) return;
    if (!editingQuiz.title.trim()) {
      alert("Quiz Title cannot be empty.");
      return;
    }
    setLoading(true);
    await saveQuizDefinition(editingQuiz);
    setEditingQuiz(null);
    await loadQuizzes();
    setLoading(false);
  };

  const handleSaveOfflineAttemptFromEdit = async () => {
    if (!editingQuiz) return;
    if (!offlineStudentId) {
      setOfflineSubmitError("Please select a student from the dropdown first.");
      return;
    }
    const parsed = getParsedOfflineAnswers();
    if (Object.keys(parsed).length === 0) {
      setOfflineSubmitError("Please enter answers in the format Q1-A Q2-B in the text field.");
      return;
    }

    try {
      setOfflineSubmitError("");
      setOfflineSubmitSuccess("");
      
      const regNumUpper = offlineStudentId.toUpperCase();
      const attemptId = `${editingQuiz.id}_${regNumUpper}`;
      
      const studentObj = STUDENTS_A[parseInt(offlineStudentId)] || STUDENTS_B[parseInt(offlineStudentId)];
      const studentName = studentObj ? studentObj.name : `Student #${offlineStudentId}`;
      
      let scoreCount = 0;
      editingQuiz.questions.forEach((q, idx) => {
        if (parsed[idx] === q.correctAnswer) {
          scoreCount++;
        }
      });

      const offlineAttempt: QuizAttempt = {
        id: attemptId,
        quizId: editingQuiz.id,
        registrationNumber: regNumUpper,
        studentName: studentName,
        startTime: Date.now() - 30 * 60 * 1000,
        remainingSeconds: 0,
        answers: parsed,
        isCompleted: true,
        score: scoreCount,
        totalMarks: editingQuiz.questions.length,
        lastUpdatedAt: new Date().toISOString()
      };

      await saveQuizAttempt(offlineAttempt);
      setOfflineSubmitSuccess(`Successfully saved answers for ${studentName} (${regNumUpper})! Score: ${scoreCount}/${editingQuiz.questions.length}`);
      setOfflineAnswersRaw("");
      setOfflineStudentId("");
      
      // Reload the quiz attempts
      const logs = await getAllQuizAttempts(editingQuiz.id);
      setQuizLogs(logs);
    } catch (e: any) {
      console.error("Failed saving offline entry from edit:", e);
      setOfflineSubmitError(`Failed to save: ${e.message || e}`);
    }
  };

  const handleStartQuiz = async (q: QuizDefinition) => {
    const quizReg = (quizRegNums[q.id] || '').trim();
    if (!quizReg) {
      alert("Please enter your Registration Number.");
      return;
    }
    
    // Admin check for leaderboard
    if (quizReg.toLowerCase() === 'onemoment150905' || quizReg.toLowerCase() === 'onemoment') {
      if (currentUser?.role !== 'admin') {
        alert("Unauthorized: Administrator access required.");
        return;
      }
      setLeaderboardLoading(true);
      const attempts = await getAllQuizAttempts(q.id);
      // Sort attempts dynamically by calculated dynamic percentage score descending, then minimum time taken (completion - start duration) ascending
      attempts.sort((a, b) => {
        const scoreA = getDynamicScore(a, q);
        const scoreB = getDynamicScore(b, q);
        if (scoreB !== scoreA) {
          return scoreB - scoreA;
        }
        const endA = a.lastUpdatedAt ? new Date(a.lastUpdatedAt).getTime() : (a.startTime || 0);
        const startA = a.startTime || 0;
        const durationA = Math.max(0, endA - startA);

        const endB = b.lastUpdatedAt ? new Date(b.lastUpdatedAt).getTime() : (b.startTime || 0);
        const startB = b.startTime || 0;
        const durationB = Math.max(0, endB - startB);

        return durationA - durationB;
      });
      setAdminLeaderboardAttempts(attempts);
      setAdminLeaderboardQuiz(q);
      setLeaderboardLoading(false);
      return;
    }
    
    const regNumInt = parseInt(quizReg);
    if (isNaN(regNumInt)) {
      alert("Invalid Registration Number format.");
      return;
    }

    const student = STUDENTS_A[regNumInt] || STUDENTS_B[regNumInt];
    if (!student) {
      alert("Registration Number not found. You are not authorized to take this quiz.");
      return;
    }

    const regUpper = quizReg.toUpperCase();
    const attemptId = `${q.id}_${regUpper}`;
    let existing = await getQuizAttempt(attemptId);
    
    if (q.isOffline) {
      if (!q.resultsReleased) {
        alert("This offline exam's results have not been released yet.");
        return;
      }
      if (!existing || !existing.isCompleted) {
        alert("Your offline exam answers have not been uploaded by the admin yet.");
        return;
      }
    }

    const studentOverride = q.studentOverrides?.[regUpper];

    if (q.status === 'stopped' && !studentOverride?.canAccessAfterStop) {
      if (!existing || !existing.isCompleted) {
         existing = {
           id: attemptId,
           quizId: q.id,
           registrationNumber: regUpper,
           studentName: student.name,
           startTime: Date.now(),
           remainingSeconds: 0,
           answers: {}, // empty answers
           isCompleted: true, // forced completion
           lastUpdatedAt: new Date().toISOString()
         };
         await saveQuizAttempt(existing);
         alert("This exam has been stopped. You can only view your result as 0.");
      }
    }

    if (!existing) {
      const isUnlimited = q.hasNoTimeLimit || studentOverride?.hasNoTimeLimit;
      const duration = isUnlimited ? 0 : (studentOverride?.durationMinutes ?? q.durationMinutes);

      existing = {
        id: attemptId,
        quizId: q.id,
        registrationNumber: regUpper,
        studentName: student.name,
        startTime: Date.now(),
        remainingSeconds: duration * 60,
        answers: {},
        isCompleted: false,
        lastUpdatedAt: new Date().toISOString()
      };
      await saveQuizAttempt(existing);
    }
    
    setAttempt(existing);
    setActiveQuiz(q);

    // Resume progress: go to the highest index answered
    const answeredIndices = Object.keys(existing.answers || {}).map(Number);
    if (answeredIndices.length > 0) {
      setCurrentQuestionIdx(Math.max(...answeredIndices));
    } else {
      setCurrentQuestionIdx(0);
    }
  };

  // Timer effect
  useEffect(() => {
    if (attempt && !attempt.isCompleted && activeQuiz) {
      const activeReg = attempt.registrationNumber;
      const isOverrideUnlimited = activeQuiz.hasNoTimeLimit || activeQuiz.studentOverrides?.[activeReg]?.hasNoTimeLimit;
      if (isOverrideUnlimited) {
        return;
      }
      const interval = setInterval(() => {
        setAttempt(prev => {
          if (!prev || prev.isCompleted) return prev;
          const updated = {
            ...prev,
            remainingSeconds: Math.max(0, prev.remainingSeconds - 1)
          };
          if (updated.remainingSeconds === 0) {
            handleCompleteQuiz(updated);
            return updated;
          }
          // Debounced save every 10 secs
          if (updated.remainingSeconds % 10 === 0) {
            saveQuizAttempt(updated).catch(console.error);
          }
          return updated;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [attempt?.isCompleted, activeQuiz]);

  const handleSelectAnswer = async (optKey: string) => {
    if (!attempt || attempt.isCompleted) return;
    const updated = {
      ...attempt,
      answers: { ...(attempt.answers || {}), [currentQuestionIdx]: optKey },
      lastUpdatedAt: new Date().toISOString()
    };
    setAttempt(updated);
    await saveQuizAttempt(updated);
  };

  const handleCompleteQuiz = async (currentAtt?: QuizAttempt) => {
    const attToComplete = currentAtt || attempt;
    if (!attToComplete || !activeQuiz) return;
    
    // Calculate score. 1 mark per question.
    let score = 0;
    const answers = attToComplete.answers || {};
    activeQuiz.questions.forEach((q, idx) => {
      const ans = answers[idx];
      if (ans === q.correctAnswer) {
        score += 1;
      }
    });

    const completionMarks = activeQuiz.questions.length;

    const finalAttempt = {
      ...attToComplete,
      isCompleted: true,
      score,
      totalMarks: completionMarks,
      lastUpdatedAt: new Date().toISOString()
    };

    setAttempt(finalAttempt);
    await saveQuizAttempt(finalAttempt);
  };

  const formatTime = (secs: number) => {
    const isHrs = activeQuiz?.showTimerHrs ?? true;
    const isMins = activeQuiz?.showTimerMins ?? true;
    const isSecs = activeQuiz?.showTimerSecs ?? activeQuiz?.showSeconds ?? false;

    if (!isHrs && !isMins && !isSecs) return '';

    let remaining = secs;
    let parts: string[] = [];

    if (isHrs) {
      const h = Math.floor(remaining / 3600);
      if (h > 0) {
        parts.push(`${h}h`);
        remaining %= 3600;
      }
    }

    if (isMins) {
      if (isSecs) {
        const m = Math.floor(remaining / 60);
        parts.push(`${m}m`);
        remaining %= 60;
      } else {
        const m = Math.ceil(remaining / 60);
        parts.push(`${m}m`);
      }
    }

    if (isSecs) {
      parts.push(`${remaining}s`);
    }

    return parts.join(' ') || '0m';
  };

  if (loading || leaderboardLoading) return <div className="p-8 text-center text-stone-500">Loading modules...</div>;

  // View: In-Progress Quiz Attempt
  if (attempt && activeQuiz && !attempt.isCompleted) {
    if (!activeQuiz.questions) return null;
    const q = activeQuiz.questions[currentQuestionIdx];
    const studentOverride = activeQuiz.studentOverrides?.[attempt.registrationNumber];
    const prefLanguage = studentOverride?.language || 'default';
    const isMl = prefLanguage === 'ml';
    const dispQuestionText = (isMl && q.questionText_ml) ? q.questionText_ml : q.questionText;
    const dispOptions = (isMl && q.options_ml) ? q.options_ml : q.options;
    
    // Prevent Copy/Screenshot handlers
    const disableCopyEvents = currentUser?.role !== 'admin' ? {
      onCopy: (e: React.ClipboardEvent) => e.preventDefault(),
      onCut: (e: React.ClipboardEvent) => e.preventDefault(),
      onPaste: (e: React.ClipboardEvent) => e.preventDefault(),
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      onDragStart: (e: React.DragEvent) => e.preventDefault(),
    } : {};
    const selectStyle = currentUser?.role !== 'admin' ? "select-none" : "";

    const totalQuestions = activeQuiz.questions.length;
    const answeredCount = activeQuiz.questions.filter((_, idx) => (attempt.answers || {})[idx] && (attempt.answers || {})[idx] !== 'Blank').length;
    const remainingCount = totalQuestions - answeredCount;

    return (
      <div 
        className={`max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 font-sans ${selectStyle}`}
        {...disableCopyEvents}
      >
        <div className="bg-white border-t border-[#b87333]/20 shadow-sm p-4 sm:p-6 mb-4 flex flex-col sm:flex-row justify-between items-center bg-[#fcfaf7]">
          <div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-800">
              {attempt.studentName || 'Student'} <span className="text-stone-400 font-sans text-lg font-normal">({attempt.registrationNumber})</span>
            </h2>
            <p className="text-xs text-[#b87333] mt-1 uppercase tracking-widest font-bold">
              {activeQuiz.title}
              {isMl && <span className="ml-2 bg-teal-100 text-teal-800 font-bold px-1.5 py-0.5 rounded text-[10px] normal-case tracking-normal">Malayalam Version</span>}
            </p>
          </div>
          {activeQuiz.showTimer !== false && (
            <div className="mt-4 sm:mt-0 flex items-center space-x-2 text-[#b87333]">
              <Clock className="w-5 h-5" />
              <span className="font-mono text-lg font-bold">
                {activeQuiz.hasNoTimeLimit || activeQuiz.studentOverrides?.[attempt.registrationNumber]?.hasNoTimeLimit ? "No Time Limit" : formatTime(attempt.remainingSeconds)}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Question Card */}
          <div className="lg:col-span-8 bg-white shadow-sm border border-stone-200">
            <div className="p-4 sm:p-6 lg:p-8">
              <h3 className="font-bold text-lg text-stone-800 mb-6 leading-relaxed">
                <span className="text-[#b87333] mr-2">Q{currentQuestionIdx + 1}.</span> 
                {dispQuestionText}
              </h3>
              
              <div className="space-y-3">
                {['A', 'B', 'C', 'D'].map(optKey => {
                  const optVal = dispOptions[optKey];
                  if (!optVal) return null;
                  const isSelected = (attempt.answers || {})[currentQuestionIdx] === optKey;
                  return (
                    <label key={optKey} className={`block w-full text-left p-4 pr-10 relative cursor-pointer outline-none group border rounded-sm transition-all ${isSelected ? "border-[#b87333] bg-[#b87333]/5 z-10" : "border-stone-200 hover:border-stone-300 hover:bg-stone-50"}`}>
                      <input type="radio" name="answer_opt" className="sr-only" checked={isSelected} onChange={() => handleSelectAnswer(optKey)} />
                      <div className="flex">
                        <span className={`mr-3 font-bold ${isSelected ? "text-[#b87333]" : "text-stone-400 group-hover:text-stone-500"}`}>
                          {optKey}.
                        </span>
                        <span className="text-stone-700 text-sm leading-relaxed">{optVal}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
              
              <div className="mt-6 pt-6 border-t border-stone-100 flex flex-col gap-4">
                {/* Clear selection on its own row above the main navigation (full-width on mobile, right-aligned on desktop) */}
                {(attempt.answers || {})[currentQuestionIdx] && (attempt.answers || {})[currentQuestionIdx] !== 'Blank' && (
                  <div className="flex justify-end w-full">
                    <button 
                      onClick={() => handleSelectAnswer('Blank')}
                      className="w-full sm:w-auto text-[10px] uppercase font-bold tracking-widest text-[#b87333] hover:text-white border border-[#b87333]/30 hover:bg-[#b87333] px-4 py-2 rounded-sm transition-all shadow-xs cursor-pointer text-center"
                    >
                      Clear selection
                    </button>
                  </div>
                )}

                {/* Primary navigation at the bottom */}
                <div className="flex justify-between items-center w-full">
                  <button 
                    onClick={() => setCurrentQuestionIdx(Math.max(0, currentQuestionIdx - 1))}
                    disabled={currentQuestionIdx === 0}
                    className="px-4 py-2 text-stone-500 hover:text-[#b87333] disabled:opacity-30 disabled:hover:text-stone-500 flex items-center text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4 mr-1" /> Previous
                  </button>

                  <div className="text-xs font-mono text-stone-400 font-bold">
                    {currentQuestionIdx + 1} / {activeQuiz.questions.length}
                  </div>

                  {currentQuestionIdx < activeQuiz.questions.length - 1 ? (
                    <button 
                      onClick={() => setCurrentQuestionIdx(currentQuestionIdx + 1)}
                      className="px-4 py-2 bg-[#1a1a1a] text-white hover:bg-[#b87333] flex items-center text-sm font-bold uppercase tracking-wider rounded-sm transition-colors cursor-pointer"
                    >
                      Next <ChevronRight className="w-4 h-4 ml-1" />
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleCompleteQuiz()}
                      className="px-6 py-2 bg-emerald-600 text-white hover:bg-emerald-700 flex items-center text-sm font-bold uppercase tracking-wider rounded-sm shadow-sm transition-colors cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" /> Finish Exam
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Question Navigator Grid */}
          <div className="lg:col-span-4 bg-white shadow-sm border border-stone-200 p-4 sm:p-6 space-y-5">
            <div>
              <h3 className="font-serif italic font-bold text-stone-800 uppercase tracking-wider text-sm mb-1">Questions Grid</h3>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Click any number to jump directly to that question.
              </p>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-2 text-center border-y border-stone-100 py-3">
              <div className="bg-stone-50 p-2 border border-stone-150 rounded-sm">
                <span className="block text-stone-400 font-bold uppercase tracking-wider text-[9px]">Total</span>
                <span className="font-mono text-sm font-bold text-stone-800">{totalQuestions}</span>
              </div>
              <div className="bg-emerald-50/40 p-2 border border-emerald-100 rounded-sm">
                <span className="block text-emerald-600 font-bold uppercase tracking-wider text-[9px]">Saved</span>
                <span className="font-mono text-sm font-bold text-emerald-800">{answeredCount}</span>
              </div>
              <div className="bg-amber-50/40 p-2 border border-amber-100 rounded-sm">
                <span className="block text-amber-700 font-bold uppercase tracking-wider text-[9px]">Left</span>
                <span className="font-mono text-sm font-bold text-amber-900">{remainingCount}</span>
              </div>
            </div>

            {/* Grid of numbers */}
            <div className="grid grid-cols-5 gap-2 max-h-[250px] overflow-y-auto pr-1">
              {activeQuiz.questions.map((_, idx) => {
                const isSelected = currentQuestionIdx === idx;
                const isAnswered = (attempt.answers || {})[idx] && (attempt.answers || {})[idx] !== 'Blank';
                
                let btnStyles = "border text-xs font-bold py-2 rounded-sm transition-all duration-150 cursor-pointer text-center ";
                if (isSelected) {
                  btnStyles += "border-[#b87333] bg-[#b87333] text-white ring-2 ring-[#b87333]/30 scale-105 z-10 shadow-xs";
                } else if (isAnswered) {
                  btnStyles += "border-stone-300 bg-[#5a5a40] text-white hover:bg-stone-800 hover:border-stone-400";
                } else {
                  btnStyles += "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100 hover:border-stone-300";
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentQuestionIdx(idx)}
                    className={btnStyles}
                    title={`Go to Question ${idx + 1}${isAnswered ? ' (Answered)' : ' (Not Answered)'}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="pt-2 border-t border-stone-100 flex flex-wrap gap-x-4 gap-y-2 text-[10px] font-bold uppercase tracking-wider text-stone-500">
              <div className="flex items-center space-x-1.5">
                <span className="w-3 h-3 bg-[#b87333] border border-[#b87333]/30 rounded-xs block"></span>
                <span>Current</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="w-3 h-3 bg-[#5a5a40] border border-stone-300 rounded-xs block"></span>
                <span>Answered</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="w-3 h-3 bg-stone-50 border border-stone-200 rounded-xs block"></span>
                <span>Unanswered</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // View: Completed Quiz Results
  if (attempt && activeQuiz && attempt.isCompleted) {
    let corr = 0;
    let wrg = 0;
    let blnk = 0;
    
    // Recalculate based on requested logic
    const answers = attempt.answers || {};
    activeQuiz.questions.forEach((q, idx) => {
      const ans = answers[idx];
      if (ans === q.correctAnswer) corr++;
      else if (ans && ans !== 'Blank') wrg++;
      else blnk++;
    });

    const totalQuestions = activeQuiz.questions.length;

    return (
      <div className="max-w-3xl mx-auto p-4 sm:p-6 lg:p-8 font-sans mt-4">
        <div className="flex justify-between items-center mb-4">
          <button 
            onClick={() => {
              setAttempt(null);
              if (!adminLeaderboardQuiz) {
                setActiveQuiz(null);
                setQuizRegNums({});
              }
            }} 
            className="text-[#b87333] hover:text-[#a6682e] text-xs font-bold uppercase tracking-widest flex items-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 mr-1" /> Back to Portal
          </button>
        </div>
        <div className="bg-white border-t-2 border-emerald-600 shadow-md p-4 sm:p-8 text-center">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-200">
            <CheckCircle className="w-6 h-6 sm:w-8 sm:h-8" />
          </div>
          <h2 className="text-xl sm:text-2xl font-serif italic text-stone-800 mb-2">Examination Completed</h2>
          <p className="text-xs sm:text-sm text-stone-500 mb-6 uppercase tracking-widest">{attempt.registrationNumber} • {activeQuiz.title}</p>
          
          {/* Results Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mx-auto mb-8">
            <div className="bg-[#fcfaf7] p-6 border border-[#b87333]/30 rounded-sm flex flex-col justify-center items-center">
              <div className="text-4xl sm:text-5xl font-mono text-[#1a1a1a] font-black flex items-baseline">
                {corr}
                <span className="text-xl sm:text-2xl text-stone-400 font-semibold ml-1">/ {totalQuestions}</span>
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#b87333] mt-2">Overall Score</div>
            </div>
            
            <div className="bg-stone-50 p-4 border border-stone-200 rounded-sm flex flex-col justify-center text-left space-y-2">
               <div className="flex justify-between items-center text-xs sm:text-sm">
                  <span className="font-bold text-emerald-700">Correct / சரி</span>
                  <span className="font-mono text-stone-600">{corr}</span>
               </div>
               <div className="flex justify-between items-center text-xs sm:text-sm">
                  <span className="font-bold text-rose-700">Incorrect / தவறு</span>
                  <span className="font-mono text-stone-600">{wrg}</span>
               </div>
               <div className="flex justify-between items-center text-xs sm:text-sm">
                  <span className="font-bold text-stone-500">Unanswered / விடையளிக்கப்படவில்லை</span>
                  <span className="font-mono text-stone-600">{blnk}</span>
               </div>
            </div>
          </div>

          {/* Detailed Question View */}
          <div className="text-left mt-8 border-t pt-6">
            <h3 className="font-serif italic text-stone-800 mb-4">Question Breakdown</h3>
            <div className="space-y-4">
              {activeQuiz.questions.map((q, idx) => {
                const answers = attempt.answers || {};
                const ans = answers[idx];
                const isAnswered = ans && ans !== 'Blank';
                const isCorrect = isAnswered && ans === q.correctAnswer;
                const studentOverride = activeQuiz.studentOverrides?.[attempt.registrationNumber];
                const prefLanguage = studentOverride?.language || 'default';
                const isMl = prefLanguage === 'ml';
                const dispQuestionText = (isMl && q.questionText_ml) ? q.questionText_ml : q.questionText;
                const dispOptions = (isMl && q.options_ml) ? q.options_ml : q.options;

                let statusLabel = 'Incorrect / தவறு';
                let statusStyle = 'bg-rose-100 text-rose-800';
                let containerStyle = 'bg-rose-50/40 border-rose-200';

                if (isCorrect) {
                  statusLabel = 'Correct / சரி';
                  statusStyle = 'bg-emerald-100 text-emerald-800';
                  containerStyle = 'bg-emerald-50/40 border-emerald-200';
                } else if (!isAnswered) {
                  statusLabel = 'Unattended / விடையளிக்கப்படவில்லை';
                  statusStyle = 'bg-rose-100 text-rose-600';
                  containerStyle = 'bg-rose-50 border-rose-100';
                }

                return (
                  <div key={idx} className={`p-4 sm:p-5 rounded-sm border ${containerStyle} space-y-3`}>
                    <div className="flex justify-between items-start text-xs sm:text-sm">
                      <span className="font-semibold text-stone-800 bg-stone-100 px-2 py-0.5 rounded-sm font-mono">Q{idx + 1}</span>
                      <span className={`font-bold text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-sm ${statusStyle}`}>
                        {statusLabel}
                      </span>
                    </div>
                    
                    <div className="text-sm font-medium text-stone-900 leading-relaxed">
                      {dispQuestionText}
                      {isMl && <span className="ml-2 bg-teal-50 text-teal-700 font-bold border border-teal-100 px-1 py-0.5 rounded text-[9px] uppercase font-mono tracking-wider">Malayalam Translation</span>}
                    </div>
                    
                    {/* Render the options */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2 pt-2 border-t border-stone-200/40">
                      {['A', 'B', 'C', 'D'].map(optKey => {
                        const optVal = dispOptions[optKey];
                        if (!optVal) return null;
                        
                        const isStudentAnswer = ans === optKey;
                        const isCorrectAnswer = q.correctAnswer === optKey;
                        
                        let optionStyle = 'border-stone-200 bg-white/70 text-stone-700';
                        let labelStyle = 'text-stone-400 font-bold';
                        let checkDot = null;
                        
                        if (isCorrectAnswer) {
                          optionStyle = 'border-emerald-500 bg-emerald-50/80 text-emerald-900 shadow-xs';
                          labelStyle = 'text-emerald-700 font-bold';
                          checkDot = <span className="ml-auto text-[9.5px] uppercase tracking-wider bg-emerald-600 text-white font-mono font-bold px-1.5 py-0.5 rounded-xs shrink-0 whitespace-nowrap">Correct Answer / சரியான விடை</span>;
                        } else if (isStudentAnswer) {
                          optionStyle = 'border-rose-300 bg-rose-50/80 text-rose-950 shadow-xs';
                          labelStyle = 'text-rose-700 font-bold';
                          checkDot = <span className="ml-auto text-[9.5px] uppercase tracking-wider bg-rose-600 text-white font-mono font-bold px-1.5 py-0.5 rounded-xs shrink-0">Your Answer / உங்கள் விடை</span>;
                        }
                        
                        if (isStudentAnswer && isCorrectAnswer) {
                          optionStyle = 'border-emerald-600 bg-emerald-100/90 text-emerald-950 shadow-xs';
                          labelStyle = 'text-emerald-800 font-bold';
                          checkDot = <span className="ml-auto text-[9.5px] uppercase tracking-wider bg-emerald-700 text-white font-mono font-bold px-1.5 py-0.5 rounded-xs shrink-0">Your & Correct Answer / உங்கள் சரியான விடை</span>;
                        }
                        
                        return (
                          <div key={optKey} className={`p-3 border text-xs flex items-center justify-between gap-2.5 rounded-sm transition-all ${optionStyle}`}>
                            <div className="flex items-start gap-2.5 flex-1 pr-1">
                              <span className={`font-mono text-xs ${labelStyle}`}>{optKey}.</span>
                              <div className="text-stone-800">{optVal}</div>
                            </div>
                            {checkDot}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button 
            onClick={() => {
              setAttempt(null);
              if (!adminLeaderboardQuiz) {
                setActiveQuiz(null);
                setQuizRegNums({});
              }
            }} 
            className="inline-block mt-8 bg-[#1a1a1a] text-white px-6 py-2 uppercase text-xs font-bold tracking-widest hover:bg-[#b87333] transition-colors rounded-sm animate-pulse"
          >
            {adminLeaderboardQuiz ? 'Back to Leaderboard' : 'Return to Dashboard'}
          </button>
        </div>
      </div>
    );
  }

  // View: Admin Leaderboard
  if (adminLeaderboardQuiz) {
    const handleDownloadMarks = () => {
      const completed = adminLeaderboardAttempts.filter(a => a.isCompleted);
      // Sort completed exactly same way: score descending, then minimum time taken (completion - start duration) ascending
      completed.sort((a, b) => {
        const scoreA = getDynamicScore(a, adminLeaderboardQuiz);
        const scoreB = getDynamicScore(b, adminLeaderboardQuiz);
        if (scoreB !== scoreA) {
          return scoreB - scoreA;
        }
        const endA = a.lastUpdatedAt ? new Date(a.lastUpdatedAt).getTime() : (a.startTime || 0);
        const startA = a.startTime || 0;
        const durationA = Math.max(0, endA - startA);

        const endB = b.lastUpdatedAt ? new Date(b.lastUpdatedAt).getTime() : (b.startTime || 0);
        const startB = b.startTime || 0;
        const durationB = Math.max(0, endB - startB);

        return durationA - durationB;
      });

      const lines = completed.map((a, index) => {
        const score = getDynamicScore(a, adminLeaderboardQuiz);
        const end = a.lastUpdatedAt ? new Date(a.lastUpdatedAt).getTime() : 0;
        const start = a.startTime || 0;
        let durationStr = 'N/A';
        if (start && end) {
          const diff = Math.max(0, end - start);
          const totalSecs = Math.floor(diff / 1000);
          const hrs = Math.floor(totalSecs / 3600);
          const mins = Math.floor((totalSecs % 3600) / 60);
          const secs = totalSecs % 60;
          const res = [];
          if (hrs > 0) res.push(`${hrs}h`);
          if (mins > 0) res.push(`${mins}m`);
          if (secs > 0 || res.length === 0) res.push(`${secs}s`);
          durationStr = res.join(' ');
        }
        const subTime = a.lastUpdatedAt ? new Date(a.lastUpdatedAt).toLocaleString() : 'N/A';
        return `${index + 1}\t${a.registrationNumber}\t${a.studentName || 'Unknown'}\t${score}/${adminLeaderboardQuiz.questions.length}\t${durationStr}\t${subTime}`;
      });

      const header = "Rank\tRegistration Number\tName\tScore\tTime Taken\tSubmission Time\n";
      const blob = new Blob([header + lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Marks_${adminLeaderboardQuiz.id}.txt`;
      link.click();
      URL.revokeObjectURL(url);
    };

    return (
      <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 font-sans">
        <div className="flex justify-between items-center mb-4">
          <button 
            onClick={() => setAdminLeaderboardQuiz(null)} 
            className="text-[#b87333] text-sm font-bold flex items-center hover:underline"
          >
            <ChevronLeft className="w-4 h-4 mr-1" /> Back
          </button>
          <button 
            onClick={handleDownloadMarks}
            className="bg-[#b87333] hover:bg-[#a6682e] text-white text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-sm transition-colors shadow-sm"
          >
            Download Marks
          </button>
        </div>
        <div className="bg-white border-t border-[#b87333]/30 shadow-sm p-6 mb-6 flex flex-col items-center">
          <Database className="w-8 h-8 text-[#b87333] mb-2" />
          <h2 className="text-xl font-serif font-black italic text-stone-800 uppercase tracking-widest text-center">
            {adminLeaderboardQuiz.title} - Leaderboard
          </h2>
          <p className="text-sm text-stone-500 font-mono mt-2">Total Participants: {adminLeaderboardAttempts.length}</p>
        </div>

        <div className="bg-white border border-stone-200 shadow-sm overflow-hidden text-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-xs uppercase tracking-wider text-stone-500 font-bold">
                <th className="p-3">Rank</th>
                <th className="p-3">Reg. No</th>
                <th className="p-3">Name</th>
                <th className="p-3">Score</th>
                <th className="p-3">Time Taken</th>
                <th className="p-3">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {adminLeaderboardAttempts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-stone-500">No attempts found for this exam.</td>
                </tr>
              ) : (
                adminLeaderboardAttempts.filter(a => a.isCompleted).map((attempt, index) => (
                  <tr key={attempt.id} 
                    onClick={() => { setAttempt(attempt); setActiveQuiz(adminLeaderboardQuiz); }}
                    className="border-b border-stone-100 last:border-b-0 hover:bg-stone-50/50 cursor-pointer"
                  >
                    <td className="p-3 font-mono text-stone-600">#{index + 1}</td>
                    <td className="p-3 font-mono font-bold text-stone-800">{attempt.registrationNumber}</td>
                    <td className="p-3 text-stone-600">{attempt.studentName || 'Unknown Student'}</td>
                    <td className="p-3 font-mono text-[#b87333] font-bold">
                      {getDynamicScore(attempt, adminLeaderboardQuiz)} / {adminLeaderboardQuiz.questions.length}
                    </td>
                    <td className="p-3 font-mono text-xs font-semibold text-emerald-700 whitespace-nowrap">
                      {(() => {
                        const end = attempt.lastUpdatedAt ? new Date(attempt.lastUpdatedAt).getTime() : 0;
                        const start = attempt.startTime || 0;
                        if (!start || !end) return 'N/A';
                        const diff = Math.max(0, end - start);
                        const totalSecs = Math.floor(diff / 1000);
                        const hrs = Math.floor(totalSecs / 3600);
                        const mins = Math.floor((totalSecs % 3600) / 60);
                        const secs = totalSecs % 60;
                        
                        const res = [];
                        if (hrs > 0) res.push(`${hrs}h`);
                        if (mins > 0) res.push(`${mins}m`);
                        if (secs > 0 || res.length === 0) res.push(`${secs}s`);
                        return res.join(' ');
                      })()}
                    </td>
                    <td className="p-3 text-xs text-stone-400 font-mono whitespace-nowrap">
                      {attempt.lastUpdatedAt ? new Date(attempt.lastUpdatedAt).toLocaleString() : 'Active'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex justify-center mt-6">
          <button 
            onClick={() => setAdminLeaderboardQuiz(null)} 
            className="bg-[#1a1a1a] hover:bg-[#b87333] text-white text-xs font-bold uppercase tracking-widest px-6 py-2.5 rounded-sm transition-colors shadow-sm cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // View: Edit Quiz Module (Admin)
  if (editingQuiz) {
    const currentQ = editingQuiz.questions[editingQuizSelectIndex];
    return (
      <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 font-sans space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-stone-200 pb-4">
          <div>
            <button 
              onClick={() => setEditingQuiz(null)} 
              className="text-[#b87333] mb-2 text-xs font-bold flex items-center hover:underline uppercase tracking-wider"
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Back to Exams
            </button>
            <h2 className="text-2xl font-serif font-black italic text-stone-800">Edit Exam Module</h2>
            <p className="text-xs text-stone-500 font-mono mt-1">Quiz ID: {editingQuiz.id}</p>
          </div>
          <div className="mt-4 sm:mt-0 flex gap-3">
            <button 
              onClick={() => {
                if (window.confirm("Discard all draft edits for this quiz?")) {
                  setEditingQuiz(null);
                }
              }}
              className="px-4 py-2 border border-stone-300 text-stone-600 hover:bg-stone-50 text-[10.5px] font-bold uppercase tracking-widest rounded-sm transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={handleSaveEditedQuiz}
              className="flex items-center px-4 py-2 bg-[#b87333] text-white hover:bg-[#a6682e] text-[10.5px] font-bold uppercase tracking-widest rounded-sm transition-colors shadow-sm"
            >
              <Save className="w-3.5 h-3.5 mr-1.5" /> Save Changes
            </button>
          </div>
        </div>

        {/* Global Settings Block */}
        <div className="bg-white border border-stone-200 p-5 rounded-sm shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1.5">Exam Title</label>
              <input 
                type="text" 
                value={editingQuiz.title} 
                onChange={(e) => setEditingQuiz({ ...editingQuiz, title: e.target.value })}
                className="w-full border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none rounded-xs font-serif italic text-lg"
                placeholder="E.g. Book of Ezekiel"
              />
            </div>
            <div>
              <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${editingQuiz.hasNoTimeLimit ? 'text-stone-400' : 'text-[#5a5a40]'}`}>
                Duration (Minutes)
              </label>
              <input 
                type="number" 
                value={editingQuiz.hasNoTimeLimit ? "" : editingQuiz.durationMinutes} 
                onChange={(e) => setEditingQuiz({ ...editingQuiz, durationMinutes: parseInt(e.target.value) || 0 })}
                disabled={editingQuiz.hasNoTimeLimit}
                className="w-full border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none rounded-xs font-mono disabled:bg-stone-50 disabled:text-stone-400 font-bold"
                placeholder={editingQuiz.hasNoTimeLimit ? "Unlimited Time" : "E.g. 120"}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1.5">Quiz Status</label>
              <select 
                value={editingQuiz.status || 'active'} 
                onChange={(e) => setEditingQuiz({ ...editingQuiz, status: e.target.value as 'active' | 'stopped' })}
                className="w-full border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none rounded-xs font-bold bg-white"
              >
                <option value="active">Active (Started)</option>
                <option value="stopped">Stopped</option>
              </select>
            </div>
          </div>
          <div className="space-y-3 pt-2 border-t border-stone-100">
            <div className="flex flex-col sm:flex-row gap-6">
              <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={editingQuiz.hasNoTimeLimit || false} 
                  onChange={(e) => setEditingQuiz({ ...editingQuiz, hasNoTimeLimit: e.target.checked, durationMinutes: e.target.checked ? 0 : (editingQuiz.durationMinutes || 120) })}
                  className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                />
                <span className="text-rose-700 font-bold">No Time Limit (Unlimited Time)</span>
              </label>

              {!editingQuiz.hasNoTimeLimit && (
                <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={editingQuiz.showTimer ?? true} 
                    onChange={(e) => setEditingQuiz({ ...editingQuiz, showTimer: e.target.checked })}
                    className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                  />
                  <span>Show Timer</span>
                </label>
              )}

              <label className="flex items-center space-x-2 text-stone-700 text-sm cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={editingQuiz.showDurationInPortal || false} 
                  onChange={(e) => setEditingQuiz({ ...editingQuiz, showDurationInPortal: e.target.checked })}
                  className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                />
                <span>Show time duration in portal dashboard</span>
              </label>
            </div>

            {(editingQuiz.showTimer ?? true) && !editingQuiz.hasNoTimeLimit && (
              <div className="pl-6 pt-2 pb-2 flex flex-col sm:flex-row gap-6 border-l-2 border-[#b87333]/20">
                <span className="text-xs text-stone-500 uppercase tracking-widest font-bold self-center">Display format:</span>
                <label className="flex items-center space-x-2 text-stone-600 text-sm cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={editingQuiz.showTimerHrs ?? true} 
                    onChange={(e) => setEditingQuiz({ ...editingQuiz, showTimerHrs: e.target.checked })}
                    className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                  />
                  <span>hrs</span>
                </label>
                <label className="flex items-center space-x-2 text-stone-600 text-sm cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={editingQuiz.showTimerMins ?? true} 
                    onChange={(e) => setEditingQuiz({ ...editingQuiz, showTimerMins: e.target.checked })}
                    className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                  />
                  <span>minutes</span>
                </label>
                <label className="flex items-center space-x-2 text-stone-600 text-sm cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={editingQuiz.showTimerSecs ?? editingQuiz.showSeconds ?? false} 
                    onChange={(e) => setEditingQuiz({ ...editingQuiz, showTimerSecs: e.target.checked, showSeconds: e.target.checked })}
                    className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                  />
                  <span>seconds</span>
                </label>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-6 mt-3 pt-3 border-t border-stone-100">
              <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={editingQuiz.isOffline || false} 
                  onChange={(e) => setEditingQuiz({ ...editingQuiz, isOffline: e.target.checked })}
                  className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                />
                <span className="text-[#b87333]">Offline Exam Only (No live test)</span>
              </label>

              {editingQuiz.isOffline && (
                <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={editingQuiz.resultsReleased || false} 
                    onChange={(e) => setEditingQuiz({ ...editingQuiz, resultsReleased: e.target.checked })}
                    className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  <span className="text-emerald-700">Release Results to Students</span>
                </label>
              )}
            </div>
          </div>

          {/* Student Specific Time Overrides Section */}
          <div className="mt-6 border-t border-stone-200 pt-5">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#5a5a40] mb-2 flex items-center">
              <Users className="w-4 h-4 mr-1.5 text-[#b87333]" />
              Student-Specific Time Limits (Overrides)
            </h4>
            <p className="text-xs text-[#5a5a40]/70 mb-4">
              Set different time limits (e.g. No Time Limit, or custom minutes) for specific students. This overrides the default quiz timing.
            </p>

            {/* Current Overrides List */}
            <div className="space-y-2 mb-4">
              {Object.entries(editingQuiz.studentOverrides || {}).map(([regNum, rawOverride]) => {
                const override = rawOverride as { hasNoTimeLimit: boolean; durationMinutes?: number; language?: 'default' | 'ml' };
                const regNumInt = parseInt(regNum);
                const studentObj = STUDENTS_A[regNumInt] || STUDENTS_B[regNumInt];
                const studentName = studentObj ? studentObj.name : `Student #${regNum}`;
                const groupLabel = studentObj ? `Group ${studentObj.group}` : '';

                return (
                  <div key={regNum} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-stone-50 border border-stone-200">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-stone-850 text-sm">{studentName}</span>
                      <span className="text-[10px] font-mono bg-stone-200 px-1.5 py-0.5 rounded text-stone-600">ID: {regNum}</span>
                      {groupLabel && (
                        <span className="text-[10px] bg-[#b87333]/15 text-[#b87333] px-1.5 py-0.5 font-bold uppercase tracking-wider">{groupLabel}</span>
                      )}
                      {override.language === 'ml' && (
                        <span className="text-[10px] bg-teal-100 text-teal-800 font-bold px-1.5 py-0.5 rounded border border-teal-200 uppercase tracking-wider">Malayalam</span>
                      )}
                    </div>
                    <div className="flex items-center space-x-3 mt-2 sm:mt-0">
                      <span className="text-xs font-bold px-2 py-1 bg-white border border-stone-300 rounded-sm text-stone-700">
                        {override.hasNoTimeLimit ? "No Time Limit" : `${override.durationMinutes} min`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const updatedOverrides = { ...editingQuiz.studentOverrides };
                          delete updatedOverrides[regNum];
                          setEditingQuiz({ ...editingQuiz, studentOverrides: updatedOverrides });
                        }}
                        className="text-rose-700 hover:text-rose-900 font-bold uppercase tracking-wider text-xs transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}

              {(!editingQuiz.studentOverrides || Object.keys(editingQuiz.studentOverrides).length === 0) && (
                <div className="text-center py-6 border-2 border-dashed border-stone-200 text-stone-400 text-xs">
                  No custom student overrides set. Everyone gets the default quiz settings.
                </div>
              )}
            </div>

            {/* Helper to add/update an override */}
            <div className="bg-[#fcfaf7] border border-stone-200 p-4 rounded-sm">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1.5">Select Student</label>
                  <select
                    value={overrideStudentId}
                    onChange={(e) => setOverrideStudentId(e.target.value)}
                    className="w-full border border-stone-300 p-2 text-sm bg-white focus:ring-1 focus:ring-[#b87333] outline-none"
                  >
                    <option value="">-- Choose a student --</option>
                    {[
                      ...Object.values(STUDENTS_A).map(s => ({ ...s, group: 'A' })),
                      ...Object.values(STUDENTS_B).map(s => ({ ...s, group: 'B' }))
                    ]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.id}) [Group {s.group}]
                        </option>
                      ))
                    }
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1.5">Limit Type</label>
                  <div className="flex gap-2">
                    <select
                      value={overrideMode}
                      onChange={(e) => {
                        setOverrideMode(e.target.value);
                        if (e.target.value === "unlimited") {
                          setOverrideDuration("");
                        } else {
                          setOverrideDuration("120");
                        }
                      }}
                      className="flex-1 border border-stone-300 p-2 text-sm bg-white focus:ring-1 focus:ring-[#b87333] outline-none"
                    >
                      <option value="unlimited">No Time Limit</option>
                      <option value="limited">Custom limit (min)</option>
                    </select>
                    {overrideMode === "limited" && (
                      <input
                        type="number"
                        placeholder="Mins"
                        value={overrideDuration}
                        onChange={(e) => setOverrideDuration(e.target.value)}
                        className="w-18 border border-stone-300 p-2 text-sm bg-white focus:ring-1 focus:ring-[#b87333] outline-none font-mono"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1.5">Language</label>
                  <select
                    value={overrideLanguage}
                    onChange={(e) => setOverrideLanguage(e.target.value as 'default' | 'ml')}
                    className="w-full border border-stone-300 p-2 text-sm bg-white focus:ring-1 focus:ring-[#b87333] outline-none font-medium"
                  >
                    <option value="default">Default (English/Tamil)</option>
                    <option value="ml">Malayalam (മലയാളം)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center space-x-2">
                    <input 
                      type="checkbox"
                      id="chkAccessAfterStop"
                      checked={overrideCanAccessAfterStop}
                      onChange={(e) => setOverrideCanAccessAfterStop(e.target.checked)}
                      className="rounded text-[#b87333] focus:ring-[#b87333]"
                    />
                    <label htmlFor="chkAccessAfterStop" className="text-xs text-stone-600 font-medium cursor-pointer select-none">Allow after stop</label>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!overrideStudentId) {
                        alert("Please select a student.");
                        return;
                      }

                      const isUnlimited = overrideMode === "unlimited";
                      let durationInt = 120;
                      if (!isUnlimited) {
                        durationInt = parseInt(overrideDuration) || 0;
                        if (durationInt <= 0) {
                          alert("Please enter a valid duration in minutes.");
                          return;
                        }
                      }

                      const currentOverrides = editingQuiz.studentOverrides || {};
                      const updatedOverrides = {
                        ...currentOverrides,
                        [overrideStudentId]: {
                          hasNoTimeLimit: isUnlimited,
                          durationMinutes: isUnlimited ? 0 : durationInt,
                          canAccessAfterStop: overrideCanAccessAfterStop,
                          language: overrideLanguage
                        }
                      };

                      setEditingQuiz({
                        ...editingQuiz,
                        studentOverrides: updatedOverrides
                      });

                      // Clear selectors
                      setOverrideStudentId("");
                      setOverrideMode("unlimited");
                      setOverrideDuration("");
                      setOverrideCanAccessAfterStop(false);
                      setOverrideLanguage('default');
                    }}
                    className="w-full bg-[#5a5a40] hover:bg-stone-800 text-white font-bold uppercase tracking-widest text-xs py-2 px-4 transition-colors rounded-sm shadow-xs h-[38px]"
                  >
                    Apply Override
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Offline Student Answers Registry */}
        {editingQuiz.isOffline && (
          <div className="bg-white border border-stone-200 p-6 rounded-sm shadow-sm space-y-4">
            <h4 className="text-sm font-bold uppercase tracking-widest text-[#5a5a40] flex items-center border-b pb-3 border-stone-100">
              <Globe className="w-4 h-4 mr-2 text-[#b87333]" />
              Offline Student Answers Registry (Admin Only)
            </h4>
            <p className="text-xs text-stone-500 leading-relaxed">
              Since this is an offline exam, students cannot take it online. Enter each student's offline answers in the format <strong className="font-mono bg-stone-100 px-1 py-0.5 rounded text-stone-850">Q1-A Q2-B</strong> below to evaluate their score and publish their results. Use <strong className="font-mono bg-stone-100 px-1 py-0.5 rounded text-stone-850">Q6-N</strong> to indicate that question 6 was unattended/skipped.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#fcfaf7] border border-stone-200/60 p-5 rounded-sm">
              <div>
                <div className="mb-4">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-2">
                    1. Select Student
                  </label>
                  <select
                    value={offlineStudentId}
                    onChange={(e) => {
                      setOfflineStudentId(e.target.value);
                      setOfflineSubmitSuccess('');
                      setOfflineSubmitError('');
                    }}
                    className="w-full border border-stone-300 p-2.5 text-sm bg-white focus:ring-1 focus:ring-[#b87333] outline-none"
                  >
                    <option value="">-- Choose student --</option>
                    {[
                      ...Object.values(STUDENTS_A).map(s => ({ ...s, group: 'A' })),
                      ...Object.values(STUDENTS_B).map(s => ({ ...s, group: 'B' }))
                    ]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.id}) [Group {s.group}]
                        </option>
                      ))
                    }
                  </select>
                </div>

                <div className="mb-4">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-2">
                    2. Enter Answers in Format Q1-A Q2-B ...
                  </label>
                  <p className="text-[10px] text-stone-500 mb-2 leading-tight">
                    Enter answers in format: <strong className="font-mono bg-stone-100 px-1 py-0.5 rounded text-stone-850 font-semibold text-stone-800">Q1-A Q2-B Q3-C</strong>. Spaces, newlines, and commas are fully supported. Use <strong className="font-mono bg-stone-100 px-1 py-0.5 rounded text-stone-850 font-semibold text-stone-800 font-bold">Q6-N</strong> for unattended questions.
                  </p>
                  <textarea
                    rows={4}
                    value={offlineAnswersRaw}
                    onChange={(e) => {
                      setOfflineAnswersRaw(e.target.value);
                      setOfflineSubmitSuccess('');
                      setOfflineSubmitError('');
                    }}
                    placeholder="Example: Q1-A Q2-C Q3-B Q4-D Q5-N"
                    className="w-full border border-stone-300 p-3 text-sm font-mono focus:ring-1 focus:ring-[#b87333] bg-white outline-none rounded-sm"
                  />
                </div>

                {offlineSubmitError && (
                  <div className="text-xs text-rose-600 font-bold mb-3 p-2.5 bg-rose-50 border border-rose-200 rounded-sm">
                    {offlineSubmitError}
                  </div>
                )}
                {offlineSubmitSuccess && (
                  <div className="text-xs text-emerald-700 font-bold mb-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-sm">
                    {offlineSubmitSuccess}
                  </div>
                )}
              </div>

              <div className="border border-stone-200 rounded-sm bg-white p-4 flex flex-col justify-between shadow-xs">
                <div>
                  <h5 className="text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-2 flex items-center justify-between border-b pb-2 border-stone-200">
                    <span>Live Answer Extraction Preview</span>
                    <span className="text-[10px] bg-[#b87333]/15 text-[#b87333] px-2 py-0.5 font-bold font-mono">
                      {Object.keys(getParsedOfflineAnswers()).length} parsed
                    </span>
                  </h5>

                  <div className="max-h-[160px] overflow-y-auto divide-y divide-stone-100 text-[11px] pr-1 md:scrollbar-thin">
                    {(() => {
                      const parsed = getParsedOfflineAnswers();
                      return editingQuiz.questions.map((q, qIndex) => {
                        const studentAns = parsed[qIndex];
                        const isCorrect = studentAns === q.correctAnswer;
                        const hasAns = !!studentAns;

                        return (
                          <div key={qIndex} className="flex justify-between items-center py-1.5 font-sans">
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-stone-500 font-bold">Q{qIndex + 1}:</span>
                              <span className="text-stone-700 truncate max-w-[150px] italic">
                                {q.questionText}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2 font-mono text-[10px]">
                              <span className="text-stone-400">Key: <strong className="text-stone-800 font-bold">{q.correctAnswer}</strong></span>
                              {hasAns ? (
                                <span className={`px-1.5 py-0.5 font-bold rounded-xs flex items-center gap-0.5 ${
                                  isCorrect 
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                                    : studentAns === 'N'
                                      ? 'bg-stone-100 text-stone-600 border border-stone-200'
                                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                                }`}>
                                  Given: <strong className="font-black text-xs text-stone-900">{studentAns === 'N' ? 'N (Unattended)' : studentAns}</strong>
                                  <span>{isCorrect ? "✅" : studentAns === 'N' ? "⚪" : "❌"}</span>
                                </span>
                              ) : (
                                <span className="text-stone-400 italic">No ans</span>
                              )}
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>

                <div className="mt-4 border-t pt-3 border-stone-200 flex justify-between items-center bg-stone-50 p-2.5 rounded-sm">
                  <div>
                    <span className="text-[9px] font-bold text-stone-500 uppercase tracking-wider block">Calculated Marks</span>
                    <span className="font-mono text-base font-bold text-[#b87333]">
                      {(() => {
                        const parsed = getParsedOfflineAnswers();
                        let score = 0;
                        editingQuiz.questions.forEach((q, idx) => {
                          if (parsed[idx] === q.correctAnswer) {
                            score++;
                          }
                        });
                        return `${score} / ${editingQuiz.questions.length}`;
                      })()}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveOfflineAttemptFromEdit}
                    className="bg-[#5a5a40] hover:bg-stone-800 text-white font-bold uppercase tracking-widest text-[10px] py-2 px-4 transition-colors rounded-sm shadow-xs flex items-center gap-1.5 cursor-pointer h-9"
                  >
                    <Save className="h-3.5 w-3.5" /> Save Score
                  </button>
                </div>
              </div>
            </div>

            {/* Already Registered Offline Results for this Quiz */}
            <div className="border border-stone-200 rounded-sm bg-white p-4">
              <h5 className="text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-3 pb-2 border-b border-stone-100">
                Registered Offline Student Scores ({quizLogs.filter(log => log.isCompleted).length})
              </h5>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-stone-600">
                  <thead>
                    <tr className="bg-stone-50 text-[10px] uppercase font-bold text-stone-500 tracking-wider border-b border-stone-200">
                      <th className="p-2.5 pl-3">Student Name</th>
                      <th className="p-2.5">Reg Number</th>
                      <th className="p-2.5">Score</th>
                      <th className="p-2.5">Saved At</th>
                      <th className="p-2.5 pr-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {loadingQuizLogs ? (
                      <tr>
                        <td colSpan={5} className="p-4 text-center text-stone-400 italic">Loading scores...</td>
                      </tr>
                    ) : quizLogs.filter(log => log.isCompleted).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-4 text-center text-stone-400 italic">No offline scores registered yet for this quiz.</td>
                      </tr>
                    ) : (
                      quizLogs.filter(log => log.isCompleted).map((log) => (
                        <tr key={log.id} className="hover:bg-stone-50">
                          <td className="p-2.5 pl-3 font-semibold text-stone-850">{log.studentName}</td>
                          <td className="p-2.5 font-mono text-stone-500">{log.registrationNumber}</td>
                          <td className="p-2.5 font-mono text-[#b87333] font-bold">
                            {log.score ?? 0} / {editingQuiz.questions.length}
                          </td>
                          <td className="p-2.5 font-mono text-stone-400 text-[10px]">
                            {log.lastUpdatedAt ? new Date(log.lastUpdatedAt).toLocaleString() : 'N/A'}
                          </td>
                          <td className="p-2.5 pr-3 text-right">
                            <button
                              type="button"
                              onClick={async () => {
                                if (window.confirm(`Are you sure you want to delete the offline score for ${log.studentName}?`)) {
                                  if (currentUser?.role !== 'admin') {
                                    alert("Unauthorized: Administrator access required.");
                                    return;
                                  }
                                  const password = window.prompt("Security Check: Enter Password to delete offline score:");
                                  if (password !== "onemoment150905" && password !== "Onemoment150905") {
                                    alert("Unauthorized: Incorrect password. Deletion cancelled.");
                                    return;
                                  }
                                  try {
                                    await deleteQuizAttempt(log.id);
                                    // Reload
                                    const logs = await getAllQuizAttempts(editingQuiz.id);
                                    setQuizLogs(logs);
                                  } catch (e: any) {
                                    alert("Failed to delete score: " + e.message);
                                  }
                                }
                              }}
                              className="text-rose-600 hover:text-rose-800 text-[10px] uppercase tracking-widest font-bold cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Modular Grid Editor */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Question Navigator */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-stone-200 p-4 rounded-sm flex flex-col h-[600px]">
              <div className="flex justify-between items-center pb-3 border-b border-stone-100 mb-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-stone-500">
                  Questions ({editingQuiz.questions.length})
                </span>
                <button 
                  onClick={handleAddQuestion}
                  className="flex items-center text-[10px] font-bold uppercase tracking-widest text-[#b87333] hover:text-[#a6682e] border border-[#b87333]/20 hover:border-[#b87333] px-2 py-1 rounded-sm bg-[#fcfaf7]"
                >
                  <Plus className="w-3 h-3 mr-1" /> Add Question
                </button>
              </div>
              
              {/* Scrollable Questions Grid */}
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 md:scrollbar-thin">
                {editingQuiz.questions.map((q, idx) => {
                  const isActive = editingQuizSelectIndex === idx;
                  return (
                    <div 
                      key={idx}
                      onClick={() => setEditingQuizSelectIndex(idx)}
                      className={`group flex items-center justify-between p-2.5 border rounded-sm cursor-pointer transition-all ${
                        isActive 
                          ? 'bg-[#fcfaf7] border-[#b87333] text-[#b87333]' 
                          : 'bg-white border-stone-150 hover:bg-stone-50 text-stone-700'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs font-bold w-6 text-stone-400">Q{idx + 1}</span>
                        <span className="text-xs truncate max-w-[150px] font-serif italic">
                          {q.questionText || <span className="text-stone-300 italic">No question text</span>}
                        </span>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-sm font-bold bg-stone-100 text-stone-600 border border-stone-200 uppercase">
                          Ans: {q.correctAnswer || '-'}
                        </span>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteQuestion(idx);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-sm transition-all"
                          title="Delete this question"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bulk Malayalam Questions Import Card */}
            <div className="bg-stone-50 border border-stone-200 p-4 rounded-sm shadow-xs space-y-3">
              <div className="flex items-center space-x-1.5 text-teal-850">
                <Globe className="w-4 h-4 text-teal-700" />
                <h4 className="font-serif font-bold text-sm">Bulk Malayalam Import</h4>
              </div>
              <p className="text-[11px] text-stone-600 leading-relaxed">
                Paste the same questions in Malayalam with options using exact formatting. They will map index-by-index to the existing questions, keeping the same answer key!
              </p>
              <textarea
                value={bulkMalayalamText}
                onChange={(e) => setBulkMalayalamText(e.target.value)}
                rows={5}
                className="w-full border border-stone-300 p-2.5 text-xs font-mono bg-white focus:ring-1 focus:ring-teal-600 outline-none rounded-xs"
                placeholder="e.g.&#10;### 1. ചോദ്യം ഇവിടെ എഴുതുക&#10;&#10;A) ഓപ്ഷൻ എ&#10;B) ഓപ്ഷൻ ബി&#10;C) ഓപ്ഷൻ സി&#10;D) ഓപ്ഷൻ ഡി"
              />
              <button
                type="button"
                onClick={() => handleParseMalayalamQuestions(bulkMalayalamText)}
                className="w-full bg-teal-800 hover:bg-teal-900 text-white font-bold uppercase tracking-widest text-[10px] py-2 transition-colors rounded-sm cursor-pointer shadow-xs"
              >
                Parse & Merge Translations
              </button>
            </div>
          </div>

          {/* Question Editor Details Panel */}
          <div className="lg:col-span-8 bg-white border border-stone-200 p-6 rounded-sm space-y-5 shadow-xs">
            {currentQ ? (
              <>
                <div className="flex justify-between items-center border-b border-stone-100 pb-3">
                  <h3 className="font-serif font-black italic text-lg text-stone-800">
                    Question Details <span className="font-mono font-normal text-stone-400 text-sm ml-1">(#{editingQuizSelectIndex + 1})</span>
                  </h3>
                  <button 
                    onClick={() => handleDeleteQuestion(editingQuizSelectIndex)}
                    className="flex items-center text-[10px] font-bold uppercase tracking-widest text-rose-600 hover:text-[#cc0000] hover:bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-xs"
                  >
                    <Trash className="w-3 h-3 mr-1" /> Delete Question
                  </button>
                </div>

                {/* Question text textarea */}
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1.5">Question Text (English & Tamil)</label>
                  <textarea 
                    value={currentQ.questionText || ''} 
                    onChange={(e) => handleEditQuestionText(e.target.value)}
                    className="w-full h-24 border border-stone-300 p-2.5 text-sm font-serif leading-relaxed focus:ring-1 focus:ring-[#b87333] outline-none rounded-xs"
                    placeholder="Enter question text here..."
                  />
                </div>

                {/* Malayalam Question text textarea */}
                <div className="pt-1">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-teal-800 mb-1.5">Question Text (Malayalam Override)</label>
                  <textarea 
                    value={currentQ.questionText_ml || ''} 
                    onChange={(e) => {
                      if (!editingQuiz) return;
                      const updatedQs = [...editingQuiz.questions];
                      updatedQs[editingQuizSelectIndex] = {
                        ...updatedQs[editingQuizSelectIndex],
                        questionText_ml: e.target.value
                      };
                      setEditingQuiz({ ...editingQuiz, questions: updatedQs });
                    }}
                    className="w-full h-20 border border-stone-300 p-2.5 text-sm font-serif leading-relaxed focus:ring-1 focus:ring-teal-600 outline-none rounded-xs"
                    placeholder="Enter Malayalam question translation here (optional)..."
                  />
                </div>

                {/* MCQ Options */}
                <div className="space-y-3">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-0.5">Define Multiple-Choice Options</label>
                  
                  {['A', 'B', 'C', 'D'].map((key) => (
                    <div key={key} className="flex items-center space-x-3">
                      <span className={`w-8 h-8 rounded-full font-mono font-bold text-xs flex items-center justify-center border transition-all ${
                        currentQ.correctAnswer === key 
                          ? 'bg-[#b87333] text-white border-[#b87333]' 
                          : 'bg-stone-50 text-stone-600 border-stone-200'
                      }`}>
                        {key}
                      </span>
                      <input 
                        type="text" 
                        value={currentQ.options?.[key] || ''} 
                        onChange={(e) => handleEditOptionText(key, e.target.value)}
                        className="flex-1 border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none rounded-xs"
                        placeholder={`Option ${key} text`}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center space-x-2 pt-1">
                  <input 
                    type="checkbox"
                    id="showMlFields"
                    checked={showMlFields}
                    onChange={(e) => setShowMlFields(e.target.checked)}
                    className="rounded text-teal-700 focus:ring-teal-600"
                  />
                  <label htmlFor="showMlFields" className="text-xs text-stone-600 font-bold uppercase tracking-wider cursor-pointer">Show Malayalam Option Overrides</label>
                </div>

                {showMlFields && (
                  <div className="space-y-3 pl-4 border-l-2 border-teal-600/30">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-teal-800 mb-0.5">Malayalam Option Overrides (Optional)</label>
                    {['A', 'B', 'C', 'D'].map((key) => (
                      <div key={key} className="flex items-center space-x-3">
                        <span className="font-bold text-stone-500 text-xs w-10 shrink-0">{key} (ML):</span>
                        <input 
                          type="text" 
                          value={currentQ.options_ml?.[key] || ''} 
                          onChange={(e) => {
                            if (!editingQuiz) return;
                            const updatedQs = [...editingQuiz.questions];
                            updatedQs[editingQuizSelectIndex] = {
                              ...updatedQs[editingQuizSelectIndex],
                              options_ml: {
                                ...(updatedQs[editingQuizSelectIndex].options_ml || {}),
                                [key]: e.target.value
                              }
                            };
                            setEditingQuiz({ ...editingQuiz, questions: updatedQs });
                          }}
                          className="flex-1 border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-teal-600 outline-none rounded-xs"
                          placeholder={`Option ${key} Malayalam text`}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Correct Answer Section */}
                <div className="pt-4 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1">Set Correct Answer Keys</label>
                    <p className="text-[11px] text-stone-500 leading-normal max-w-sm">
                      Select one of the quick options or enter any string (like <b>A|B</b> for multiple valid answers) in the textbox.
                    </p>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Quick options A, B, C, D */}
                    <div className="flex space-x-1 bg-stone-50 p-1 border border-stone-200 rounded-sm">
                      {['A', 'B', 'C', 'D'].map((key) => (
                        <button 
                          key={key}
                          type="button"
                          onClick={() => handleEditCorrectAnswer(key)}
                          className={`w-8 h-8 rounded-sm font-mono font-bold text-xs transition-colors ${
                            currentQ.correctAnswer === key 
                              ? 'bg-[#1a1a1a] text-white' 
                              : 'text-stone-600 hover:bg-stone-150'
                          }`}
                        >
                          {key}
                        </button>
                      ))}
                    </div>
                    
                    {/* Raw Input field for overrides like A|B */}
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-stone-400 font-mono">Custom:</span>
                      <input 
                        type="text" 
                        value={currentQ.correctAnswer || ''} 
                        onChange={(e) => handleEditCorrectAnswer(e.target.value)}
                        className="w-20 border border-stone-300 px-2 py-1.5 text-center text-sm font-mono uppercase focus:ring-1 focus:ring-[#b87333] outline-none rounded-sm"
                        placeholder="A|B"
                        title="Enter any combinations or answers"
                      />
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-24 text-stone-400">
                <p>No question is selected. Choose or add a question from the left sidebar navigator.</p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Save / Cancel Action Bar */}
        <div className="bg-[#fcfaf7] border border-[#b87333]/15 p-4 rounded-sm shadow-xs flex justify-end gap-3 mt-6">
          <button 
            type="button"
            onClick={() => {
              if (window.confirm("Discard all draft edits for this quiz?")) {
                setEditingQuiz(null);
              }
            }}
            className="px-5 py-2.5 border border-stone-300 text-stone-600 hover:bg-stone-50 text-xs font-bold uppercase tracking-widest rounded-sm transition-colors cursor-pointer"
          >
            Cancel / Discard
          </button>
          <button 
            type="button"
            onClick={handleSaveEditedQuiz}
            className="flex items-center px-6 py-2.5 bg-[#b87333] text-white hover:bg-[#a6682e] text-xs font-bold uppercase tracking-widest rounded-sm transition-colors shadow-sm cursor-pointer"
          >
            <Save className="w-4 h-4 mr-1.5" /> Save Changes
          </button>
        </div>
      </div>
    );
  }

  // View: Add New Quiz (Admin)
  if (isAddingQuiz) {
    return (
      <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 font-sans">
        <button onClick={() => setIsAddingQuiz(false)} className="text-[#b87333] mb-4 text-sm font-bold flex items-center hover:underline">
          <ChevronLeft className="w-4 h-4 mr-1" /> Back
        </button>
        <h2 className="text-2xl font-bold mb-4 font-serif italic text-stone-800">Add New Quiz via Text</h2>
        <div className="bg-white border border-stone-200 p-6 shadow-sm space-y-4">
          <p className="text-sm text-stone-500 mb-2">Paste questions in this exact format:<br/>
          <code>### 1. Question text?<br/><br/>A) Option1<br/>B) Option2<br/>C) Option3<br/>D) Option4</code>
          </p>
          <input 
            type="text" 
            placeholder="Quiz Title" 
            value={newQuizTitle} 
            onChange={(e) => setNewQuizTitle(e.target.value)}
            className="w-full border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1 ${newQuizHasNoTimeLimit ? 'text-stone-400' : 'text-[#5a5a40]'}`}>
                Duration (Minutes)
              </label>
              <input 
                type="number" 
                placeholder={newQuizHasNoTimeLimit ? "UnlimitedTime (Timer Disabled)" : "Duration in Minutes (e.g. 120)"} 
                value={newQuizHasNoTimeLimit ? "" : newQuizDuration} 
                onChange={(e) => setNewQuizDuration(e.target.value)}
                disabled={newQuizHasNoTimeLimit}
                className="w-full border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none disabled:bg-stone-50 disabled:text-stone-400 font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1">No. of Questions (Optional)</label>
              <input 
                type="number" 
                placeholder="Limit number of questions (e.g. 50)" 
                value={newQuizNoOfQuestions} 
                onChange={(e) => setNewQuizNoOfQuestions(e.target.value)}
                className="w-full border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none"
              />
            </div>
          </div>
          <div className="space-y-3 p-2 border-t border-b border-stone-100 py-4">
            <div className="flex flex-col sm:flex-row gap-6">
              <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={newQuizHasNoTimeLimit} 
                  onChange={(e) => setNewQuizHasNoTimeLimit(e.target.checked)}
                  className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                />
                <span className="text-rose-700 font-bold">No Time Limit (Unlimited Time)</span>
              </label>

              {!newQuizHasNoTimeLimit && (
                <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={newQuizShowTimer} 
                    onChange={(e) => setNewQuizShowTimer(e.target.checked)}
                    className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                  />
                  <span>Show Timer</span>
                </label>
              )}

              <label className="flex items-center space-x-2 text-stone-700 text-sm cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={newQuizShowDurationInPortal} 
                  onChange={(e) => setNewQuizShowDurationInPortal(e.target.checked)}
                  className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                />
                <span>Show time duration in portal dashboard</span>
              </label>
            </div>

            {newQuizShowTimer && !newQuizHasNoTimeLimit && (
              <div className="pl-6 pt-2 pb-2 flex flex-col sm:flex-row gap-6 border-l-2 border-[#b87333]/20">
                <span className="text-xs text-stone-500 uppercase tracking-widest font-bold self-center">Display format:</span>
                <label className="flex items-center space-x-2 text-stone-600 text-sm cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={newQuizShowTimerHrs} 
                    onChange={(e) => setNewQuizShowTimerHrs(e.target.checked)}
                    className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                  />
                  <span>hrs</span>
                </label>
                <label className="flex items-center space-x-2 text-stone-600 text-sm cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={newQuizShowTimerMins} 
                    onChange={(e) => setNewQuizShowTimerMins(e.target.checked)}
                    className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                  />
                  <span>minutes</span>
                </label>
                <label className="flex items-center space-x-2 text-stone-600 text-sm cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={newQuizShowTimerSecs} 
                    onChange={(e) => setNewQuizShowTimerSecs(e.target.checked)}
                    className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                  />
                  <span>seconds</span>
                </label>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-6 mt-3 pt-3 border-t border-stone-100">
              <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={newQuizIsOffline} 
                  onChange={(e) => setNewQuizIsOffline(e.target.checked)}
                  className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                />
                <span className="text-[#b87333]">Offline Exam Only (No live test)</span>
              </label>

              {newQuizIsOffline && (
                <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={newQuizResultsReleased} 
                    onChange={(e) => setNewQuizResultsReleased(e.target.checked)}
                    className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  <span className="text-emerald-700">Release Results Immediately</span>
                </label>
              )}
            </div>
          </div>
          <textarea
            placeholder="Paste raw questions here..."
            className="w-full h-64 border border-stone-300 p-2 flex-col font-mono text-xs focus:ring-1 focus:ring-[#b87333] outline-none"
            value={newQuizRawText}
            onChange={(e) => setNewQuizRawText(e.target.value)}
          />
          <textarea
            placeholder="Paste answer key here (e.g. 1-A \n 2-C)"
            className="w-full h-32 border border-stone-300 p-2 flex-col font-mono text-xs focus:ring-1 focus:ring-[#b87333] outline-none"
            value={newQuizRawKeys}
            onChange={(e) => setNewQuizRawKeys(e.target.value)}
          />
          <div className="flex gap-3 pt-2">
            <button 
              type="button"
              onClick={() => setIsAddingQuiz(false)} 
              className="px-5 py-2.5 border border-stone-300 text-stone-600 hover:bg-stone-50 text-xs font-bold uppercase tracking-widest rounded-sm transition-colors cursor-pointer"
            >
              Cancel / Back
            </button>
            <button 
              onClick={parseQuizAdmin} 
              className="bg-[#b87333] text-white px-5 py-2 font-bold uppercase tracking-wider text-xs hover:bg-[#a6682e] transition-colors rounded-sm cursor-pointer"
            >
              Parse & Save Quiz
            </button>
          </div>
        </div>
      </div>
    );
  }

  function getParsedOfflineAnswers() {
    const parsed: Record<number, string> = {};
    const activeQ = editingQuiz || viewingLogsForQuiz;
    if (!activeQ) return parsed;
    const matches = [...offlineAnswersRaw.matchAll(/Q?(\d+)\s*[-.:]?\s*([A-DN])\b/gi)];
    for (const match of matches) {
      const qNum = parseInt(match[1]);
      const option = match[2].toUpperCase();
      const idx = qNum - 1;
      if (idx >= 0 && idx < activeQ.questions.length) {
        parsed[idx] = option;
      }
    }
    return parsed;
  }

  // Note: Attempt and Completed Quiz blocks have been moved higher up in the component rendering sequence.

  // View: Overview Dashboard
  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 font-sans space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-[#1a1a1a]/10 pb-6 mb-6">
        <div>
          <h1 className="font-serif text-3xl font-black italic tracking-tight text-[#1a1a1a]">Exam Portal</h1>
          <p className="text-[#5a5a40] text-sm mt-1">Select an examination module to begin.</p>
        </div>
        {currentUser?.role === 'admin' && (
          <div className="mt-4 sm:mt-0 flex gap-2">
            <button 
              onClick={() => setIsEditingBanner(!isEditingBanner)}
              className="flex items-center bg-stone-100 text-stone-700 border border-stone-300 px-4 py-2 text-[10.5px] font-bold uppercase tracking-widest hover:bg-stone-200 transition-colors rounded-xs shadow-sm"
            >
              Settings
            </button>
            <button 
              onClick={() => setIsAddingQuiz(true)}
              className="flex items-center bg-[#1a1a1a] text-white px-4 py-2 text-[10.5px] font-bold uppercase tracking-widest hover:bg-[#b87333] transition-colors rounded-xs shadow-sm"
            >
              + Create New Quiz
            </button>
          </div>
        )}
      </div>

      {isEditingBanner && currentUser?.role === 'admin' && (
        <div className="bg-white border-2 border-[#b87333]/30 p-6 rounded-sm shadow-sm mb-6 space-y-5">
          <div className="flex justify-between items-center mb-1">
            <div>
              <h2 className="font-serif italic font-bold text-xl text-[#1a1a1a]">Exam Portal Popup & Support Settings</h2>
              <p className="text-xs text-stone-500 mt-0.5">Customize your bilingual entry popup dialog as well as local & WhatsApp registration support channels.</p>
            </div>
            <button onClick={() => setIsEditingBanner(false)}><X className="w-5 h-5 text-stone-400 hover:text-stone-800" /></button>
          </div>

          {/* Banner configuration */}
          <div className="space-y-3 bg-[#fcfaf7] p-4 border border-[#b87333]/15 rounded-sm">
            <h3 className="text-xs uppercase font-bold tracking-widest text-[#b87333]">Interactive On-Load Popup Settings</h3>
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <label className="flex items-center space-x-2 text-stone-800 cursor-pointer shrink-0 pb-2">
                <input 
                  type="checkbox" 
                  checked={bannerSettings.enabled}
                  onChange={(e) => setBannerSettings({...bannerSettings, enabled: e.target.checked})}
                  className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]" 
                />
                <span className="text-xs font-bold uppercase tracking-wider">Show On-Load Dialog</span>
              </label>
              <div className="w-full">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1">Popup Title (English)</label>
                <input
                  type="text"
                  value={bannerSettings.titleEn}
                  onChange={(e) => setBannerSettings({...bannerSettings, titleEn: e.target.value})}
                  className="w-full bg-white border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none"
                />
              </div>
              <div className="w-full">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1">Popup Title (Tamil)</label>
                <input
                  type="text"
                  value={bannerSettings.titleTa}
                  onChange={(e) => setBannerSettings({...bannerSettings, titleTa: e.target.value})}
                  className="w-full bg-white border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none"
                />
              </div>
            </div>
          </div>

          {/* Free WhatsApp Support Integration */}
          <div className="space-y-4 bg-[#fcfaf7] p-4 border border-[#b87333]/15 rounded-sm">
            <div className="flex justify-between items-center">
              <h3 className="text-xs uppercase font-bold tracking-widest text-[#b87333]">Free WhatsApp Registration Helpline</h3>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-mono px-2 py-0.5 font-bold uppercase rounded-sm">100% Free Support</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1 space-y-3">
                <label className="flex items-center space-x-2 text-[#1a1a1a] cursor-pointer mt-2 select-none">
                  <input 
                    type="checkbox" 
                    checked={bannerSettings.whatsappEnabled ?? true}
                    onChange={(e) => setBannerSettings({...bannerSettings, whatsappEnabled: e.target.checked})}
                    className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]" 
                  />
                  <span className="text-xs font-bold uppercase tracking-widest">Enable WhatsApp Help</span>
                </label>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1">Admin Phone Number</label>
                  <input
                    type="text"
                    placeholder="e.g. 861xxxxxxx (with Country Code)"
                    value={bannerSettings.whatsappNumber || ''}
                    onChange={(e) => setBannerSettings({...bannerSettings, whatsappNumber: e.target.value})}
                    className="w-full bg-white border border-stone-300 p-2 text-xs font-mono placeholder:font-sans focus:ring-1 focus:ring-[#b87333] outline-none"
                  />
                  <span className="text-[9px] text-stone-400 mt-1 block">Include country code without + or spaces (e.g., 91 for India).</span>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1">Pre-filled Chat Template Message</label>
                <textarea
                  placeholder="Template message content..."
                  value={bannerSettings.whatsappMessage || ''}
                  onChange={(e) => setBannerSettings({...bannerSettings, whatsappMessage: e.target.value})}
                  className="w-full bg-white border border-stone-300 p-2 text-xs font-sans h-[90px] focus:ring-1 focus:ring-[#b87333]0 outline-none resize-none"
                />
              </div>
            </div>
          </div>

          {/* Admin-only Helpline Mapping Access */}
          <div className="space-y-4 bg-[#fbf9f4] p-4 border border-amber-200/50 rounded-sm">
            <div className="flex justify-between items-center border-b border-amber-200/20 pb-2">
              <div>
                <h3 className="text-xs uppercase font-bold tracking-widest text-[#b87333]">🔐 Secure Student Registration Lookup Logs (Admin Audit Only)</h3>
                <p className="text-[10px] text-stone-500 mt-0.5">Students cannot view these logs. Matches are recorded here for easy admin registry maintenance.</p>
              </div>
              <button 
                onClick={loadHelplineLogs}
                type="button" 
                className="text-[10px] font-bold text-[#b87333] hover:underline flex items-center gap-1 bg-white border border-stone-200 px-2 py-1.5 rounded-sm shadow-xs cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingHelpline ? 'animate-spin' : ''}`} /> Refresh Database Logs
              </button>
            </div>

            {!loadingHelpline && helplineLogs.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-white p-3 rounded-sm border border-stone-200">
                <div className="bg-stone-50 p-2 rounded border border-stone-100 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-stone-800">{helplineLogs.length}</span>
                  <span className="text-[9px] uppercase font-bold text-stone-500 tracking-wider">Total Requests</span>
                </div>
                <div className="bg-emerald-50 p-2 rounded border border-emerald-100 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-emerald-700">{helplineLogs.filter(l => l.isVerified).length}</span>
                  <span className="text-[9px] uppercase font-bold text-emerald-600 tracking-wider">Verified/Mapped</span>
                </div>
                <div className="bg-rose-50 p-2 rounded border border-rose-100 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-rose-700">{helplineLogs.filter(l => !l.isVerified).length}</span>
                  <span className="text-[9px] uppercase font-bold text-rose-600 tracking-wider">Abandoned/Pending</span>
                </div>
                <div className="bg-teal-50 p-2 rounded border border-teal-100 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-teal-700">{helplineLogs.filter(l => l.matchedId).length}</span>
                  <span className="text-[9px] uppercase font-bold text-teal-600 tracking-wider">Linked to IDs</span>
                </div>
              </div>
            )}

            {loadingHelpline ? (
              <div className="text-center py-6 text-xs text-stone-500 font-medium">Checking Firebase and Loading helpline databases...</div>
            ) : helplineLogs.length === 0 ? (
              <div className="text-center py-6 text-xs text-stone-400 font-mono">No lookup requests logged yet in the database.</div>
            ) : (
              <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                <table className="w-full text-left text-xs bg-white border border-stone-200 rounded-sm">
                  <thead>
                    <tr className="bg-stone-50 text-[10px] uppercase font-bold tracking-wider text-stone-500 border-b border-stone-200 font-sans">
                      <th className="p-2">Date / Time</th>
                      <th className="p-2">Entered Name</th>
                      <th className="p-2">WhatsApp Phone</th>
                      <th className="p-2">Grp</th>
                      <th className="p-2">Email Input</th>
                      <th className="p-2">Verification Maps</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-medium font-sans">
                    {helplineLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-amber-50/20">
                        <td className="p-2 text-stone-500 font-mono text-[10px]">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="p-2 font-bold text-stone-900 text-xs">
                          {log.enteredName}
                        </td>
                        <td className="p-2 font-mono text-stone-700 text-xs select-all">
                          {log.enteredPhone}
                        </td>
                        <td className="p-2">
                          <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded-sm ${log.group === 'A' ? 'bg-indigo-55 text-indigo-700' : 'bg-semibold text-[#b87333]'}`}>
                            {log.group}
                          </span>
                        </td>
                        <td className="p-2 text-stone-600 text-xs select-all">
                          {log.enteredEmail || <span className="text-stone-400 italic">No email</span>}
                        </td>
                        <td className="p-2 text-[10.5px]">
                          <div className="flex flex-col gap-1">
                            <div>
                              {log.isVerified ? (
                                <span className="inline-flex items-center text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-sm">
                                  <CheckCircle className="h-2.5 w-2.5 mr-0.5 shrink-0" /> Verified (OTP Match!)
                                </span>
                              ) : (
                                <span className="inline-flex items-center text-[9px] font-bold text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded-sm">
                                  <Clock className="h-2.5 w-2.5 mr-0.5 shrink-0" /> OTP Abandoned
                                </span>
                              )}
                            </div>
                            <div>
                              {log.matchedId ? (
                                <span className="inline-flex items-center text-[9px] font-semibold text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded-sm" title={`Matched ID: ${log.matchedId}`}>
                                  🎯 ID: {log.matchedId} ({log.matchedName})
                                </span>
                              ) : (
                                <span className="inline-flex items-center text-[9px] font-semibold text-rose-800 bg-rose-50 px-1.5 py-0.5 rounded-sm">
                                  ⚠ Unmatched (Review details!)
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button 
              type="button"
              onClick={() => setIsEditingBanner(false)}
              className="px-6 py-2.5 border border-stone-300 text-stone-600 hover:bg-stone-50 text-[11px] font-bold uppercase tracking-widest rounded-sm transition-colors cursor-pointer"
            >
              Back / Cancel
            </button>
            <button 
              onClick={handleSaveBannerSettings}
              className="bg-[#b87333] text-white px-8 py-2.5 font-bold uppercase tracking-wider text-[11px] hover:bg-[#a6682e] transition-colors rounded-sm shadow-sm cursor-pointer"
            >
              Save All Settings
            </button>
          </div>
        </div>
      )}

      {quizzes.length === 0 ? (
        <div className="text-center py-20 bg-white border border-dashed border-stone-300">
          <BookOpen className="w-8 h-8 text-stone-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-stone-600 uppercase tracking-widest">No Quizzes Available</h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {quizzes.map(quiz => (
            <div key={quiz.id} className="bg-white border hover:border-[#b87333]/50 shadow-sm hover:shadow-md transition-all rounded-sm flex flex-col p-6">
              <h3 className="text-lg font-serif italic text-stone-800 mb-2 leading-tight pr-4">{quiz.title}</h3>
              <div className="flex items-center text-xs text-stone-500 font-mono mb-6 space-x-4 border-b border-stone-100 pb-3">
                {quiz.showDurationInPortal && (
                  <span className="flex items-center">
                    <Clock className="w-3.5 h-3.5 mr-1 text-[#b87333]" /> 
                    {quiz.hasNoTimeLimit ? "No Time Limit" : `${quiz.durationMinutes} min`}
                  </span>
                )}
                <span className="flex items-center"><Database className="w-3.5 h-3.5 mr-1 text-[#b87333]" /> {quiz.questions.length} questions</span>
                <span className={`flex items-center font-bold px-1.5 py-0.5 rounded-sm ${quiz.status === 'stopped' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
                  {quiz.status === 'stopped' ? 'STOPPED' : 'ACTIVE'}
                </span>
              </div>
              
              {currentUser?.role === 'admin' && (
                <div className="flex items-center justify-end space-x-2 mb-4 bg-[#fcfaf7] p-2 border border-[#b87333]/15 rounded-sm">
                  <span className="text-[9px] font-mono font-bold text-stone-400 uppercase tracking-wider mr-auto pl-1">Admin Panel</span>
                  <button 
                    onClick={() => loadQuizLogs(quiz)} 
                    className="flex items-center text-stone-700 hover:text-[#b87333] transition-colors text-[10px] uppercase tracking-widest font-bold px-2.5 py-1.5 bg-white border border-stone-200 hover:border-[#b87333]/30 rounded-sm shadow-xs"
                    title="View Exam Takers / Login Logs"
                  >
                    <User className="w-3 h-3 mr-1 text-[#b87333]" /> View Logs
                  </button>
                  <button 
                    onClick={() => handleStartEditQuiz(quiz)} 
                    className="flex items-center text-stone-700 hover:text-[#b87333] transition-colors text-[10px] uppercase tracking-widest font-bold px-2.5 py-1.5 bg-white border border-stone-200 hover:border-[#b87333]/30 rounded-sm shadow-xs"
                    title="Edit Quiz details and questions"
                  >
                    <Edit className="w-3 h-3 mr-1 text-[#b87333]" /> Edit
                  </button>
                  <button 
                    onClick={() => handleDeleteQuiz(quiz.id)} 
                    className="flex items-center text-rose-600 hover:text-white hover:bg-rose-600 hover:border-rose-600 transition-colors text-[10px] uppercase tracking-widest font-bold px-2.5 py-1.5 bg-white border border-stone-200 rounded-sm shadow-xs"
                    title="Permanently Delete Quiz"
                  >
                    <Trash2 className="w-3 h-3 mr-1" /> Delete
                  </button>
                </div>
              )}
              
              <div className="mt-auto pt-4 border-t border-stone-100 flex flex-col space-y-3">
                {quiz.isOffline ? (
                  <div className="flex flex-col space-y-3 w-full p-3 bg-stone-50 border border-stone-200 rounded-sm">
                    <div className="text-center">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#b87333] mb-1 block">
                        <Globe className="w-3.5 h-3.5 inline mr-1" /> Offline Exam
                      </span>
                      {quiz.resultsReleased ? (
                        <span className="text-emerald-700 text-xs font-bold uppercase tracking-wider">
                          <CheckCircle className="w-3.5 h-3.5 inline mr-1" /> Results Released
                        </span>
                      ) : (
                        <span className="text-stone-500 text-xs font-bold uppercase tracking-wider">
                          <Clock className="w-3.5 h-3.5 inline mr-1" /> Results Releasing Soon
                        </span>
                      )}
                    </div>
                    {quiz.resultsReleased && (
                       showRegInputFor === quiz.id ? (
                        <div className="flex flex-col space-y-2 slide-down mt-2 border-t border-stone-200 pt-3">
                          <input 
                            type="text"
                            placeholder="Enter Reg Number"
                            className="border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none font-mono placeholder:font-sans uppercase text-center"
                            value={quizRegNums[quiz.id] || ''}
                            onChange={(e) => setQuizRegNums(prev => ({ ...prev, [quiz.id]: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleStartQuiz(quiz);
                            }}
                            autoFocus
                          />
                          <div className="flex gap-2">
                            <button 
                              onClick={() => setShowRegInputFor(null)}
                              className="bg-stone-200 hover:bg-stone-300 text-stone-700 py-2 px-3 flex items-center justify-center text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors"
                            >
                              Cancel
                            </button>
                            <button 
                              onClick={() => handleStartQuiz(quiz)}
                              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 flex items-center justify-center text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors"
                            >
                              View Result
                            </button>
                          </div>
                        </div>
                       ) : (
                         <button 
                            onClick={() => setShowRegInputFor(quiz.id)}
                            className="w-full bg-[#1a1a1a] hover:bg-[#b87333] text-white py-2 flex items-center justify-center text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors mt-2"
                         >
                           Lookup Offline Score
                         </button>
                       )
                    )}
                  </div>
                ) : showRegInputFor === quiz.id ? (
                  <div className="flex flex-col space-y-3 slide-down">
                    <input 
                      type="text"
                      placeholder="Enter Reg Number (e.g. XXXXXX)"
                      className="border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none font-mono placeholder:font-sans uppercase"
                      value={quizRegNums[quiz.id] || ''}
                      onChange={(e) => setQuizRegNums(prev => ({ ...prev, [quiz.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleStartQuiz(quiz);
                        }
                      }}
                      autoFocus
                    />
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setShowRegInputFor(null)}
                        className="bg-stone-100 hover:bg-stone-200 text-stone-700 py-2.5 px-3 flex items-center justify-center text-[11px] font-bold uppercase tracking-widest rounded-sm transition-colors"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={() => handleStartQuiz(quiz)}
                        className="flex-1 bg-[#1a1a1a] hover:bg-[#b87333] text-white py-2.5 flex items-center justify-center text-[11px] font-bold uppercase tracking-widest rounded-sm transition-colors"
                      >
                        <Play className="w-3.5 h-3.5 mr-1.5" /> Start Exam
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col space-y-2 w-full">
                    <button 
                      onClick={() => setShowRegInputFor(quiz.id)}
                      className="w-full bg-[#1a1a1a] hover:bg-[#b87333] text-white py-2.5 flex items-center justify-center text-[11px] font-bold uppercase tracking-widest rounded-sm transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 mr-1.5" /> Start the quiz now
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Forgot registration helpline */}
      <ForgotRegistration />

      {/* Quiz Logs Modal (Admin) */}
      {viewingLogsForQuiz && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs z-[60] flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease_out]">
          <div className="bg-white border text-left max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-[scaleIn_0.2s_ease_out]">
            <div className="sticky top-0 bg-[#fcfaf7] border-b border-[#b87333]/20 p-5 flex justify-between items-start z-10">
              <div>
                <h2 className="font-serif italic font-bold text-xl text-[#1a1a1a] flex items-center gap-2">
                  <User className="h-5 w-5 text-[#b87333]" />
                  Exam Takers / Login Logs
                </h2>
                <p className="text-xs text-stone-500 mt-1 font-mono">Quiz: {viewingLogsForQuiz.title}</p>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setShowPendingStudents(!showPendingStudents)}
                  className="text-[10px] font-bold uppercase tracking-widest text-[#b87333] hover:text-[#8a5626] transition-colors cursor-pointer border border-[#b87333]/20 px-3 py-1.5 bg-[#b87333]/5 rounded-sm"
                >
                  {showPendingStudents ? 'Hide Pending' : 'Show Pending'}
                </button>
                <button 
                  onClick={() => {
                    setViewingLogsForQuiz(null);
                    setShowPendingStudents(false);
                  }}
                  className="p-1 hover:bg-stone-200 text-stone-500 hover:text-stone-800 transition-colors rounded-sm cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-6">
              {showPendingStudents ? (
                (() => {
                  const allStudents = [
                    ...Object.values(STUDENTS_A).map(s => ({ ...s, group: 'A' })),
                    ...Object.values(STUDENTS_B).map(s => ({ ...s, group: 'B' }))
                  ];
                  const attemptMap = new Map();
                  quizLogs.forEach(log => attemptMap.set(log.registrationNumber, log));
                  const pendingStudents = allStudents.filter(s => !attemptMap.has(String(s.id)));

                  return (
                    <div>
                      <h3 className="text-sm font-bold uppercase tracking-widest text-stone-800 mb-2 flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#b87333]" /> Pending Students ({pendingStudents.length})
                      </h3>
                      <p className="text-xs text-stone-500 mb-6">The following students have not yet logged in or started this exam.</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto pr-2 pb-8 custom-scrollbar">
                        {pendingStudents.map(student => (
                          <div key={student.id} className="flex justify-between items-center p-3 border border-stone-200 rounded-sm bg-stone-50/50 hover:border-[#b87333]/30 transition-colors shadow-xs">
                            <div>
                              <div className="font-bold text-xs text-stone-800 uppercase">{student.name}</div>
                              <div className="text-[10px] text-stone-500 font-mono mt-1 tracking-widest">REG: {student.id} &bull; GRP {student.group}</div>
                            </div>
                            <div className="text-[9px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded-sm">
                              Not Started
                            </div>
                          </div>
                        ))}
                        {pendingStudents.length === 0 && (
                          <div className="col-span-full p-8 text-center text-emerald-600 font-bold uppercase tracking-widest border border-dashed border-emerald-200 bg-emerald-50/50 rounded-sm">
                            <CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-emerald-500" />
                            All registered students have taken this exam.
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()
              ) : (
                <>
                  {/* Logs Sub-Tabs */}
                  <div className="flex border-b border-stone-200 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setLogsSubTab('view');
                    setOfflineSubmitSuccess('');
                    setOfflineSubmitError('');
                  }}
                  className={`py-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                    logsSubTab === 'view'
                      ? 'border-[#b87333] text-[#b87333] border-[#b87333]'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <Users className="h-4 w-4" /> Live Exam Logs ({quizLogs.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLogsSubTab('upload_offline');
                    setOfflineSubmitSuccess('');
                    setOfflineSubmitError('');
                  }}
                  className={`py-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                    logsSubTab === 'upload_offline'
                      ? 'border-[#b87333] text-[#b87333] border-[#b87333]'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <Plus className="h-4 w-4" /> Upload Offline Answers
                </button>
              </div>

              {logsSubTab === 'view' ? (
                <>
                  {!loadingQuizLogs && quizLogs.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                      <div className="bg-stone-50 border border-stone-200 p-3 rounded-sm text-center shadow-xs">
                        <div className="text-2xl font-bold text-stone-800">{quizLogs.length}</div>
                        <div className="text-[9px] uppercase font-bold text-stone-500 tracking-wider">Total Logins</div>
                      </div>
                      <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-sm text-center shadow-xs">
                        <div className="text-2xl font-bold text-emerald-700">{quizLogs.filter(a => a.isCompleted).length}</div>
                        <div className="text-[9px] uppercase font-bold text-emerald-600 tracking-wider">Completed Exam</div>
                      </div>
                      <div className="bg-amber-50 border border-amber-200 p-3 rounded-sm text-center shadow-xs">
                        <div className="text-2xl font-bold text-amber-700">{quizLogs.filter(a => !a.isCompleted).length}</div>
                        <div className="text-[9px] uppercase font-bold text-amber-600 tracking-wider">In-Progress</div>
                      </div>
                      <div className="bg-stone-100 border border-stone-200 p-3 rounded-sm flex items-center justify-center">
                        <button 
                          onClick={() => loadQuizLogs(viewingLogsForQuiz)}
                          className="flex flex-col items-center justify-center text-stone-500 hover:text-[#b87333] transition-colors cursor-pointer w-full h-full"
                        >
                          <RefreshCw className="h-5 w-5 mb-1" />
                          <span className="text-[9px] uppercase font-bold tracking-wider">Refresh</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {loadingQuizLogs ? (
                    <div className="text-center py-10 text-stone-500 text-sm">
                      <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#b87333]" />
                      Loading logs from database...
                    </div>
                  ) : quizLogs.length === 0 ? (
                    <div className="text-center py-12 border border-dashed border-stone-200 rounded-sm">
                      <Database className="h-8 w-8 text-stone-300 mx-auto mb-2" />
                      <p className="text-sm text-stone-500 font-mono">No students have started this exam yet.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-stone-200 rounded-sm shadow-xs">
                      <table className="w-full text-left text-xs bg-white">
                        <thead className="bg-[#fcfaf7] border-b border-stone-200">
                          <tr>
                            <th className="p-3 font-bold text-stone-600 uppercase tracking-widest text-[10px]">Student / Reg #</th>
                            <th className="p-3 font-bold text-stone-600 uppercase tracking-widest text-[10px]">Start Time</th>
                            <th className="p-3 font-bold text-stone-600 uppercase tracking-widest text-[10px]">Progress</th>
                            <th className="p-3 font-bold text-stone-600 uppercase tracking-widest text-[10px]">Total Marks</th>
                            <th className="p-3 font-bold text-stone-600 uppercase tracking-widest text-[10px]">Last Updated</th>
                            <th className="p-3 font-bold text-stone-600 uppercase tracking-widest text-[10px] text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {quizLogs.map(log => {
                            const regNum = log.registrationNumber ? String(log.registrationNumber).trim() : '';
                            const displayName = STUDENTS_A[regNum]?.name || 
                                                STUDENTS_B[regNum]?.name || 
                                                STUDENTS_A[Number(regNum)]?.name || 
                                                STUDENTS_B[Number(regNum)]?.name || 
                                                log.studentName || 
                                                'Unknown Student';

                            // Calculate correct answers count out of total
                            let correctCount = 0;
                            if (log.answers) {
                              Object.keys(log.answers).forEach(qIdxStr => {
                                const idx = parseInt(qIdxStr);
                                const q = viewingLogsForQuiz?.questions[idx];
                                if (q) {
                                  const ans = log.answers[idx];
                                  if (ans === q.correctAnswer) {
                                    correctCount += 1;
                                  }
                                }
                              });
                            }

                            const totalQuestions = viewingLogsForQuiz?.questions.length || 0;

                            return (
                              <tr key={log.id} className="hover:bg-stone-50/50">
                                <td className="p-3">
                                  <div className="font-sans font-bold text-stone-800 text-sm">
                                    {displayName}
                                  </div>
                                  <div className="font-mono text-xs text-[#b87333] mt-0.5 font-bold">
                                    Reg: {log.registrationNumber}
                                  </div>
                                </td>
                                <td className="p-3 font-mono text-stone-600">
                                  {new Date(log.startTime).toLocaleString()}
                                </td>
                                <td className="p-3">
                                  {log.isCompleted ? (
                                    <span className="inline-flex items-center text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 border border-emerald-200 rounded-sm">
                                      <CheckCircle className="w-3 h-3 mr-1" /> Submitted
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 border border-amber-200 rounded-sm">
                                      <Clock className="w-3 h-3 mr-1" /> Active ({Object.keys(log.answers || {}).length}/{viewingLogsForQuiz.questions.length})
                                    </span>
                                  )}
                                </td>
                                <td className="p-3">
                                  <div className="font-mono text-sm">
                                    <span className="font-bold text-[#b87333]">
                                      {correctCount}
                                    </span>
                                    <span className="text-stone-400 font-bold"> / {totalQuestions}</span>
                                  </div>
                                </td>
                                <td className="p-3 font-mono text-stone-500 text-[10px]">
                                  {new Date(log.lastUpdatedAt).toLocaleString()}
                                </td>
                                <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                                  {log.isCompleted ? (
                                    <>
                                      <button
                                        onClick={() => handleUnlockAttempt(log)}
                                        className="inline-flex items-center text-[9px] font-bold uppercase tracking-wider text-teal-800 bg-teal-50 hover:bg-teal-700 hover:text-white border border-teal-200 px-2 py-1 rounded-sm transition-all shadow-xs cursor-pointer"
                                        title="Let student resume with current answers"
                                      >
                                        Unlock (Resume)
                                      </button>
                                      <button
                                        onClick={() => handleResetAttempt(log)}
                                        className="inline-flex items-center text-[9px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 hover:bg-rose-700 hover:text-white border border-rose-200 px-2 py-1 rounded-sm transition-all shadow-xs cursor-pointer"
                                        title="Delete attempt completely so they start fresh"
                                      >
                                        Reset Fresh
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      onClick={() => handleForceSubmitAttempt(log)}
                                      className="inline-flex items-center text-[9px] font-bold uppercase tracking-wider text-stone-700 bg-stone-50 hover:bg-stone-700 hover:text-white border border-stone-200 px-2 py-1 rounded-sm transition-all shadow-xs cursor-pointer"
                                      title="Force submit active attempt"
                                    >
                                      Force Submit
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              ) : (
                /* UPLOAD OFFLINE ANSWERS VIEW */
                <div className="space-y-6">
                  {offlineSubmitSuccess && (
                    <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-sm font-sans flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-emerald-600" />
                      <span>{offlineSubmitSuccess}</span>
                    </div>
                  )}

                  {offlineSubmitError && (
                    <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-sm font-sans flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-rose-600" />
                      <span>{offlineSubmitError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <div className="mb-4">
                        <label className="block text-xs font-bold uppercase tracking-widest text-[#5a5a40] mb-2">
                          1. Select Student for Offline Answers
                        </label>
                        <select
                          value={offlineStudentId}
                          onChange={(e) => {
                            setOfflineStudentId(e.target.value);
                            setOfflineSubmitSuccess('');
                            setOfflineSubmitError('');
                          }}
                          className="w-full border border-stone-300 p-2 text-sm bg-white focus:ring-1 focus:ring-[#b87333] outline-none"
                        >
                          <option value="">-- Choose student who wrote offline --</option>
                          {[
                            ...Object.values(STUDENTS_A).map(s => ({ ...s, group: 'A' })),
                            ...Object.values(STUDENTS_B).map(s => ({ ...s, group: 'B' }))
                          ]
                            .sort((a, b) => a.name.localeCompare(b.name))
                            .map(s => (
                              <option key={s.id} value={s.id}>
                                {s.name} ({s.id}) [Group {s.group}]
                              </option>
                            ))
                          }
                        </select>
                      </div>

                      <div className="mb-4">
                        <label className="block text-xs font-bold uppercase tracking-widest text-[#5a5a40] mb-2">
                          2. Enter Answers in Format "1-A"
                        </label>
                        <p className="text-[11px] text-stone-500 mb-2 font-sans">
                          Type or paste answers. e.g. <strong className="font-mono bg-stone-100 px-1 py-0.5 rounded text-stone-850">1-A</strong>, <strong className="font-mono bg-stone-100 px-1 py-0.5 rounded text-stone-850">2-C</strong>. Use <strong className="font-mono bg-stone-100 px-1 py-0.5 rounded text-stone-850 font-bold">6-N</strong> for unattended/skipped. Multi-line, spacing, or custom delimiters like commas are automatically parsed.
                        </p>
                        <textarea
                          rows={6}
                          value={offlineAnswersRaw}
                          onChange={(e) => {
                            setOfflineAnswersRaw(e.target.value);
                            setOfflineSubmitSuccess('');
                            setOfflineSubmitError('');
                          }}
                          placeholder="Example:&#10;1-A&#10;2-C&#10;3-N&#10;4-D"
                          className="w-full border border-stone-300 p-3 text-sm font-mono focus:ring-1 focus:ring-[#b87333] bg-stone-50/50 outline-none rounded-sm min-h-[140px]"
                        />
                      </div>
                    </div>

                    <div className="border border-stone-200 rounded-sm bg-stone-50/30 p-4 flex flex-col justify-between">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-widest text-[#5a5a40] mb-2 flex items-center justify-between border-b pb-2 border-stone-200">
                          <span>Live Extraction Preview</span>
                          <span className="text-[10px] bg-[#b87333]/15 text-[#b87333] px-2 py-0.5 font-bold font-mono">
                            {Object.keys(getParsedOfflineAnswers()).length} parsed
                          </span>
                        </h4>

                        <div className="max-h-[200px] overflow-y-auto divide-y divide-stone-100 space-y-1 text-xs">
                          {(() => {
                            const parsed = getParsedOfflineAnswers();
                            return viewingLogsForQuiz.questions.map((q, qIndex) => {
                              const studentAns = parsed[qIndex];
                              const isCorrect = studentAns === q.correctAnswer;
                              const hasAns = !!studentAns;

                              return (
                                <div key={qIndex} className="flex justify-between items-center py-1.5 font-sans">
                                  <div className="flex items-center space-x-2">
                                    <span className="font-mono text-stone-500 font-bold">Q{qIndex + 1}:</span>
                                    <span className="text-stone-700 truncate max-w-[150px] italic text-[11px]">
                                      {q.questionText}
                                    </span>
                                  </div>
                                  <div className="flex items-center space-x-3 font-mono text-[11px]">
                                    <span className="text-stone-400">Key: <strong className="text-stone-800 font-bold">{q.correctAnswer}</strong></span>
                                    {hasAns ? (
                                      <span className={`px-1.5 py-0.5 font-bold rounded-xs flex items-center gap-0.5 ${
                                        isCorrect 
                                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
                                          : studentAns === 'N'
                                            ? 'bg-stone-100 text-stone-600 border border-stone-200'
                                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                                      }`}>
                                        Given: <strong className="font-black text-xs text-stone-900">{studentAns === 'N' ? 'N (Unattended)' : studentAns}</strong>
                                        <span>{isCorrect ? "✅" : studentAns === 'N' ? "⚪" : "❌"}</span>
                                      </span>
                                    ) : (
                                      <span className="text-stone-400 italic">No ans</span>
                                    )}
                                  </div>
                                </div>
                              );
                            });
                          })()}
                        </div>
                      </div>

                      {/* Summary score of preview */}
                      <div className="mt-4 border-t pt-3 border-stone-200 flex justify-between items-center bg-white p-3 border rounded-sm">
                        <div>
                          <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">Calculated Marks</span>
                          <span className="font-mono text-lg font-bold text-[#b87333]">
                            {(() => {
                              const parsed = getParsedOfflineAnswers();
                              let score = 0;
                              viewingLogsForQuiz.questions.forEach((q, idx) => {
                                if (parsed[idx] === q.correctAnswer) {
                                  score++;
                                }
                              });
                              return `${score} / ${viewingLogsForQuiz.questions.length}`;
                            })()}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!offlineStudentId) {
                              setOfflineSubmitError("Please select a student from the dropdown first.");
                              return;
                            }
                            const parsed = getParsedOfflineAnswers();
                            if (Object.keys(parsed).length === 0) {
                              setOfflineSubmitError("Please write at least one valid answer (e.g. 1-A) in the text field.");
                              return;
                            }

                            try {
                              setOfflineSubmitError("");
                              setOfflineSubmitSuccess("");
                              
                              const regNumUpper = offlineStudentId.toUpperCase();
                              const attemptId = `${viewingLogsForQuiz.id}_${regNumUpper}`;
                              
                              const studentObj = STUDENTS_A[parseInt(offlineStudentId)] || STUDENTS_B[parseInt(offlineStudentId)];
                              const studentName = studentObj ? studentObj.name : `Student #${offlineStudentId}`;
                              
                              // Calculate score
                              let scoreCount = 0;
                              viewingLogsForQuiz.questions.forEach((q, idx) => {
                                if (parsed[idx] === q.correctAnswer) {
                                  scoreCount++;
                                }
                              });

                              const offlineAttempt: QuizAttempt = {
                                id: attemptId,
                                quizId: viewingLogsForQuiz.id,
                                registrationNumber: regNumUpper,
                                studentName: studentName,
                                startTime: Date.now() - 30 * 60 * 1000, // 30 mins ago
                                remainingSeconds: 0,
                                answers: parsed,
                                isCompleted: true,
                                score: scoreCount,
                                totalMarks: viewingLogsForQuiz.questions.length,
                                lastUpdatedAt: new Date().toISOString()
                              };

                              await saveQuizAttempt(offlineAttempt);
                              setOfflineSubmitSuccess(`Successfully uploaded offline answers for ${studentName} (${regNumUpper})! Marks: ${scoreCount}/${viewingLogsForQuiz.questions.length}`);
                              setOfflineAnswersRaw("");
                              setOfflineStudentId("");
                              
                              // Reload quiz logs table
                              await loadQuizLogs(viewingLogsForQuiz);
                            } catch (e: any) {
                              console.error("Failed uploading offline entry:", e);
                              setOfflineSubmitError(`Failed to save to database: ${e.message || e}`);
                            }
                          }}
                          className="bg-[#5a5a40] hover:bg-stone-850 text-white font-bold uppercase tracking-widest text-[#e8e8e3] text-xs py-2 px-4 transition-colors rounded-sm shadow-xs flex items-center gap-1.5 cursor-pointer h-10"
                        >
                          <Save className="h-4 w-4" /> Save Offline Attempt
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              </>
              )}

              {/* Bottom Close Button */}
              <div className="mt-8 pt-4 border-t border-stone-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewingLogsForQuiz(null)}
                  className="bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-700 py-2.5 px-6 text-xs font-bold uppercase tracking-widest rounded-sm transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <ChevronLeft className="h-4 w-4" /> Back to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

```


---

### <a id="srccomponentsresultlookuptsx"></a>src/components/ResultLookup.tsx

```typescript
import { ConsolidatedGrade, QuizDefinition, OfflineStudentResult, OfflineTestSet } from '../types';
import React, { useState, useEffect } from 'react';
import { GraduationCap, Search, AlertCircle, ChevronDown, Check, X } from 'lucide-react';
import { getConsolidatedGrades, getQuizDefinitions, getOfflineStudentResults, getOfflineTestSets } from '../firebase';
import { motion } from 'motion/react';
import ForgotRegistration from './ForgotRegistration';
import OfflineTestManager from './OfflineTestManager';

interface ResultLookupProps {
  currentUser: any | null;
}

export default function ResultLookup({ currentUser }: ResultLookupProps) {
  const [lookupValue, setLookupValue] = useState<string>('');
  const [searchTriggered, setSearchTriggered] = useState<boolean>(false);
  const [viewingTeacherDashboard, setViewingTeacherDashboard] = useState<boolean>(false);
  const [expandedSection, setExpandedSection] = useState(false);
  
  const [grades, setGrades] = useState<OfflineStudentResult[]>([]);
  const [quizzes, setQuizzes] = useState<OfflineTestSet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const gs = await getOfflineStudentResults();
      setGrades(gs || []);
      const qs = await getOfflineTestSets();
      setQuizzes(qs || []);
      setLoading(false);
    }
    fetchData();
  }, []);

  useEffect(() => {
    if (searchTriggered) {
      setTimeout(() => {
        const resultsEl = document.getElementById('results-area');
        if (resultsEl) {
          const y = resultsEl.getBoundingClientRect().top + window.scrollY - 20;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      }, 100);
    }
  }, [searchTriggered]);

  const handleLookup = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!lookupValue.trim()) return;
    
    if (lookupValue.trim().toLowerCase() === 'onemoment150905') {
       if (currentUser?.role === 'admin') {
         setViewingTeacherDashboard(true);
         setSearchTriggered(true);
         return;
       } else {
         alert("Unauthorized: Administrator access required.");
         return;
       }
    }
    
    setViewingTeacherDashboard(false);
    setSearchTriggered(true);
  };

  const getStudent = () => {
    const val = lookupValue.trim();
    if (!val) return null;
    return grades.find(g => String(g.registrationNumber) === val || String(g.id) === val) || null;
  };

  const student = getStudent() as any;
  let selectedQuiz = quizzes.length > 0 ? quizzes[0] : null;
  if (student && student.testSetId) {
    const found = quizzes.find(q => q.id === student.testSetId);
    if (found) selectedQuiz = found;
  }

  return (
    <div className="flex flex-col space-y-6 items-center max-w-5xl mx-auto w-full pb-16">
      <div className="text-center mb-6">
        <h1 className="font-serif italic text-3xl font-bold text-[#1a1a1a]">Official Examination Registry</h1>
        <p className="text-xs font-serif text-[#5a5a40] max-w-xl mx-auto mt-2">
          Verify transcript and score marks
        </p>
      </div>

      <div id="transcript-search-box" className="bg-transparent border border-[#1a1a1a]/10 p-6 sm:p-8 flex flex-col justify-center text-center max-w-2xl mx-auto w-full">
        <div className="mx-auto bg-[#f5f5f0] border border-[#1a1a1a]/10 p-2.5 flex items-center justify-center text-[#b87333] w-12 h-12 mb-4">
          <GraduationCap className="h-6 w-6" />
        </div>

        <h2 className="font-serif italic text-xl font-bold text-[#1a1a1a]">Secure Transcript Search Desk</h2>
        <p className="text-xs font-serif text-[#5a5a40] max-w-sm mx-auto mt-1 leading-relaxed">
          Student records are confidential. Enter your Registration Number.
        </p>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mt-6 max-w-md mx-auto w-full">
          <div className="flex-1 relative">
            <input
              type="text"
              required
              placeholder="Registration No (e.g. 691755)"
              value={lookupValue}
              onChange={(e) => { setLookupValue(e.target.value); setSearchTriggered(false); }}
              className="w-full px-4 py-2.5 bg-white border border-[#1a1a1a]/10 text-sm text-[#1a1a1a] focus:outline-none focus:border-[#b87333] font-mono font-bold text-center tracking-widest"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-[#1a1a1a] text-[#fcfaf7] hover:bg-[#b87333] text-[10px] font-bold uppercase tracking-widest cursor-pointer transition flex items-center justify-center space-x-1.5 disabled:opacity-50"
          >
            <Search className="h-3.5 w-3.5" />
            <span>{loading ? 'Loading...' : 'Retrieve'}</span>
          </button>
        </form>
      </div>

      <ForgotRegistration />

      {searchTriggered && (
        <div id="results-area" className="w-full max-w-4xl mx-auto animate-[fadeIn_0.3s_ease_forwards]">
          {viewingTeacherDashboard ? (
             <OfflineTestManager />
          ) : !student ? (
            <div className="bg-[#fbf0f0] border border-[#e8baba] p-6 text-center text-[#8a1f1f]">
              <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-80" />
              <h3 className="font-bold text-lg mb-1">Record Not Found</h3>
              <p className="text-xs">No matching registration found in the system for ID: <span className="font-mono font-bold">{lookupValue}</span></p>
            </div>
          ) : (
            <div className="space-y-8 animate-[fadeIn_0.5s_ease_forwards]">
              <div id="student-name-area" className="bg-transparent border border-[#1a1a1a]/10 p-6 sm:p-8 flex flex-col md:flex-row items-center md:items-start justify-between gap-6 relative overflow-hidden text-center md:text-left">
                <div className="flex-1">
                  <div className="inline-block bg-[#1a1a1a] text-white text-[9px] font-bold uppercase tracking-widest px-2 py-1 mb-3">
                    Verified Candidate
                  </div>
                  <h2 className="font-serif italic text-3xl sm:text-4xl font-bold text-[#1a1a1a] mb-1">
                    {student.name}
                  </h2>
                  <div className="font-mono text-[#5a5a40] text-sm tracking-wider uppercase">
                    Reg. No: <span className="font-bold text-[#1a1a1a]">{student.registrationNumber}</span> · Group {student.group}
                  </div>
                </div>
                
                <div className="flex flex-col items-center">
                  <div className="text-[10px] font-bold tracking-[0.2em] uppercase mb-2 text-[#5a5a40]">Total Cumulative Score</div>
                  <motion.div 
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="font-serif italic font-black flex items-baseline justify-center text-[#b87333]"
                  >
                    <span className="text-5xl sm:text-6xl">{student.totalScore || ((student.quiz1Mark || 0) + (student.quiz2Mark || 0) + (student.offlineExamMark || 0))}</span>
                    <span className="text-2xl ml-2 opacity-60">/ {100 + (student.internals ? Object.keys(student.internals).length * 50 : (student.quiz1Mark !== undefined ? 50 : 0) + (student.quiz2Mark !== undefined ? 50 : 0))}</span>
                  </motion.div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="bg-white border border-[#1a1a1a]/10 p-5">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-4 border-b border-[#1a1a1a]/10 pb-2">Internals Breakdown</h4>
                    <div className="space-y-2 font-mono text-sm">
                      {student.quiz1Mark !== undefined && (
                        <div className="flex justify-between border-b border-dashed border-[#1a1a1a]/5 pb-1">
                          <span className="text-[#5a5a40]">Quiz 1</span>
                          <span className="font-bold">{student.quiz1Mark}</span>
                        </div>
                      )}
                      {student.quiz2Mark !== undefined && (
                        <div className="flex justify-between border-b border-dashed border-[#1a1a1a]/5 pb-1">
                          <span className="text-[#5a5a40]">Quiz 2</span>
                          <span className="font-bold">{student.quiz2Mark}</span>
                        </div>
                      )}
                      {student.internals && Object.entries(student.internals).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => (
                        <div key={k} className="flex justify-between border-b border-dashed border-[#1a1a1a]/5 pb-1">
                          <span className="text-[#5a5a40]">{k}</span>
                          <span className="font-bold">{v as number}</span>
                        </div>
                      ))}
                    </div>
                 </div>

                 <div className="bg-white border border-[#1a1a1a]/10 p-5">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#5a5a40] mb-4 border-b border-[#1a1a1a]/10 pb-2">Offline Exam Tally</h4>
                    <div className="flex items-baseline justify-center mt-6">
                      <span className="text-4xl font-serif font-bold text-[#1a1a1a]">{student.offlineScore || student.offlineExamMark || 0}</span>
                    </div>
                    <div className="text-center text-xs font-mono text-[#5a5a40] mt-2 italic">Calculated from final answers</div>
                 </div>
              </div>

              <div className="w-full text-left bg-white border border-[#1a1a1a]/10 mt-6">
                <button
                  onClick={() => setExpandedSection(!expandedSection)}
                  className="w-full py-4 px-6 bg-[#f5f5f0] hover:bg-[#fbf5ee] text-[#1a1a1a] text-xs font-bold uppercase tracking-wider flex items-center justify-between transition-colors"
                >
                  <span>View Offline Exam Questionnaire ({student.answers ? Object.keys(student.answers).length : (student.offlineAnswers ? Object.keys(student.offlineAnswers).length : 0)} Questions Evaluated)</span>
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${expandedSection ? 'rotate-180 text-[#b87333]' : 'text-[#5a5a40]'}`} />
                </button>

                {expandedSection && selectedQuiz && (
                  <div className="overflow-x-auto p-0">
                    <table className="w-full border-collapse text-xs text-left">
                      <thead>
                        <tr className="bg-white border-b-2 border-[#1a1a1a]/10 text-[#5a5a40] text-[9px] uppercase tracking-widest">
                          <th className="py-3 px-4 font-bold w-12">No.</th>
                          <th className="py-3 px-4 font-bold">Your Answer</th>
                          <th className="py-3 px-4 font-bold">Key</th>
                          <th className="py-3 px-4 font-bold text-center">Status</th>
                          <th className="py-3 px-4 font-bold w-1/2">Question</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1a1a1a]/5">
                        {selectedQuiz.questions.map((q, idx) => {
                          const qNum = q.qNum || (idx + 1);
                          let marked = '—';
                          if (student.answers) {
                             marked = student.answers[`Q${qNum}`] || student.answers[`${qNum}`] || '—';
                          } else if (student.offlineAnswers) {
                             marked = student.offlineAnswers[`Q${qNum}`] || student.offlineAnswers[`${qNum}`] || '—';
                          }
                          
                          if (marked.toUpperCase() === 'N') marked = '— (Unattended)';
                          const isUnattended = marked.startsWith('—');
                          const correctAnswers = q.correctAnswer ? q.correctAnswer.split('/').map((s: string) => s.trim()) : [];
                          const ok = !isUnattended && correctAnswers.includes(marked.toUpperCase());
                          
                          return (
                            <tr key={idx} className={`hover:bg-[#f5f5f0]/50 transition-colors ${!ok ? 'bg-[#fbf0f0]/30' : ''}`}>
                              <td className="py-3 px-4 font-mono font-bold text-[#1a1a1a] align-top">Q{qNum}</td>
                              <td className={`py-3 px-4 font-medium align-top ${ok ? 'text-[#2d6b2a]' : (isUnattended ? 'text-[#5a5a40]' : 'text-[#8a2020]')}`}>
                                <span className="font-bold">{marked}</span>
                                {q.options && q.options[marked as 'A'|'B'|'C'|'D'] ? <div className="text-[10px] mt-0.5 opacity-80">{q.options[marked as 'A'|'B'|'C'|'D']}</div> : null}
                              </td>
                              <td className="py-3 px-4 font-mono text-[#5a5a40] align-top">
                                <span className="font-bold">{q.correctAnswer}</span>
                                {q.options && correctAnswers.length > 0 ? (
                                  <div className="text-[10px] mt-0.5 font-sans opacity-80">
                                    {correctAnswers.map((ca: string) => q.options && q.options[ca as 'A'|'B'|'C'|'D']).filter(Boolean).join(' / ')}
                                  </div>
                                ) : null}
                              </td>
                              <td className="py-3 px-4 text-center align-top">
                                {ok ? <Check className="h-4 w-4 text-[#2d6b2a] mx-auto" /> : (isUnattended ? <span className="text-[#5a5a40] text-[10px] uppercase font-bold tracking-widest">—</span> : <X className="h-4 w-4 text-[#8a2020] mx-auto" />)}
                              </td>
                              <td className="py-3 px-4 align-top">
                                <div className="font-serif italic text-[#1a1a1a] font-medium mb-1">{q.text}</div>
                                {q.options && (
                                  <div className="space-y-0.5 text-[10px] text-[#5a5a40] font-sans">
                                    <div className={q.correctAnswer === 'A' ? 'font-bold text-[#2d6b2a]' : ''}>A) {q.options.A}</div>
                                    <div className={q.correctAnswer === 'B' ? 'font-bold text-[#2d6b2a]' : ''}>B) {q.options.B}</div>
                                    <div className={q.correctAnswer === 'C' ? 'font-bold text-[#2d6b2a]' : ''}>C) {q.options.C}</div>
                                    <div className={q.correctAnswer === 'D' ? 'font-bold text-[#2d6b2a]' : ''}>D) {q.options.D}</div>
                                  </div>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                {expandedSection && !selectedQuiz && (
                   <div className="p-4 text-center text-xs text-stone-500 italic">No Answer Key Definitions Found in Database.</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

```


---

