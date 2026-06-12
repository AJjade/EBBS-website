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
                { id: 'exam', label: 'Exam Evaluator' },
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
