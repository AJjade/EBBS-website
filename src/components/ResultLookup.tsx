/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { QuizResult } from '../types';
import React, { useState, useEffect } from 'react';
import { GraduationCap, Search, CheckCircle2, AlertCircle, ChevronDown, BookOpen, Users, Award, FileCheck, Check, X } from 'lucide-react';
import { getResources, saveResource, removeResource, SimulatedUserState, getAllQuizResults, saveQuizResult, removeQuizResult } from '../firebase';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'motion/react';
import ForgotRegistration from './ForgotRegistration';
import GradesManager from './GradesManager';
import {
  AK_A,
  AK_B,
  BOOKS_A,
  BOOKS_B,
  PASS_MARK,
  QS_A,
  QS_B,
  STUDENTS_A,
  STUDENTS_B
} from '../data/quizData';

interface ResultLookupProps {
  currentUser: SimulatedUserState | null;
}

const PREVIOUS_SCORES_MAP: Record<number, number> = {
  819215: 75,
  665395: 74,
  546022: 43,
  874628: 45,
  447840: 64,
  527723: 50,
  925023: 65,
  878333: 65,
  236351: 71,
  260071: 71,
  166172: 64,
  192149: 47,
  399136: 49,
  793810: 60,
  223104: 63,
  805840: 69,
  498011: 37,
  715208: 72,
  486173: 71,
  645313: 56,
  364199: 53,
  407153: 59,
  772655: 64,
  903070: 55,
  554677: 64,
  721951: 59,
  360493: 61,
  695356: 62,
  532444: 61,
  656213: 31,
  473516: 63,
  732577: 61,
  681036: 61,
  885978: 62,
  955775: 41,
  691755: 65
};

export default function ResultLookup({ currentUser }: ResultLookupProps) {
  const [currentGroup, setCurrentGroup] = useState<number>(2);
  const [lookupValue, setLookupValue] = useState<string>('');
  const [searchTriggered, setSearchTriggered] = useState<boolean>(false);
  const [viewingTeacherDashboard, setViewingTeacherDashboard] = useState<boolean>(false);
  const [expandedSection, setExpandedSection] = useState(false);
  const [firebaseResults, setFirebaseResults] = useState<QuizResult[]>([]);

  useEffect(() => {
    async function fetchOverrides() {
      try {
        const data = await getAllQuizResults();
        setFirebaseResults(data || []);
        
        // Auto-cleanup any residual records for Sarah Jenkins
        const sarahMatches = (data || []).filter(r => {
          const name = (r.studentName || '').toLowerCase();
          return name.includes('sarah') || name.includes('jenkins');
        });
        
        if (sarahMatches.length > 0) {
          console.log("Auto-cleaning Sarah Jenkins record:", sarahMatches);
          for (const s of sarahMatches) {
            await removeQuizResult(s.id || s.registrationNumber);
          }
          // Fetch fresh list
          const freshData = await getAllQuizResults();
          setFirebaseResults(freshData || []);
        }
      } catch (err) {
        console.error("Error fetching overrides:", err);
        setFirebaseResults([]);
      }
    }
    fetchOverrides();

    // Center registration/serial number search bar on mobile on load
    if (window.innerWidth < 1024) {
      setTimeout(() => {
        const searchBoxEl = document.getElementById('transcript-search-box');
        if (searchBoxEl) {
          searchBoxEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 150);
    }
  }, []);

  useEffect(() => {
    if (searchTriggered) {
      setTimeout(() => {
        if (window.innerWidth < 1024) {
          const nameArea = document.getElementById('student-name-area');
          if (nameArea) {
            const y = nameArea.getBoundingClientRect().top + window.scrollY - 10;
            window.scrollTo({ top: y, behavior: 'smooth' });
          } else {
            const resultsEl = document.getElementById('results-area');
            if (resultsEl) {
              const y = resultsEl.getBoundingClientRect().top + window.scrollY - 20;
              window.scrollTo({ top: y, behavior: 'smooth' });
            }
          }
        } else {
          const resultsEl = document.getElementById('results-area');
          if (resultsEl) {
            const y = resultsEl.getBoundingClientRect().top + window.scrollY - 20;
            window.scrollTo({ top: y, behavior: 'smooth' });
          }
        }
      }, 100);
    }
  }, [searchTriggered]);

  const handleLookup = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!lookupValue.trim()) return;
    
    if (lookupValue.trim().toLowerCase() === 'onemoment150905') {
       setViewingTeacherDashboard(true);
       setSearchTriggered(true);
       return;
    }
    
    setViewingTeacherDashboard(false);
    setSearchTriggered(true);
  };

  const getStudent = () => {
    const val = lookupValue.trim();
    if (!val) return null;

    const targetGroupCode = currentGroup === 1 ? 'A' : 'B';
    const sRecord = (firebaseResults || []).find(r => 
      r && r.registrationNumber === val && r.remarks === targetGroupCode
    );

    if (!sRecord) {
      const localId = Number(val);
      if (targetGroupCode === 'A' && STUDENTS_A[localId]) {
        const student = STUDENTS_A[localId];
        return {
          ...student,
          answers: student.answers || [],
          previousScore: PREVIOUS_SCORES_MAP[localId] !== undefined ? PREVIOUS_SCORES_MAP[localId] : (student?.previousScore || 0)
        };
      }
      if (targetGroupCode === 'B' && STUDENTS_B[localId]) {
        const student = STUDENTS_B[localId];
        return {
          ...student,
          answers: student.answers || [],
          previousScore: PREVIOUS_SCORES_MAP[localId] !== undefined ? PREVIOUS_SCORES_MAP[localId] : (student?.previousScore || 0)
        };
      }
      return null;
    }

    let answers: string[] = sRecord.answers && Array.isArray(sRecord.answers) ? [...sRecord.answers] : [];
    
    // Fallback search locally if firebase retrieved answers array is empty or corrupt
    if (answers.length === 0) {
      const lid = Number(val);
      if (targetGroupCode === 'A' && STUDENTS_A[lid]?.answers) {
        answers = [...STUDENTS_A[lid].answers];
      } else if (targetGroupCode === 'B' && STUDENTS_B[lid]?.answers) {
        answers = [...STUDENTS_B[lid].answers];
      }
    }

    if (sRecord.answersOverride) {
       Object.entries(sRecord.answersOverride).forEach(([q, ans]) => {
          answers[Number(q)] = ans as string;
       });
    }

    let recoveredName = sRecord.studentName;
    if (!recoveredName || recoveredName === 'Unknown Student') {
      const lid = Number(val);
      if (targetGroupCode === 'A' && STUDENTS_A[lid]?.name) {
        recoveredName = STUDENTS_A[lid].name;
      } else if (targetGroupCode === 'B' && STUDENTS_B[lid]?.name) {
        recoveredName = STUDENTS_B[lid].name;
      }
    }

    const prevScore = PREVIOUS_SCORES_MAP[Number(sRecord.registrationNumber)] !== undefined
      ? PREVIOUS_SCORES_MAP[Number(sRecord.registrationNumber)]
      : 0;

    return {
      id: Number(sRecord.registrationNumber) || Number(val) || 0,
      name: recoveredName || 'Unknown Student',
      group: sRecord.remarks || targetGroupCode,
      answers: answers,
      previousScore: prevScore
    };
  };

  const student = getStudent();

  return (
    <div className="flex flex-col space-y-6 items-center max-w-5xl mx-auto w-full pb-16">

      {/* Header Panel */}
      <div className="text-center mb-6">
        <h1 className="font-serif italic text-3xl font-bold text-[#1a1a1a]">Official Examination Registry</h1>
        <p className="text-xs font-serif text-[#5a5a40] max-w-xl mx-auto mt-2">
          Full Canon: 66 Books (Genesis through Revelation)
        </p>
      </div>

      {/* Lookup Card Box */}
      <div id="transcript-search-box" className="bg-transparent border border-[#1a1a1a]/10 p-6 sm:p-8 flex flex-col justify-center text-center max-w-2xl mx-auto w-full">
        <div className="mx-auto bg-[#f5f5f0] border border-[#1a1a1a]/10 p-2.5 flex items-center justify-center text-[#b87333] w-12 h-12 mb-4">
          <GraduationCap className="h-6 w-6" />
        </div>

        <h2 className="font-serif italic text-xl font-bold text-[#1a1a1a]">Secure Transcript Search Desk</h2>
        <p className="text-xs font-serif text-[#5a5a40] max-w-sm mx-auto mt-1 leading-relaxed">
          Student records are highly confidential. Please enter your issued identity number to verify transcript and score marks.
        </p>

        {/* Group Selector */}
        <div className="grid grid-cols-2 w-full max-w-xs mx-auto mt-6 border-b border-[#1a1a1a]/10">
          <button
            onClick={() => { setCurrentGroup(1); setSearchTriggered(false); }}
            className={`pb-2 text-[10px] font-bold uppercase tracking-widest transition-colors flex flex-col items-center justify-center cursor-pointer ${
              currentGroup === 1 ? 'border-b-2 border-[#b87333] text-[#b87333]' : 'text-[#5a5a40] hover:text-[#1a1a1a] border-b-2 border-transparent'
            }`}
          >
            <span className="whitespace-nowrap">Group A</span>
            <span className="block text-[8px] tracking-wider mt-1 text-inherit opacity-85 font-semibold whitespace-nowrap">(Kids)</span>
          </button>
          <button
            onClick={() => { setCurrentGroup(2); setSearchTriggered(false); }}
            className={`pb-2 text-[10px] font-bold uppercase tracking-widest transition-colors flex flex-col items-center justify-center cursor-pointer ${
              currentGroup === 2 ? 'border-b-2 border-[#b87333] text-[#b87333]' : 'text-[#5a5a40] hover:text-[#1a1a1a] border-b-2 border-transparent'
            }`}
          >
            <span className="whitespace-nowrap">Group B</span>
            <span className="block text-[8px] tracking-wider mt-1 text-inherit opacity-85 font-semibold whitespace-nowrap">(Adults)</span>
          </button>
        </div>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mt-6 max-w-md mx-auto w-full">
          <div className="flex-1 relative">
            <input
              type="text"
              required
              placeholder="ID / Registration No (e.g. xxxxxx)"
              value={lookupValue}
              onChange={(e) => { setLookupValue(e.target.value); setSearchTriggered(false); }}
              className="w-full px-4 py-2.5 bg-white border border-[#1a1a1a]/10 text-sm text-[#1a1a1a] focus:outline-none focus:border-[#b87333] font-mono font-bold text-center tracking-widest"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#1a1a1a] text-[#fcfaf7] hover:bg-[#b87333] text-[10px] font-bold uppercase tracking-widest cursor-pointer transition flex items-center justify-center space-x-1.5"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Retrieve</span>
          </button>
        </form>
      </div>

      {/* Forgot registration helpline */}
      <ForgotRegistration />

      {/* Results Area */}
      {searchTriggered && (
        <div id="results-area" className="w-full max-w-4xl mx-auto animate-[fadeIn_0.3s_ease_forwards]">
          {viewingTeacherDashboard ? (
            <TeacherDashboard />
          ) : !student ? (
            <div className="bg-transparent border border-[#1a1a1a]/10 p-8 text-center w-full">
              <AlertCircle className="h-8 w-8 text-[#b87333] mx-auto mb-2" />
              <span className="text-[10px] font-mono font-bold text-[#b87333] tracking-widest uppercase block">Registry Exception</span>
              <p className="text-xs font-serif text-[#5a5a40] max-w-sm mx-auto mt-1">
                Could not locate marks cataloged under <strong className="font-mono text-[#1a1a1a]">"{lookupValue}"</strong>.
                {currentGroup === 1 ? ' Please check your registration number.' : ' Please check your registration number.'}
              </p>
            </div>
          ) : (
            <ScoreCard 
               student={student} 
               AK={currentGroup === 1 ? AK_A : AK_B} 
               BOOKS={currentGroup === 1 ? BOOKS_A : BOOKS_B} 
               QS={currentGroup === 1 ? QS_A : QS_B} 
               grp={currentGroup === 1 ? 'A' : 'B'}
               expandedSection={expandedSection}
               setExpandedSection={setExpandedSection}
            />
          )}
        </div>
      )}

      {/* Footer Note */}
      <div className="w-full max-w-md mx-auto text-center pt-8 border-t border-[#1a1a1a]/10 mt-8">
        <p className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#5a5a40]">Bible Quiz · May 2026 · Soli Deo Gloria</p>
      </div>
    </div>
  );
}

export function isAnswerCorrect(answer: string | undefined | null, keyVal: string): boolean {
  if (!answer) return false;
  const cleanedAns = answer.trim().toUpperCase();
  if (cleanedAns === '' || cleanedAns === 'N' || cleanedAns === 'BLANK') {
    return false;
  }
  if (!keyVal) return false;
  const cleanedKey = keyVal.trim().toUpperCase();
  if (cleanedKey.includes('|')) {
    const keys = cleanedKey.split('|').map(k => k.trim());
    return keys.includes(cleanedAns);
  }
  return cleanedAns === cleanedKey;
}

export function displayKey(keyVal: string): string {
  if (!keyVal) return '';
  return keyVal.replace('|', ' or ');
}

function pct(c: number, t: number) {
  return Math.round((c / t) * 100);
}

function getGradeLabel(score: number): string {
  const p = pct(score, 100);
  if (p >= 95) return 'A+';
  if (p >= 85) return 'A';
  if (p >= 75) return 'B+';
  if (p >= 65) return 'B';
  if (p >= 55) return 'C';
  if (p >= PASS_MARK) return 'D';
  return 'F';
}

function getPerfWord(p: number): string {
  if (p >= 90) return 'Outstanding';
  if (p >= 75) return 'Good';
  if (p >= 55) return 'Satisfactory';
  if (p >= PASS_MARK) return 'Pass';
  return 'Below Pass Mark';
}

function ScoreCard({ student, AK, BOOKS, QS, grp, expandedSection, setExpandedSection }: any) {
  let correct = 0;
  let wrongOptionCount = 0;
  let blankCount = 0;
  let wrong: number[] = [];
  for (let i = 0; i < 100; i++) {
    const ans = (student.answers || [])[i];
    const key = AK[i];
    if (isAnswerCorrect(ans, key)) {
      correct++;
    } else {
      wrong.push(i + 1);
      const cleaned = (ans || '').trim().toUpperCase();
      const isBlank = cleaned === '' || cleaned === 'N' || cleaned === 'BLANK' || ans === undefined || ans === null;
      if (isBlank) {
        blankCount++;
      } else {
        wrongOptionCount++;
      }
    }
  }

  const score500 = (correct * 5) - (wrongOptionCount * 2);
  const p = pct(correct, 100);
  const gl = getGradeLabel(correct);
  const passed = correct >= PASS_MARK;
  const margin = Math.abs(correct - PASS_MARK);

  useEffect(() => {
    if (p >= 90) {
      const duration = 3 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 100 };

      const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

      const interval: any = setInterval(function() {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } }));
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } }));
      }, 250);
      
      return () => clearInterval(interval);
    }
  }, [p]);

  return (
    <div className="w-full flex flex-col space-y-6">
      
      {/* 1. Official Certificate Header */}
      <div className="bg-[#fcfbf9] border border-[#1a1a1a]/15 p-8 w-full relative overflow-hidden">
        <div className="absolute right-[-40px] top-[-30px] opacity-[0.02] pointer-events-none text-[#1a1a1a]">
          <Award className="w-80 h-80" />
        </div>

        <div className="flex justify-between items-start pb-4 border-b border-[#1a1a1a]/10 mb-6">
          <div>
            <span className="text-[9px] font-bold text-[#b87333] uppercase tracking-[0.2em] block">Veritas Seminary Examination Board</span>
            <h3 className="font-serif italic text-xl font-bold text-[#1a1a1a] mt-1.5">Official Student Score Report</h3>
          </div>
          <div className="border border-[#b87333]/30 bg-[#fbf5ee] text-[#b87333] px-3 py-1 text-[9px] font-mono font-bold tracking-wider uppercase flex items-center space-x-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#b87333]" />
            <span>Score Verified</span>
          </div>
        </div>

        <div id="student-name-area" className="flex justify-between items-start gap-4 mb-8 text-left">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40]">Student Scholar</p>
            <p className="text-xl font-bold text-[#1a1a1a] mt-1 font-serif">{student.name}</p>
            <span className={`inline-block text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 mt-2 border ${grp === 'A' ? 'border-[#b87333]/30 text-[#b87333] bg-[#fbf5ee]' : 'border-[#1a1a1a]/20 text-[#1a1a1a] bg-[#f5f5f0]'}`}>
              {grp === 'A' ? 'GROUP A · KIDS' : 'GROUP B · ADULTS'}
            </span>
          </div>
          <div className="text-right">
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40]">{grp === 'A' ? 'Serial No.' : 'Reg. No.'}</p>
            <p className="text-xl font-mono font-bold text-[#1a1a1a] mt-1">{student.id}</p>
          </div>
        </div>

        {/* Pass/Fail Banner */}
        <div className={`p-4 flex items-center justify-between border mb-8 ${passed ? 'bg-[#eaf7ea]/50 border-[#8fcf8f]/50 text-[#1a5e1a]' : 'bg-[#fbf0f0]/50 border-[#e8baba]/50 text-[#8a1f1f]'}`}>
          <div className="flex items-center space-x-2">
            {passed ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
            <span className="font-bold text-sm tracking-wide uppercase">{passed ? 'Passed Examination' : 'Did Not Pass'}</span>
          </div>
          <span className="text-xs font-serif italic">
            {passed ? `${correct - PASS_MARK} marks above pass mark (${PASS_MARK})` : `${PASS_MARK - correct} marks below pass mark (${PASS_MARK})`}
          </span>
        </div>

        {/* High Score Celebration or Standard Banner */}
        <motion.div
          id="main-score-area"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className={`relative overflow-hidden border p-8 mb-8 text-center flex flex-col items-center justify-center bg-[#fcfaf7] ${
            p >= 90 
              ? 'border-[#b87333]/40 shadow-xl shadow-[#b87333]/5' 
              : 'border-[#1a1a1a]/10'
          }`}
        >
          {p >= 90 && (
            <motion.div 
              className="absolute inset-0 bg-gradient-to-r from-transparent via-[#b87333]/5 to-transparent skew-x-12"
              initial={{ x: '-100%' }}
              animate={{ x: '200%' }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            />
          )}
          
          <span className={`text-[10px] uppercase font-bold tracking-widest block mb-1 ${p >= 90 ? 'text-[#b87333]' : 'text-[#5a5a40]'}`}>
            Final Examination Score
          </span>
          
          <div className="flex flex-col items-center justify-center">
            <motion.div 
              initial={{ scale: 0.5 }}
              animate={{ scale: p >= 90 ? [1, 1.05, 1] : 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className={`font-serif italic font-black flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 ${
                p >= 90 ? 'text-6xl sm:text-7xl text-[#1a1a1a]' : 'text-5xl sm:text-6xl text-[#1a1a1a]'
              }`}
            >
              <div className="flex items-baseline justify-center">
                <span>{p}</span>
                <span className="font-sans font-semibold text-2xl sm:text-3xl text-[#5a5a40]/70 ml-1">/ 100</span>
              </div>
              
              <div className="font-sans font-bold text-2xl sm:text-3xl text-[#b87333] flex items-baseline justify-center">
                <span className="text-[#1a1a1a]/15 text-lg sm:text-xl font-normal mx-1 select-none">|</span>
                <span>{score500}</span>
                <span className="text-sm sm:text-base text-[#b87333]/70 font-semibold ml-0.5">/ 500</span>
              </div>
            </motion.div>

            <div className="text-[10px] font-mono text-[#5a5a40] mt-3 uppercase tracking-wider bg-[#b87333]/5 border border-[#b87333]/15 px-3 py-1.5 rounded-none flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <span className="font-bold text-[#b87333]">+5/-2 System:</span>
              <span>{correct} Correct ({correct * 5} pts)</span>
              <span>·</span>
              <span>{wrongOptionCount} Wrong (-{wrongOptionCount * 2} pts)</span>
              <span>·</span>
              <span>{blankCount} Blank (0 pts)</span>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-8 mt-6 w-full max-w-xs mx-auto">
            <div className="text-center bg-white border border-[#1a1a1a]/10 py-3">
              <span className="text-[9px] uppercase font-bold tracking-wider block text-[#5a5a40]">Correct</span>
              <span className="text-xl font-serif font-bold mt-1 text-[#2d6b2a]">{correct}</span>
            </div>
            <div className="text-center bg-white border border-[#1a1a1a]/10 py-3">
              <span className="text-[9px] uppercase font-bold tracking-wider block text-[#5a5a40]">Wrong</span>
              <span className="text-xl font-serif font-bold mt-1 text-[#8a2020]">{wrong.length}</span>
            </div>
          </div>
          {student.previousScore !== undefined && (
            <div className="absolute bottom-2 right-3 text-[9px] font-mono font-bold text-[#5a5a40] opacity-60">
              Your mark last time: {student.previousScore}/100
            </div>
          )}
        </motion.div>
      </div>

      {/* 2. Book-wise Breakdown */}
      <div className="w-full text-left">
        <h4 className="font-serif italic text-lg font-bold text-[#1a1a1a] mb-4 flex items-center after:content-[''] after:flex-1 after:h-[1px] after:bg-[#1a1a1a]/10 after:ml-4">
          <BookOpen className="h-4 w-4 text-[#b87333] mr-2" /> Book-wise Breakdown
        </h4>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {BOOKS.map((b: any) => {
            if (b.qs.length === 0) return null;
            let bc = 0;
            let bw: number[] = [];
            for (const q of b.qs) {
              if (isAnswerCorrect((student.answers || [])[q - 1], AK[q - 1])) bc++;
              else bw.push(q);
            }
            const bp = pct(bc, b.qs.length);
            
            return (
              <div key={b.name} className="bg-white border border-[#1a1a1a]/10 p-5 relative overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="text-[10px] font-bold tracking-[0.14em] uppercase mb-3 text-[#5a5a40]">{b.name}</div>
                  <div className="flex items-baseline gap-1.5 mb-2">
                    <span className="text-3xl font-serif font-bold text-[#1a1a1a]">{bc}</span>
                    <span className="text-sm text-[#5a5a40]">/ {b.qs.length}</span>
                  </div>
                  <div className="text-xs italic text-[#5a5a40] mb-3">{bp}% correct accuracy</div>
                </div>
                
                <div>
                  <div className="h-1 w-full bg-[#f5f5f0] mb-3 overflow-hidden">
                    <div className="h-full bg-[#b87333] transition-all duration-500" style={{ width: `${bp}%` }} />
                  </div>
                  <div className="text-[10px] leading-relaxed font-mono text-[#5a5a40] bg-[#fcfaf7] p-2 border border-[#1a1a1a]/5 h-16 overflow-y-auto">
                    {bw.length ? `Missed: Q${bw.join(', Q')}` : <span className="text-[#2d6b2a] italic flex items-center"><Check className="h-3 w-3 mr-1"/> Flawless Exegesis</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Detailed Wrong Questions Tracker */}
      <div className="w-full text-left">
        <h4 className="font-serif italic text-lg font-bold text-[#1a1a1a] mb-4 flex items-center after:content-[''] after:flex-1 after:h-[1px] after:bg-[#1a1a1a]/10 after:ml-4">
          <FileCheck className="h-4 w-4 text-[#b87333] mr-2" /> Areas for Review <span className="text-sm font-sans font-normal text-[#5a5a40] ml-2">({wrong.length} missed)</span>
        </h4>
        
        <div className="bg-white border border-[#1a1a1a]/10 p-6 flex flex-wrap gap-2">
          {wrong.length > 0 ? (
            wrong.map((q) => (
              <span key={q} className="text-[10px] font-mono font-bold py-1 px-2 text-[#8a1f1f] bg-[#fbf0f0] border border-[#e8baba]">
                Q{q}
              </span>
            ))
          ) : (
            <div className="text-sm text-[#2d6b2a] italic p-4 w-full text-center">🎉 Flawless score — all 100 questions answered correctly!</div>
          )}
        </div>
      </div>

      {/* 4. Complete Questionnaire */}
      <div className="w-full text-left bg-white border border-[#1a1a1a]/10">
        <button
          onClick={() => setExpandedSection(!expandedSection)}
          className="w-full py-4 px-6 bg-[#f5f5f0] hover:bg-[#fbf5ee] text-[#1a1a1a] text-xs font-bold uppercase tracking-wider flex items-center justify-between transition-colors"
        >
          <span>View Complete Assessment (100 Questions)</span>
          <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${expandedSection ? 'rotate-180 text-[#b87333]' : 'text-[#5a5a40]'}`} />
        </button>

        {expandedSection && (
          <div className="overflow-x-auto p-0">
            <table className="w-full border-collapse text-xs text-left">
              <thead>
                <tr className="bg-white border-b-2 border-[#1a1a1a]/10 text-[#5a5a40] text-[9px] uppercase tracking-widest">
                  <th className="py-3 px-4 font-bold w-12">No.</th>
                  <th className="py-3 px-4 font-bold">Answer Provided</th>
                  <th className="py-3 px-4 font-bold">Key</th>
                  <th className="py-3 px-4 font-bold text-center">Status</th>
                  <th className="py-3 px-4 font-bold max-w-md">Question Text</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1a]/5">
                {Array.from({ length: 100 }).map((_, i) => {
                  const q = i + 1;
                  const marked = ((student.answers || [])[i] || '').trim().toUpperCase();
                  const isBlank = marked === '' || marked === 'N' || marked === 'BLANK';
                  const key = AK[i];
                  const ok = isBlank ? false : isAnswerCorrect(marked, key);
                  const qtext = QS[i] || '';
                  return (
                    <tr key={i} className={`hover:bg-[#f5f5f0]/50 transition-colors ${!ok ? 'bg-[#fbf0f0]/30' : ''}`}>
                      <td className="py-3 px-4 font-mono font-bold text-[#1a1a1a]">{q}</td>
                      <td className={`py-3 px-4 font-bold ${ok ? 'text-[#2d6b2a]' : 'text-[#8a2020]'}`}>{isBlank ? '—' : marked}</td>
                      <td className="py-3 px-4 font-mono text-[#5a5a40]">{displayKey(key)}</td>
                      <td className="py-3 px-4 text-center">
                        {ok ? <Check className="h-4 w-4 text-[#2d6b2a] mx-auto" /> : <X className="h-4 w-4 text-[#8a2020] mx-auto" />}
                      </td>
                      <td className="py-3 px-4 font-serif italic text-[#5a5a40] max-w-md truncate" title={qtext}>{qtext}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function TeacherDashboard() {
  const [results, setResults] = useState<QuizResult[]>([]);
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [selectedQIndex, setSelectedQIndex] = useState<number>(0);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'roster' | 'consolidated'>('roster');

  useEffect(() => {
    async function fetchData() {
      try {
        const data = await getAllQuizResults();
        setResults(data || []);
      } catch (err) {
        console.error("Error fetching quiz results:", err);
        setResults([]);
      }
    }
    fetchData();
  }, []);

  const handleSaveActiveQuestionOverride = async (qIndex: number, newOption: string | null) => {
     if (!editingStudent) return;
     setIsSaving(true);
     const fbDocId = `${editingStudent.group === 'A' ? 'A' : 'B'}_${editingStudent.id}`;
     let existing = results.find(r => r.id === fbDocId);
     
     const updatedOverrides = existing?.answersOverride ? { ...existing.answersOverride } : {};
     if (newOption === null) {
       delete updatedOverrides[qIndex];
     } else {
       updatedOverrides[qIndex] = newOption;
     }

     const payload: QuizResult = {
        id: fbDocId,
        registrationNumber: String(editingStudent.id),
        studentName: editingStudent.name,
        quizTitle: 'May 2026 Quiz',
        score: existing?.score || editingStudent.score,
        totalMarks: 100,
        remarks: editingStudent.group,
        answers: editingStudent.answers,
        answersOverride: updatedOverrides,
        createdAt: existing?.createdAt || new Date().toISOString()
     };
     
     try {
       await saveQuizResult(payload);
       const data = await getAllQuizResults();
       setResults(data);
     } catch (err) {
       alert("Error applying correction in database.");
     } finally {
       setIsSaving(false);
     }
  };

  const calcScore = (answers: string[], key: string[]) => {
    return answers.reduce((acc: number, ans: string, i: number) => acc + (isAnswerCorrect(ans, key[i]) ? 1 : 0), 0);
  };

  let allStudents: any[] = [];

  const addLocalGroup = (localDict: Record<number, any>, groupCode: string, groupName: string, AK: string[]) => {
    Object.values(localDict).forEach(std => {
      const fbResult = (results || []).find(r => r && r.registrationNumber === String(std.id) && r.remarks === groupCode);
      const answers = fbResult && Array.isArray(fbResult.answers) ? [...fbResult.answers] : (std.answers ? [...std.answers] : []);
      if (fbResult?.answersOverride) {
         Object.entries(fbResult.answersOverride).forEach(([q, ans]) => {
            answers[Number(q)] = ans as string;
         });
      }
      // re-calculate standard multiple choice logic (A,B,C,D|A)
      let score = 0;
      let wrongOptionCount = 0;
      for (let i = 0; i < answers.length; i++) {
        const ans = answers[i];
        if (isAnswerCorrect(ans, AK[i])) {
          score++;
        } else {
          const cleaned = (ans || '').trim().toUpperCase();
          const isBlank = cleaned === '' || cleaned === 'N' || cleaned === 'BLANK' || ans === undefined || ans === null;
          if (!isBlank) {
            wrongOptionCount++;
          }
        }
      }
      const score500 = (score * 5) - (wrongOptionCount * 2);
      allStudents.push({
        id: std.id,
        name: std.name,
        group: groupCode,
        answers: std.answers || [], // original
        score,
        score500,
        totalMarks: 100,
        groupName
      });
    });
  };

  addLocalGroup(STUDENTS_A, 'A', 'Group A (Kids)', AK_A);
  addLocalGroup(STUDENTS_B, 'B', 'Group B (Adults)', AK_B);

  // Add any pure-firebase students that might not be in local
  (results || []).forEach((r) => {
    if (!r) return;
    if (!allStudents.find(s => String(s.id) === r.registrationNumber && s.group === r.remarks)) {
      const isGroupA = r.remarks === 'A';
      const AK = isGroupA ? AK_A : AK_B;
      const answers = r.answers && Array.isArray(r.answers) ? [...r.answers] : [];
      if (r.answersOverride) {
         Object.entries(r.answersOverride).forEach(([q, ans]) => {
            answers[Number(q)] = ans as string;
         });
      }
      let score = 0;
      let wrongOptionCount = 0;
      for (let i = 0; i < answers.length; i++) {
        const ans = answers[i];
        if (isAnswerCorrect(ans, AK[i])) {
          score++;
        } else {
          const cleaned = (ans || '').trim().toUpperCase();
          const isBlank = cleaned === '' || cleaned === 'N' || cleaned === 'BLANK' || ans === undefined || ans === null;
          if (!isBlank) {
            wrongOptionCount++;
          }
        }
      }
      const score500 = (score * 5) - (wrongOptionCount * 2);
      allStudents.push({
        id: Number(r.registrationNumber) || 0,
        name: r.studentName || 'Unknown Student',
        group: r.remarks || 'B',
        answers: r.answers || [],
        score,
        score500,
        totalMarks: 100,
        groupName: isGroupA ? 'Group A (Kids)' : 'Group B (Adults)'
      });
    }
  });

  allStudents.sort((a, b) => (b.score / b.totalMarks) - (a.score / a.totalMarks));

  return (
    <div className="w-full">
      <div className="flex gap-2 mb-4">
        <button 
          onClick={() => setActiveTab('roster')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-colors ${activeTab === 'roster' ? 'bg-[#1a1a1a] text-white border-b-2 border-[#b87333]' : 'bg-[#fcfaf7] border border-[#1a1a1a]/10 text-[#5a5a40] hover:text-[#1a1a1a]'}`}
        >
          Quiz 1 Analytics Roster
        </button>
        <button 
          onClick={() => setActiveTab('consolidated')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-colors ${activeTab === 'consolidated' ? 'bg-[#1a1a1a] text-white border-b-2 border-[#b87333]' : 'bg-[#fcfaf7] border border-[#1a1a1a]/10 text-[#5a5a40] hover:text-[#1a1a1a]'}`}
        >
          Consolidated Grades (Tally)
        </button>
      </div>

      {activeTab === 'consolidated' ? (
        <GradesManager />
      ) : (
        <div className="bg-white border border-[#1a1a1a]/10 w-full mb-8">
          <div className="bg-[#1a1a1a] p-6 text-center border-b-[4px] border-[#b87333]">
            <Users className="h-8 w-8 text-[#b87333] mx-auto mb-3" />
            <h3 className="font-serif italic text-2xl font-bold text-white">Teacher Dashboard: Master Roster</h3>
            <p className="text-[10px] text-[#f5f5f0]/70 uppercase tracking-widest font-mono mt-2">Classified Global Rankings View</p>
          </div>

          {editingStudent && (() => {
         const fbResult = results.find(r => r.id === `${editingStudent.group}_${editingStudent.id}`);
         const studentAnswers = [...(editingStudent.answers || [])];
         if (fbResult?.answersOverride) {
            Object.entries(fbResult.answersOverride).forEach(([q, ans]) => {
               studentAnswers[Number(q)] = ans as string;
            });
         }
         const AK = editingStudent.group === 'A' ? AK_A : AK_B;
         const QS = editingStudent.group === 'A' ? QS_A : QS_B;
         const currentScore = calcScore(studentAnswers, AK);

         let currentWrongOptionCount = 0;
         for (let idx = 0; idx < studentAnswers.length; idx++) {
           const ans = studentAnswers[idx];
           const key = AK[idx];
           if (!isAnswerCorrect(ans, key)) {
             const cleaned = (ans || '').trim().toUpperCase();
             const isBlank = cleaned === '' || cleaned === 'N' || cleaned === 'BLANK' || ans === undefined || ans === null;
             if (!isBlank) {
               currentWrongOptionCount++;
             }
           }
         }
         const currentScore500 = (currentScore * 5) - (currentWrongOptionCount * 2);

         return (
          <div className="p-6 bg-[#fcfaf7] border-b border-[#1a1a1a]/15 text-[#1a1a1a]">
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#1a1a1a]/10 mb-6 font-serif">
                <div>
                  <h4 className="font-serif font-bold italic text-xl text-[#b87333]">
                    Evaluations Adjustments: {editingStudent.name}
                  </h4>
                  <p className="text-xs text-[#5a5a40] mt-1 font-serif">
                    Sub-class: <span className="font-sans font-bold text-xs text-[#1a1a1a] uppercase">{editingStudent.group === 'A' ? 'Group A (Kids)' : 'Group B (Adults)'}</span>
                    <span className="mx-2">|</span>
                    Registration ID: <span className="font-mono font-bold text-[#1a1a1a]">{editingStudent.id}</span>
                  </p>
                </div>
                <div className="mt-4 md:mt-0 bg-[#f5f5f0] border border-[#1a1a1a]/10 px-6 py-3 text-center">
                  <span className="text-[10px] text-[#5a5a40] uppercase font-bold tracking-wider block">Live Score</span>
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-2xl font-serif font-bold text-[#1a1a1a]">
                      {currentScore} <span className="text-sm text-[#5a5a40]">/ 100</span>
                    </span>
                    <span className="text-xs font-mono font-bold text-[#b87333] mt-0.5">
                      ({currentScore500} / 500)
                    </span>
                  </div>
                </div>
              </div>

              {/* Layout Grid: 100 questions grid on left, focused question detail editor on right */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Visual Questions Grid - 100 boxes */}
                <div className="lg:col-span-8">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5a5a40]">
                      Question Navigator (1 to 100)
                    </span>
                    <span className="text-[10px] font-mono text-[#5a5a40] italic">
                      Click any block to focus adjustments
                    </span>
                  </div>

                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 max-h-[300px] overflow-y-auto p-1.5 bg-[#f5f5f0]/50 border border-[#1a1a1a]/5">
                    {Array.from({ length: 100 }).map((_, idx) => {
                      const qNumber = idx + 1;
                      const isSelected = selectedQIndex === idx;
                      const ansMarked = (studentAnswers[idx] || '').trim().toUpperCase();
                      const isBlank = ansMarked === '' || ansMarked === 'N' || ansMarked === 'BLANK';
                      const ansKey = AK[idx];
                      const isCorrect = isBlank ? false : isAnswerCorrect(ansMarked, ansKey);
                      const isOverridden = fbResult?.answersOverride && fbResult.answersOverride[idx] !== undefined;

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedQIndex(idx)}
                          className={`relative py-2.5 px-1 border flex flex-col items-center justify-center transition-all cursor-pointer ${
                            isSelected 
                              ? 'ring-2 ring-[#b87333] border-[#b87333] scale-105 z-10' 
                              : ''
                          } ${
                            isCorrect 
                              ? 'bg-[#eaf7ea] border-[#8fcf8f] text-[#2d6b2a] hover:bg-[#dfeedf]' 
                              : 'bg-[#fbf0f0] border-[#e8baba] text-[#8a2020] hover:bg-[#f6e4e4]'
                          }`}
                        >
                          <span className="text-[10px] font-mono font-bold">Q{qNumber}</span>
                          <span className="text-xs font-bold mt-0.5">{isBlank ? '-' : ansMarked}</span>
                          {isOverridden && (
                            <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-[#b87333] rounded-full" title="Overridden by Administrator" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-4 mt-3 text-[10px] font-mono text-[#5a5a40]">
                    <div className="flex items-center space-x-1.5">
                      <span className="w-3.5 h-3.5 bg-[#eaf7ea] border border-[#8fcf8f] inline-block" />
                      <span>Correct Answer</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="w-3.5 h-3.5 bg-[#fbf0f0] border border-[#e8baba] inline-block" />
                      <span>Incorrect Answer</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="w-2.5 h-2.5 bg-[#b87333] rounded-full inline-block" />
                      <span>Admin Corrected</span>
                    </div>
                  </div>
                </div>

                {/* Focus Question Detail Adjustments Panel */}
                <div className="lg:col-span-4 bg-white border border-[#1a1a1a]/10 p-5 flex flex-col justify-between">
                  <div className="text-left">
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#b87333] block mb-1">
                      Active Focal Question Info
                    </span>
                    <h5 className="font-serif italic text-lg leading-snug font-bold border-b border-[#1a1a1a]/10 pb-3 mb-4 text-[#1a1a1a]">
                      Question {selectedQIndex + 1} of 100
                    </h5>

                    <p className="text-xs font-serif italic text-[#1a1a1a]/90 leading-relaxed bg-[#fcfaf7] p-3 border border-[#1a1a1a]/5 mb-6 min-h-[4.5rem]">
                      "{QS[selectedQIndex]}"
                    </p>

                    <div className="space-y-4 mb-6">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-[#5a5a40] uppercase font-bold text-[10px] tracking-wider">Correct Answer Key:</span>
                        <span className="font-mono font-bold bg-[#eaf7ea] text-[#2d6b2a] px-2.5 py-1 border border-[#8fcf8f] rounded-none">
                          Option {displayKey(AK[selectedQIndex])}
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="text-[#5a5a40] uppercase font-bold text-[10px] tracking-wider">Student's Response:</span>
                        <span className={`font-mono font-bold px-2.5 py-1 border rounded-none ${
                          isAnswerCorrect(studentAnswers[selectedQIndex], AK[selectedQIndex])
                            ? 'bg-[#eaf7ea] text-[#2d6b2a] border-[#8fcf8f]'
                            : 'bg-[#fbf0f0] text-[#8a2020] border-[#e8baba]'
                        }`}>
                          {studentAnswers[selectedQIndex] && studentAnswers[selectedQIndex] !== 'N' ? `Option ${studentAnswers[selectedQIndex]}` : 'Unanswered (—)'}
                        </span>
                      </div>
                    </div>

                    {/* interactive options selection */}
                    <div className="space-y-2.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block">
                        Admin Option Override
                      </span>
                      <div className="grid grid-cols-4 gap-2">
                        {['A', 'B', 'C', 'D'].map(char => {
                          const isCurrentChoice = studentAnswers[selectedQIndex] === char;
                          return (
                            <button
                              key={char}
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleSaveActiveQuestionOverride(selectedQIndex, char)}
                              className={`py-2 text-xs font-bold transition-all cursor-pointer ${
                                isCurrentChoice
                                  ? 'bg-[#1a1a1a] text-white font-mono'
                                  : 'bg-[#f5f5f0] border border-[#1a1a1a]/10 text-[#1a1a1a] hover:bg-[#1a1a1a]/10 font-mono'
                              }`}
                            >
                              {char}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Option to Undo / Restore original */}
                    {fbResult?.answersOverride && fbResult.answersOverride[selectedQIndex] !== undefined && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSaveActiveQuestionOverride(selectedQIndex, null)}
                        className="w-full mt-3.5 py-1.5 border border-dashed border-[#b87333]/40 text-[#b87333] hover:bg-[#b87333]/5 text-[9px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Reset to Original Answer ({(editingStudent.answers || {})[selectedQIndex]})
                      </button>
                    )}
                  </div>

                  <div className="mt-8 pt-4 border-t border-[#1a1a1a]/10 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setEditingStudent(null)}
                      className="px-5 py-2 border border-[#1a1a1a] bg-[#1a1a1a] hover:bg-[#b87333] text-white text-[10px] font-bold uppercase tracking-wider transition duration-150 cursor-pointer"
                    >
                      Close Adjustments
                    </button>
                  </div>
                </div>
              </div>
          </div>
         );
      })()}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs text-left">
          <thead>
            <tr className="bg-[#f5f5f0] border-b border-[#1a1a1a]/15 text-[#5a5a40] text-[9px] uppercase tracking-widest">
              <th className="py-4 px-4 font-bold text-center">Rank</th>
              <th className="py-4 px-4 font-bold">Group</th>
              <th className="py-4 px-4 font-bold">ID / Reg</th>
              <th className="py-4 px-4 font-bold">Scholar Name</th>
              <th className="py-4 px-4 font-bold">Score</th>
              <th className="py-4 px-4 font-bold">Grade</th>
              <th className="py-4 px-4 font-bold text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1a1a1a]/5">
            {allStudents.map((s, i) => {
              const passed = (s.score / s.totalMarks) * 100 >= PASS_MARK;
              const isEditing = editingStudent?.id === s.id && editingStudent?.group === s.group;
              
              return (
                <tr key={`${s.group}_${s.id}`} className={`${isEditing ? 'bg-[#fbf5ee]' : 'hover:bg-[#fcfaf7]'} transition-colors`}>
                  <td className="py-3 px-4 text-center font-mono">{i + 1}</td>
                  <td className="py-3 px-4 text-[10px] uppercase font-bold text-[#5a5a40]">{s.groupName}</td>
                  <td className="py-3 px-4 font-mono font-bold text-[#1a1a1a]">{s.id}</td>
                  <td className="py-3 px-4 font-serif italic text-sm text-[#1a1a1a]">{s.name}</td>
                  <td className="py-3 px-4">
                     <span className="font-serif font-bold text-[#1a1a1a] text-lg">{s.score}</span>
                     <span className="text-[10px] text-[#5a5a40] ml-1">/ {s.totalMarks}</span>
                  </td>
                  <td className="py-3 px-4 font-bold text-[#b87333]">
                      {getGradeLabel((s.score / s.totalMarks) * 100)}
                  </td>
                  <td className="py-3 px-4 text-center">
                     <button onClick={() => { setEditingStudent(s); setSelectedQIndex(0); }} className="text-[#b87333] font-bold text-[10px] uppercase tracking-wider hover:underline cursor-pointer">
                        Correct Answer
                     </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
      )}
    </div>
  );
}

