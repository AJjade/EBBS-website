/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Shield, Cloud, CloudOff, LogIn, LogOut, UserCheck, Download, Upload, Database, Check, AlertCircle, RefreshCw } from 'lucide-react';
import { loginWithGoogle, logoutUser, isSimulated, SimulatedUserState, setSimulatedUser, exportAllData, importAllData, BackupData, syncPocketBaseToFirestoreBackup } from '../firebase';
import {
  isPocketBaseEnabled,
  DEFAULT_POCKETBASE_URL,
  getActivePocketBaseUrl,
  loginPocketBaseAdmin,
  logoutPocketBaseAdmin,
  isPocketBaseAdminAuthenticated,
  getPocketBaseAdminEmail,
  subscribePocketBaseAdminAuth,
  syncExamsAndGradesToPocketBase,
  formatPocketBaseError,
  CollectionSyncCount,
  ExamGradeSyncReport,
} from '../pocketbase';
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
  const [pbServerUrl, setPbServerUrl] = useState<string>(() => getActivePocketBaseUrl() || DEFAULT_POCKETBASE_URL);
  const [pbConnectedUrl, setPbConnectedUrl] = useState<string>(() => getActivePocketBaseUrl() || DEFAULT_POCKETBASE_URL);
  const [pbEmail, setPbEmail] = useState('');
  const [pbPassword, setPbPassword] = useState('');
  const [pbConnectedEmail, setPbConnectedEmail] = useState<string | null>(() => getPocketBaseAdminEmail());
  const [syncReport, setSyncReport] = useState<ExamGradeSyncReport | null>(null);
  const [exportErrors, setExportErrors] = useState<Record<string, string> | null>(null);
  const [syncAction, setSyncAction] = useState<'idle' | 'to_pb' | 'to_fb'>('idle');

  useEffect(() => {
    return subscribePocketBaseAdminAuth((authed, email) => {
      setPbConnectedEmail(authed ? email : null);
      setPbConnectedUrl(getActivePocketBaseUrl() || DEFAULT_POCKETBASE_URL);
    });
  }, []);

  const handleExportBackup = async () => {
    if (currentUser?.role !== 'admin') {
      setMigrateStatus({ type: 'error', message: 'Administrator access is required to export database backups.' });
      return;
    }
    setIsProcessing(true);
    setMigrateStatus({ type: 'idle', message: '' });
    try {
      const data = await exportAllData();
      const stringified = JSON.stringify(data, null, 2);
      const blob = new Blob([stringified], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `el_bethel_full_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      const summaryParts = [
        `${data.posts?.length ?? 0} posts`,
        `${data.announcements?.length ?? 0} announcements`,
        `${data.resources?.length ?? 0} resources`,
        `${data.exam_settings?.length ?? 0} exam_settings`,
        `${data.quiz_definitions?.length ?? 0} quiz_definitions`,
        `${data.quiz_attempts?.length ?? 0} quiz_attempts`,
        `${data.quiz_results?.length ?? 0} quiz_results`,
        `${data.tomorrow_exam_results?.length ?? 0} tomorrow_exam_results`,
        `${data.offline_test_sets?.length ?? 0} offline_test_sets`,
        `${data.offline_student_results?.length ?? 0} offline_student_results`,
        `${data.consolidated_grades?.length ?? 0} consolidated_grades`,
        `${data.helpline_requests?.length ?? 0} helpline_requests`,
      ];

      const errKeys = data._errors ? Object.keys(data._errors) : [];
      if (errKeys.length > 0) {
        setMigrateStatus({
          type: 'error',
          message: `Partial backup downloaded (${data.source}). Some collections could not be read (${errKeys.join(', ')}) — likely due to Firestore daily quota. Counts: ${summaryParts.join(', ')}.`,
        });
      } else {
        setMigrateStatus({
          type: 'success',
          message: `Full 12-collection backup downloaded from ${data.source === 'firestore' ? 'Live Cloud Firestore' : 'Local Simulator'}: ${summaryParts.join(', ')}.`,
        });
      }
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
    logoutPocketBaseAdmin();
    setPbConnectedEmail(null);
    await logoutUser();
    setCurrentUser(null);
  };

  const handlePocketBaseAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser?.role !== 'admin') return;
    setIsProcessing(true);
    setMigrateStatus({ type: 'idle', message: '' });
    try {
      const targetUrl = (pbServerUrl || DEFAULT_POCKETBASE_URL).trim();
      const { email, serverUrl } = await loginPocketBaseAdmin(pbEmail, pbPassword, targetUrl);
      setPbConnectedEmail(email);
      setPbConnectedUrl(serverUrl);
      setPbServerUrl(serverUrl);
      setPbPassword('');
      setMigrateStatus({
        type: 'success',
        message: `Connected to PocketBase admin at ${serverUrl} as ${email}. Your session stays active on this device until you sign out.`,
      });
    } catch (err: any) {
      setMigrateStatus({
        type: 'error',
        message: 'PocketBase sign-in failed: ' + formatPocketBaseError(err),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const formatSyncReport = (
    report: ExamGradeSyncReport,
    sourceLabel: string,
    destinationLabel = 'PocketBase',
  ) => {
    const isFirebaseDest = destinationLabel !== 'PocketBase';
    if (report.totalRecords === 0) {
      return {
        type: 'error' as const,
        message: isFirebaseDest
          ? `No exam or student grade records were found in ${sourceLabel} to back up.`
          : `No exam or student grade records were found in ${sourceLabel} to push. If Firestore daily quota is exhausted, upload a saved JSON backup file instead.`,
      };
    }
    const nonEmptyEntries = Object.entries(report.perCollection).filter(([, c]) => c.total > 0);
    const summary = nonEmptyEntries
      .map(([col, c]) => `${col}: ${c.synced}/${c.total} synced${c.failed > 0 ? ` (${c.failed} failed)` : ''}`)
      .join(', ');
    if (report.totalFailed > 0 && report.totalSynced === 0) {
      const firstErr =
        nonEmptyEntries.find(([, c]) => c.lastError)?.[1]?.lastError ||
        `Check that ${destinationLabel} is reachable and you have admin write access.`;
      const permissionHint =
        isFirebaseDest && (firstErr.includes('permission-denied') || firstErr.includes('Missing or insufficient permissions'))
          ? ' Sign in with Google as admin and switch to Live Cloud Firestore first.'
          : '';
      return {
        type: 'error' as const,
        message: `Sync to ${destinationLabel} failed (${report.totalFailed} errors). ${firstErr}${permissionHint}`,
      };
    }
    const verb = isFirebaseDest ? 'Backed up' : 'Pushed';
    return {
      type: (report.totalFailed > 0 ? 'error' : 'success') as 'success' | 'error',
      message: `${verb} ${report.totalSynced} of ${report.totalRecords} exam & grade records to ${destinationLabel} from ${sourceLabel}${report.totalFailed > 0 ? ` (${report.totalFailed} failed — inspect details below)` : ''}. Breakdown: ${summary}.`,
    };
  };

  const handlePushExamsAndGradesToPocketBase = async () => {
    if (currentUser?.role !== 'admin' || !isPocketBaseAdminAuthenticated()) return;
    setIsProcessing(true);
    setSyncAction('to_pb');
    setMigrateStatus({ type: 'idle', message: '' });
    setSyncReport(null);
    setExportErrors(null);
    try {
      const backup = await exportAllData();
      if (backup._errors && Object.keys(backup._errors).length > 0) {
        setExportErrors(backup._errors);
      }
      const report = await syncExamsAndGradesToPocketBase(backup, (progress) => {
        setSyncReport(progress);
      });
      setSyncReport(report);
      const sourceLabel = backup.source === 'firestore' ? 'Live Cloud Firestore' : 'Local Simulator';
      setMigrateStatus(formatSyncReport(report, sourceLabel, 'PocketBase'));
    } catch (err: any) {
      setMigrateStatus({
        type: 'error',
        message: 'Exams & grades sync failed: ' + formatPocketBaseError(err),
      });
    } finally {
      setIsProcessing(false);
      setSyncAction('idle');
    }
  };

  const handlePushJsonBackupToPocketBase = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (currentUser?.role !== 'admin' || !isPocketBaseAdminAuthenticated()) {
      setMigrateStatus({ type: 'error', message: 'Connect as PocketBase superuser first.' });
      e.target.value = '';
      return;
    }
    setIsProcessing(true);
    setSyncAction('to_pb');
    setMigrateStatus({ type: 'idle', message: '' });
    setSyncReport(null);
    setExportErrors(null);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = String(event.target?.result || '');
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Backup file is not a valid JSON object.');
        }
        const report = await syncExamsAndGradesToPocketBase(parsed, (progress) => {
          setSyncReport(progress);
        });
        setSyncReport(report);
        setMigrateStatus(formatSyncReport(report, file.name, 'PocketBase'));
      } catch (err: any) {
        setMigrateStatus({
          type: 'error',
          message: 'JSON push to PocketBase failed: ' + formatPocketBaseError(err),
        });
      } finally {
        setIsProcessing(false);
        setSyncAction('idle');
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleSyncPocketBaseToFirebaseBackup = async () => {
    if (currentUser?.role !== 'admin' || !isPocketBaseAdminAuthenticated()) return;
    setIsProcessing(true);
    setSyncAction('to_fb');
    setMigrateStatus({ type: 'idle', message: '' });
    setSyncReport(null);
    setExportErrors(null);
    try {
      const { report, readErrors } = await syncPocketBaseToFirestoreBackup((progress) => {
        setSyncReport(progress);
      });
      if (readErrors && Object.keys(readErrors).length > 0) {
        setExportErrors(readErrors);
      }
      setSyncReport(report);
      setMigrateStatus(formatSyncReport(report, 'PocketBase', 'Firebase Firestore backup'));
    } catch (err: any) {
      let msg = err?.message || formatPocketBaseError(err);
      if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
        msg = 'Firebase write permission denied. Sign in with Google as admin and make sure Live Cloud Firestore is active.';
      }
      setMigrateStatus({
        type: 'error',
        message: 'Firebase backup sync failed: ' + msg,
      });
    } finally {
      setIsProcessing(false);
      setSyncAction('idle');
    }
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
      
      {/* Layer 1: Lush Forest Emerald & Warm Sunlight Botanical Hero Banner */}
      <div className="bg-gradient-to-br from-[#071d14] via-[#113826] to-[#1a4d34] text-white border-b border-emerald-300/25 relative overflow-hidden py-7 sm:py-10 px-4 sm:px-8 lg:px-12 flex flex-col sm:flex-row justify-between items-center gap-5 sm:gap-6 shadow-xl select-none">
        {/* Warm sunlit canopy glow */}
        <div className="pointer-events-none absolute -right-20 -top-24 w-96 h-96 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute left-1/3 -bottom-24 w-80 h-80 rounded-full bg-amber-300/15 blur-3xl" aria-hidden="true" />
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400/80 to-transparent"></div>
        
        {/* Left Section: Radiant Academic Seal, Brand Title & Motto Statement */}
        <motion.div
          className="relative z-10 flex flex-col items-center sm:items-start text-center sm:text-left max-w-xl"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 mb-4">
            {/* Elegant Radiant Open Bible Holy Seal Icon */}
            <div className="relative flex items-center justify-center w-20 h-20 text-emerald-300 shrink-0 bg-[#05150e]/75 rounded-full border border-emerald-300/30 shadow-[0_0_24px_rgba(16,185,129,0.25)]">
              {/* Radiating Sunlight Rays */}
              <svg className="absolute -top-3 w-16 h-10 animate-pulse text-amber-300/65" viewBox="0 0 100 50" fill="none" stroke="currentColor" strokeWidth="1.5">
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
              <svg className="w-11 h-11 mt-2.5 text-emerald-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
            </div>

            {/* Typography brand layout */}
            <div className="flex flex-col">
              <div className="flex items-center gap-2.5 justify-center sm:justify-start">
                <h1 className="font-serif text-5xl sm:text-6xl font-black italic tracking-tight uppercase text-transparent bg-clip-text bg-gradient-to-r from-[#ffffff] via-[#ecfdf5] to-[#6ee7b7] leading-none">EBBS</h1>
                <span className="hidden sm:inline-block px-2.5 py-0.5 text-[8.5px] font-serif italic tracking-widest bg-emerald-400/15 border border-emerald-300/30 text-emerald-200 rounded-full">
                  Living Word
                </span>
              </div>
              <p className="text-[10px] sm:text-[11.5px] font-bold uppercase tracking-[0.22em] text-emerald-200/90 mt-1.5 font-sans">
                El-Bethel Bible Study
              </p>
            </div>
          </div>

          {/* Scripture motto text */}
          <p className="text-sm sm:text-base italic font-serif text-emerald-50/90 tracking-wide leading-relaxed max-w-lg mt-1 font-medium">
            "To grow in the Lord and spread the Truth"
          </p>
          
          {/* Warm gold-to-emerald separator */}
          <div className="w-28 h-[2px] bg-gradient-to-r from-amber-300 to-emerald-400 rounded-full mt-3"></div>
        </motion.div>

        {/* Right / Bottom Section (All Devices): Swaying Natural Tree of Life & Leaves Illustration */}
        <div className="flex relative z-10 items-center justify-center w-40 h-32 sm:w-48 sm:h-40 lg:w-64 lg:h-44 lg:pr-4 shrink-0" aria-hidden="true">
          <div className="relative w-36 h-32 sm:w-44 sm:h-40 lg:w-48 lg:h-44 flex items-center justify-center canopy-sway">
            <svg viewBox="0 0 180 160" className="w-full h-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.35)]">
              <defs>
                <radialGradient id="sunGlow" cx="50%" cy="35%" r="55%">
                  <stop offset="0%" stopColor="#fde68a" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="canopyGrad1" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="100%" stopColor="#047857" />
                </linearGradient>
                <linearGradient id="canopyGrad2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6ee7b7" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
              </defs>
              {/* Warm sunlit halo behind tree */}
              <circle cx="90" cy="65" r="62" fill="url(#sunGlow)" />
              {/* Lush Grass Mound */}
              <path d="M24 142 Q90 124 156 142 Z" fill="#065f46" opacity="0.85" />
              {/* Tree Trunk & Branches */}
              <path d="M84 138 Q86 108 82 82 Q70 72 56 64 M96 138 Q94 108 98 82 Q110 72 124 64 M90 138 L90 72" stroke="#92400e" strokeWidth="7" strokeLinecap="round" fill="none" />
              {/* Layered Organic Tree Canopy */}
              <circle cx="58" cy="70" r="24" fill="url(#canopyGrad1)" />
              <circle cx="122" cy="70" r="24" fill="url(#canopyGrad1)" />
              <circle cx="72" cy="48" r="26" fill="url(#canopyGrad2)" />
              <circle cx="108" cy="48" r="26" fill="url(#canopyGrad2)" />
              <circle cx="90" cy="36" r="28" fill="#34d399" opacity="0.92" />
              {/* Floating Golden-Green Leaves */}
              <ellipse cx="36" cy="42" rx="4" ry="2.2" fill="#a7f3d0" className="leaf-float" />
              <ellipse cx="144" cy="44" rx="4" ry="2.2" fill="#fde68a" className="leaf-float" />
              {/* Open Bible at the Roots */}
              <path d="M72 132 L90 136 L108 132 L108 144 L90 148 L72 144 Z" fill="#fefce8" stroke="#ca8a04" strokeWidth="1.5" />
              <line x1="90" y1="136" x2="90" y2="148" stroke="#10b981" strokeWidth="1.5" />
            </svg>
          </div>
        </div>

        {/* Background Scripture Volume blended into forest emerald atmosphere */}
        <div 
          className="absolute inset-0 w-full pointer-events-none overflow-hidden z-0 select-none header-hero-mask"
        >
          <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] rounded-full bg-emerald-400/20 blur-3xl z-10 pointer-events-none"></div>
          <img 
            src={ebbcHero2} 
            alt="Open Scripture Volume" 
            className="w-full h-full object-cover object-center opacity-[0.28] md:opacity-[0.45] scale-105 md:scale-100 transition-all duration-700 mix-blend-lighten"
            referrerPolicy="no-referrer"
          />
          <div className="hidden md:block absolute inset-y-0 left-0 bg-gradient-to-r from-[#071d14] via-[#113826]/90 to-transparent w-[55%] z-20"></div>
          <div className="md:hidden absolute inset-0 bg-gradient-to-r from-[#071d14]/90 via-[#113826]/50 to-[#1a4d34]/90 z-20"></div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#071d14]/85 via-transparent to-[#071d14]/90 z-20"></div>
          <div className="hidden md:block absolute inset-y-0 right-0 bg-gradient-to-l from-[#1a4d34] via-[#1a4d34]/75 to-transparent w-[22%] z-20"></div>
        </div>
      </div>

      {/* Layer 2: Secondary Navigation, Actions & System Status Toolbar */}
      <div className="sticky top-0 z-[49] bg-[#071a12]/90 backdrop-blur-xl border-b border-emerald-400/25 shadow-lg" id="app-nav-toolbar">
        <div className="max-w-[1600px] mx-auto px-2 sm:px-4 lg:px-6">
          <div className="flex justify-between h-14 sm:h-16 items-center gap-2">
            
            {/* Mini Brand Indicator on Scroll / Sticky context */}
            <div 
              className="flex items-center space-x-2 cursor-pointer group shrink-0" 
              onClick={() => setActiveTab('commentary')}
              id="mini-brand"
            >
              <div className="w-8 h-8 bg-[#05150e] text-emerald-300 flex items-center justify-center rounded-sm border border-emerald-400/30 shadow-inner transition-transform duration-200 group-hover:scale-105">
                <BookOpen className="h-4.5 w-4.5" />
              </div>
              <div className="flex flex-col">
                <span className="font-serif text-sm font-bold tracking-tight text-white leading-none">EBBS</span>
                <span className="text-[7.5px] uppercase tracking-wider text-emerald-300 font-bold font-sans mt-0.5">Exegesis Series</span>
              </div>
            </div>

            {/* Navigation Tabs — Animated Sliding Frosted Glass Pill Navbar */}
            <nav className="hidden md:flex items-center space-x-0.5 lg:space-x-1 glass-pill-nav rounded-full px-1.5 py-1 shrink-0" id="desktop-nav">
              {[
                { id: 'commentary', label: 'Commentary', num: '.01' },
                { id: 'media', label: 'Library', num: '.02' },
                { id: 'results', label: 'Student evaluation', num: '.03' },
                { id: 'quiz', label: 'Quiz', num: '.04' },
                { id: 'announcements', label: 'Announcements', num: '.05' }
              ].map(tab => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`tab-btn-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-2.5 lg:px-3.5 py-1.5 rounded-full text-[9.5px] lg:text-[10px] font-bold uppercase tracking-wider lg:tracking-widest whitespace-nowrap transition-colors duration-200 cursor-pointer inline-flex items-center gap-1.5 ${
                      isActive
                        ? 'text-[#071a12]'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="active-nav-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white shadow-sm -z-10"
                      />
                    )}
                    <span className={`font-mono text-[8.5px] relative z-10 ${isActive ? 'text-[#059669]' : 'text-emerald-300/75'}`}>{tab.num}</span>
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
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
                      : 'bg-[#10b981]/15 text-[#10b981] border border-[#10b981]/30'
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
                      <Cloud className="h-2.5 w-2.5 text-[#10b981] animate-pulse" />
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
                    setSyncReport(null);
                    setExportErrors(null);
                    setPbServerUrl(getActivePocketBaseUrl() || DEFAULT_POCKETBASE_URL);
                  }}
                  id="btn-migrate-data"
                  className="flex items-center space-x-1.5 px-2.5 py-1.5 bg-[#10b981]/15 border border-[#10b981]/30 text-[#10b981] hover:bg-[#10b981] hover:text-white hover:border-[#10b981]/40 text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer rounded-sm"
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
                  className="hidden lg:flex items-center space-x-1.5 px-2.5 py-1.5 bg-[#121211] border border-[#10b981]/20 text-[#ded9cf] text-[9px] font-bold uppercase tracking-wider hover:bg-[#10b981] hover:text-white hover:border-[#10b981]/40 transition-all cursor-pointer rounded-sm"
                  title="Toggle between Student and Administrator view"
                >
                  <Shield className="h-3 w-3 text-[#10b981]" />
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
            <div className="h-[4px] bg-gradient-to-r from-[#10b981]/30 via-[#10b981] to-[#10b981]/30"></div>
            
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

              <div className="bg-white border border-[#10b981]/20 p-4 mb-6 rounded-xs">
                <p className="text-xs text-[#1a1a1a] leading-relaxed">
                  This administration portal helps you migrate all data from <strong className="text-[#10b981]">El-Bethel Bible Study</strong> safely. 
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
                
                {/* Section 0: PocketBase Admin Connect & Exams / Student Grades Migration */}
                {isPocketBaseEnabled() && (
                  <div className="border border-[#10b981]/40 bg-white p-4">
                    <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-[#1a1a1a] mb-1.5 flex items-center">
                      <Cloud className="h-3.5 w-3.5 text-[#10b981] mr-1.5" />
                      PocketBase Admin Session (Exams &amp; Student Grades)
                    </h4>
                    <p className="text-[11px] text-[#5a5a40] mb-3 leading-relaxed">
                      Endpoint: <code className="font-mono text-[10px] text-[#10b981] break-all">{pbConnectedUrl}</code>
                    </p>
                    {pbConnectedEmail ? (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200/70 px-3 py-2 text-[11px] text-emerald-800">
                          <span>Connected as <strong>{pbConnectedEmail}</strong></span>
                          <button
                            type="button"
                            onClick={() => {
                              logoutPocketBaseAdmin();
                              setPbConnectedEmail(null);
                              setSyncReport(null);
                              setExportErrors(null);
                              setMigrateStatus({ type: 'idle', message: '' });
                            }}
                            className="text-[10px] font-bold uppercase tracking-wider text-rose-700 hover:underline cursor-pointer ml-2"
                          >
                            Disconnect
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handlePushExamsAndGradesToPocketBase}
                          disabled={isProcessing}
                          className="w-full flex items-center justify-center space-x-2 py-2.5 bg-[#10b981] hover:bg-[#9c612a] text-white text-[10.5px] font-bold uppercase tracking-widest transition-colors duration-200 disabled:opacity-45 cursor-pointer"
                        >
                          <Upload className="h-4 w-4" />
                          <span>{syncAction === 'to_pb' ? 'Pushing Exams & Grades...' : 'Push Exams & Student Grades to PocketBase'}</span>
                        </button>
                        <label className="block w-full">
                          <span className="sr-only">Push Exams and Student Grades from JSON Backup File</span>
                          <div className="w-full flex items-center justify-center space-x-2 py-2 border border-[#10b981]/50 bg-[#fcfaf7] hover:bg-[#10b981]/10 text-[#1a1a1a] text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer">
                            <Upload className="h-3.5 w-3.5 text-[#10b981]" />
                            <span>Push Exams &amp; Grades from Saved JSON File</span>
                          </div>
                          <input
                            type="file"
                            accept=".json"
                            onChange={handlePushJsonBackupToPocketBase}
                            disabled={isProcessing}
                            className="hidden"
                          />
                        </label>

                        {/* Automatic Firebase Failover & One-Click Backup Sync */}
                        <div className="pt-2 mt-1 border-t border-stone-200/80 space-y-2">
                          <button
                            type="button"
                            onClick={handleSyncPocketBaseToFirebaseBackup}
                            disabled={isProcessing}
                            className="w-full flex items-center justify-center space-x-2 py-2.5 bg-[#1a1a1a] hover:bg-[#10b981] text-white text-[10.5px] font-bold uppercase tracking-widest transition-colors duration-200 disabled:opacity-45 cursor-pointer"
                          >
                            <RefreshCw className={`h-3.5 w-3.5 ${syncAction === 'to_fb' ? 'animate-spin' : ''}`} />
                            <span>{syncAction === 'to_fb' ? 'Syncing to Firebase Backup...' : 'Sync PocketBase → Firebase Backup'}</span>
                          </button>
                          <p className="text-[10px] text-[#5a5a40] leading-relaxed">
                            Automatic Firebase failover is active: zero Firebase reads occur while PocketBase is online, new admin edits mirror automatically to Firebase in the background, and student lookups fall back to Firebase if PocketBase is unreachable.
                          </p>
                        </div>

                        {/* Collection Read Warnings (if any collection failed to read before syncing) */}
                        {exportErrors && Object.keys(exportErrors).length > 0 && (
                          <div className="border border-amber-300 bg-amber-50 p-2.5 text-[10px] text-amber-900 space-y-1">
                            <div className="font-bold uppercase tracking-wider">Collection Read Warnings:</div>
                            {Object.entries(exportErrors).map(([col, errMsg]) => (
                              <div key={col} className="font-mono break-words">
                                <span className="font-bold">{col}:</span> {errMsg}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Live Per-Collection Progress & Exact HTTP/Validation Error Visibility */}
                        {syncReport && (
                          <div className="border border-stone-200 bg-[#fcfaf7] p-3 space-y-2">
                            <div className="flex items-center justify-between text-[10px] font-mono">
                              <span className="font-bold uppercase tracking-wider text-[#1a1a1a]">
                                Sync Progress
                                {syncReport.activeCollection ? ` · ${syncReport.activeCollection}` : ''}
                              </span>
                              <span className="font-bold">
                                <span className="text-emerald-700">{syncReport.totalSynced}</span>
                                <span className="text-stone-500">/{syncReport.totalRecords}</span>
                                {syncReport.totalFailed > 0 && (
                                  <span className="text-rose-700 ml-1.5">({syncReport.totalFailed} failed)</span>
                                )}
                              </span>
                            </div>

                            {syncReport.totalRecords > 0 && (
                              <div className="w-full h-1.5 bg-stone-200 overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-200 ${
                                    syncReport.totalFailed > 0 ? 'bg-amber-600' : 'bg-emerald-600'
                                  }`}
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      Math.round(((syncReport.totalSynced + syncReport.totalFailed) / syncReport.totalRecords) * 100)
                                    )}%`,
                                  }}
                                />
                              </div>
                            )}

                            <div className="divide-y divide-stone-200/70 max-h-56 overflow-y-auto pr-1">
                              {(Object.entries(syncReport.perCollection) as Array<[string, CollectionSyncCount]>).map(([colName, stats]) => (
                                <div key={colName} className="py-1.5 text-[10px]">
                                  <div className="flex items-center justify-between gap-2 font-mono">
                                    <span className="text-[#1a1a1a] font-semibold truncate">{colName}</span>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className="text-stone-600">
                                        {stats.synced}/{stats.total}
                                      </span>
                                      {stats.failed > 0 && (
                                        <span className="text-rose-700 font-bold">{stats.failed} err</span>
                                      )}
                                      <span
                                        className={`uppercase text-[9px] font-bold px-1.5 py-0.5 ${
                                          stats.status === 'done'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : stats.status === 'syncing'
                                              ? 'bg-[#10b981]/20 text-[#10b981]'
                                              : stats.status === 'error'
                                                ? 'bg-rose-100 text-rose-800'
                                                : 'bg-stone-100 text-stone-500'
                                        }`}
                                      >
                                        {stats.status === 'skipped' ? 'empty' : stats.status}
                                      </span>
                                    </div>
                                  </div>
                                  {stats.errors.length > 0 && (
                                    <div className="mt-1 pl-2 border-l-2 border-rose-400 space-y-0.5 text-[9.5px] font-mono text-rose-800 break-words">
                                      {stats.errors.map((recErr, idx) => (
                                        <div key={`${colName}-${recErr.recordId}-${idx}`}>
                                          <span className="font-bold">[{recErr.recordId}]</span> {recErr.message}
                                        </div>
                                      ))}
                                      {stats.failed > stats.errors.length && (
                                        <div className="text-rose-600 italic">
                                          +{stats.failed - stats.errors.length} more failed record(s) in {colName}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <p className="text-[10px] text-[#5a5a40] leading-relaxed">
                          Migrates <code className="font-mono">exam_settings</code>, <code className="font-mono">exam_secrets</code>, <code className="font-mono">quiz_definitions</code>, <code className="font-mono">offline_test_sets</code>, <code className="font-mono">offline_student_results</code>, <code className="font-mono">quiz_attempts</code>, <code className="font-mono">quiz_results</code>, <code className="font-mono">tomorrow_exam_results</code>, <code className="font-mono">consolidated_grades</code>, and <code className="font-mono">helpline_requests</code> (skips posts &amp; resources).
                        </p>
                      </div>
                    ) : (
                      <form onSubmit={handlePocketBaseAdminLogin} className="space-y-2.5">
                        <div>
                          <label className="block text-[9.5px] font-bold uppercase tracking-wider text-[#5a5a40] mb-1">
                            PocketBase Server URL
                          </label>
                          <input
                            type="url"
                            required
                            value={pbServerUrl}
                            onChange={(e) => setPbServerUrl(e.target.value)}
                            placeholder={DEFAULT_POCKETBASE_URL}
                            className="w-full px-3 py-2 border border-stone-200 text-xs font-mono focus:outline-none focus:border-[#10b981]"
                          />
                        </div>
                        <input
                          type="email"
                          required
                          value={pbEmail}
                          onChange={(e) => setPbEmail(e.target.value)}
                          placeholder="PocketBase superuser email"
                          className="w-full px-3 py-2 border border-stone-200 text-xs font-mono focus:outline-none focus:border-[#10b981]"
                        />
                        <input
                          type="password"
                          required
                          value={pbPassword}
                          onChange={(e) => setPbPassword(e.target.value)}
                          placeholder="PocketBase superuser password"
                          className="w-full px-3 py-2 border border-stone-200 text-xs font-mono focus:outline-none focus:border-[#10b981]"
                        />
                        <button
                          type="submit"
                          disabled={isProcessing}
                          className="w-full py-2 bg-[#1a1a1a] hover:bg-[#10b981] text-white text-[10px] font-bold uppercase tracking-widest transition-colors disabled:opacity-45 cursor-pointer"
                        >
                          {isProcessing ? 'Authenticating...' : 'Connect PocketBase Superuser'}
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {/* Section 1: Export Data */}
                <div className="border border-stone-200/65 bg-white p-4">
                  <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-[#1a1a1a] mb-1.5 flex items-center">
                    <Download className="h-3.5 w-3.5 text-[#10b981] mr-1.5" />
                    Step 1: Save Offsite Backup (Export JSON)
                  </h4>
                  <p className="text-[11px] text-[#5a5a40] mb-3.5 leading-relaxed">
                    Downloads a secure `.json` database snapshot containing all commentaries, sermons, student grades and announcements.
                  </p>
                  <button
                    onClick={handleExportBackup}
                    disabled={isProcessing}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 bg-[#1a1a1a] hover:bg-[#10b981] text-white text-[10.5px] font-bold uppercase tracking-widest transition-colors duration-300 disabled:opacity-45 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>{isProcessing ? "Processing Backup..." : "Export Full Database JSON"}</span>
                  </button>
                </div>

                {/* Section 2: Import Data */}
                <div className="border border-stone-200/65 bg-white p-4">
                  <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-[#1a1a1a] mb-1.5 flex items-center">
                    <Upload className="h-3.5 w-3.5 text-[#10b981] mr-1.5" />
                    Step 2: Load / Restore Backup (Import JSON)
                  </h4>
                  <p className="text-[11px] text-[#5a5a40] mb-3.5 leading-relaxed">
                    Restore database data from your saved backup file. This will merge backup records directly into whichever active database storage is connected (Simulation Mode or live Cloud Firestore).
                  </p>
                  
                  <label className="block w-full">
                    <span className="sr-only">Choose backup file</span>
                    <div className="border border-dashed border-stone-300 hover:border-[#10b981] transition-colors p-4 flex flex-col items-center justify-center text-center cursor-pointer bg-[#fcfaf7]">
                      <Upload className="h-6 w-6 text-[#10b981]/70 mb-1.5 animate-pulse" />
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
                <div className="border border-[#10b981]/30 bg-[#10b981]/5 p-4 rounded-xs">
                  <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-[#1a1a1a] mb-1.5 flex items-center">
                    <Database className="h-3.5 w-3.5 text-[#10b981] mr-1.5" />
                    Bypass Iframe & Target Storage Environment
                  </h4>
                  <p className="text-[11px] text-[#5a5a40] mb-3 leading-relaxed">
                    Currently connected to: <strong className="text-[#10b981]">{simulated ? "Local Sandbox Simulator" : "Live Cloud Firestore"}</strong>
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
                    className="w-full flex items-center justify-center space-x-2 py-2 border border-[#10b981]/40 bg-[#fcfaf7] hover:bg-[#10b981]/10 text-[#10b981] text-[9.5px] font-bold uppercase tracking-wider transition-colors duration-200 cursor-pointer"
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
                    <li>Add your manual Firebase Config variables on Vercel as environment variables (prefixed with <code className="font-mono text-[9px] text-[#10b981] font-bold">VITE_FIREBASE_</code>).</li>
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
