/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ClipboardCheck, 
  Search, 
  Key, 
  UploadCloud, 
  Users, 
  Settings, 
  FileCheck, 
  AlertCircle, 
  CheckCircle2, 
  Check, 
  X, 
  PenTool, 
  ChevronDown, 
  ChevronUp, 
  Trash2, 
  CornerDownRight, 
  Sparkles,
  RefreshCw,
  Award
} from 'lucide-react';
import { 
  SimulatedUserState, 
  getTomorrowAnswerKey, 
  saveTomorrowAnswerKey, 
  getTomorrowExamResults, 
  saveTomorrowExamResult, 
  removeTomorrowExamResult 
} from '../firebase';
import { TomorrowExamResult } from '../types';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'motion/react';

interface ExamEvaluatorProps {
  currentUser: SimulatedUserState | null;
}

export default function ExamEvaluator({ currentUser }: ExamEvaluatorProps) {
  const [activeSubTab, setActiveSubTab] = useState<'student-lookup' | 'admin-panel'>(
    currentUser?.role === 'admin' ? 'admin-panel' : 'student-lookup'
  );
  
  const [lookupReg, setLookupReg] = useState<string>('');
  const [searchTriggered, setSearchTriggered] = useState<boolean>(false);
  const [studentResult, setStudentResult] = useState<TomorrowExamResult | null>(null);
  const [dbResults, setDbResults] = useState<TomorrowExamResult[]>([]);
  const [answerKey, setAnswerKey] = useState<Record<string, string>>({});
  const [questionsExpanded, setQuestionsExpanded] = useState<boolean>(false);
  
  // Admin upload states
  const [bulkInput, setBulkInput] = useState<string>('');
  const [bulkAnswerKey, setBulkAnswerKey] = useState<string>('');
  const [parsedStudents, setParsedStudents] = useState<Omit<TomorrowExamResult, 'createdAt'>[]>([]);
  const [parseError, setParseError] = useState<string>('');
  const [uploadSuccess, setUploadSuccess] = useState<string>('');
  
  // Admin roster and editing states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editingStudent, setEditingStudent] = useState<TomorrowExamResult | null>(null);
  const [selectedQNumber, setSelectedQNumber] = useState<string>('1');
  const [customTotalOverride, setCustomTotalOverride] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  
  // Initial database call
  const fetchData = async () => {
    try {
      const results = await getTomorrowExamResults();
      const masterKey = await getTomorrowAnswerKey();
      setDbResults(results);
      setAnswerKey(masterKey);
      
      // format default bulkAnswerKey input
      const formattedKey = Object.entries(masterKey)
        .sort((a, b) => Number(a[0]) - Number(b[0]))
        .map(([q, ans]) => `Q${q}-${ans}`)
        .join(' ');
      setBulkAnswerKey(formattedKey);
    } catch (err) {
      console.error("Error loading exam evaluator datasets:", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [currentUser]);

  // Handle student result lookup
  const handleStudentLookup = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!lookupReg.trim()) return;

    const queryStr = lookupReg.trim().toUpperCase();
    const match = dbResults.find(
      r => r.registrationNumber.toUpperCase() === queryStr || 
           r.studentName.toUpperCase().includes(queryStr)
    );

    setStudentResult(match || null);
    setSearchTriggered(true);

    if (match && calculateFinalScore(match.answers, match.answersOverride).score >= 400) {
      triggerConfetti();
    }
  };

  const triggerConfetti = () => {
    const duration = 2.5 * 1000;
    const end = Date.now() + duration;
    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#b87333', '#fbf5ee', '#1a1a1a']
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#b87333', '#fbf5ee', '#1a1a1a']
      });
      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  };

  // Score Calculator based on +5/-2 system (Omitted / unattempted = 0)
  const calculateFinalScore = (
    studentAnswers: Record<string, string>,
    overrides?: Record<string, string>
  ) => {
    let score = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;
    const finalAnswersObj = { ...studentAnswers, ...overrides };

    for (let i = 1; i <= 100; i++) {
      const qStr = String(i);
      const studentAns = finalAnswersObj[qStr];
      const correctAns = answerKey[qStr];

      if (!studentAns || studentAns.trim() === '') {
        unattemptedCount++;
      } else if (studentAns.toUpperCase() === correctAns?.toUpperCase()) {
        correctCount++;
        score += 5;
      } else {
        incorrectCount++;
        score -= 2;
      }
    }

    return {
      score,
      percentage: Number(((score / 500) * 100).toFixed(1)),
      correctCount,
      incorrectCount,
      unattemptedCount
    };
  };

  // Smart Parser for Bulk Inputs
  const handleParseBulkInput = () => {
    setParseError('');
    setUploadSuccess('');
    setParsedStudents([]);

    if (!bulkInput.trim()) {
      setParseError('Please paste some text into the sheet input area to parse.');
      return;
    }

    const lines = bulkInput.split('\n');
    const resultsList: Omit<TomorrowExamResult, 'createdAt'>[] = [];

    lines.forEach((line, idx) => {
      const cleanedLine = line.trim();
      if (!cleanedLine) return; // skip empty lines

      let studentName = '';
      let registrationNumber = '';
      let answersText = '';

      // Check if line contains common delimiters (pipe, comma or tab)
      if (cleanedLine.includes('|') || cleanedLine.includes(',') || cleanedLine.includes('\t')) {
        const delimiter = cleanedLine.includes('|') ? '|' : (cleanedLine.includes('\t') ? '\t' : ',');
        const cols = cleanedLine.split(delimiter).map(c => c.trim());
        
        studentName = cols[0] || `Student #${idx + 1}`;
        registrationNumber = cols[1] || `REG-${idx + 1000}`;
        answersText = cols.slice(2).join(' ');
      } else {
        // Space separated scan: E.g., "Angel Mary 99002 Q1-A Q2-B Q3-C"
        // Find all regex elements matching Q1-A or Q\s+-\s+A
        const answerPattern = /Q\d+-\s*[A-DFa-df]/gi;
        const answersFound = cleanedLine.match(answerPattern);
        
        if (answersFound) {
          answersText = answersFound.join(' ');
          
          // The pre-answers text contains the name and registration number
          const preAnswersIndex = cleanedLine.search(/Q\d+-/i);
          const preAnswersText = cleanedLine.substring(0, preAnswersIndex).trim();
          
          // Find numerical sequence for registration key (typically 3 to 8 digits)
          const regMatch = preAnswersText.match(/\b\d{3,8}\b/);
          if (regMatch) {
            registrationNumber = regMatch[0];
            studentName = preAnswersText.replace(registrationNumber, '').trim().replace(/\s+/g, ' ');
          } else {
            // Find last word or last chunk
            const chunks = preAnswersText.split(' ');
            registrationNumber = chunks[chunks.length - 1] || `R-${idx + 100}`;
            studentName = chunks.slice(0, -1).join(' ') || 'Unknown Student';
          }
        } else {
          // If no explicitly labeled Q-keys found, check if it is formatted as raw letters
          // E.g., "Angel Mary 99002 A B C D A A B"
          const words = cleanedLine.split(/\s+/);
          const letters: string[] = [];
          const wordsNonLetters: string[] = [];
          
          words.forEach(w => {
            const up = w.toUpperCase();
            if (up === 'A' || up === 'B' || up === 'C' || up === 'D') {
              letters.push(up);
            } else {
              wordsNonLetters.push(w);
            }
          });

          if (letters.length > 5) {
            // Construct pseudo questions
            const builtAns: string[] = [];
            letters.forEach((l, i) => {
              builtAns.push(`Q${i + 1}-${l}`);
            });
            answersText = builtAns.join(' ');

            // Rest are name and reg
            const regMatch = wordsNonLetters.join(' ').match(/\b\d{3,8}\b/);
            if (regMatch) {
              registrationNumber = regMatch[0];
              studentName = wordsNonLetters.join(' ').replace(registrationNumber, '').trim();
            } else {
              registrationNumber = wordsNonLetters[wordsNonLetters.length - 1] || `${idx + 1000}`;
              studentName = wordsNonLetters.slice(0, -1).join(' ');
            }
          }
        }
      }

      // Check if registration number was extracted
      if (!studentName) studentName = `Student Row #${idx + 1}`;
      if (!registrationNumber) registrationNumber = `REG-${idx + 3000}`;

      // Extract dictionary of question numbers to response option letters
      // E.g. "Q1-A Q2-C" -> {"1": "A", "2": "C"}
      const responseOptionMap: Record<string, string> = {};
      const optionMatches = answersText.match(/Q(\d+)-\s*([A-Da-d])/gi);
      
      if (optionMatches) {
        optionMatches.forEach(match => {
          const parts = match.split('-');
          const qNum = parts[0].replace(/Q/i, '').trim();
          const option = parts[1]?.trim().toUpperCase();
          if (qNum && option) {
            responseOptionMap[qNum] = option;
          }
        });
      }

      // Calculate initial scores based on parsed results
      const analytics = calculateFinalScore(responseOptionMap);

      if (Object.keys(responseOptionMap).length > 0) {
        resultsList.push({
          id: registrationNumber,
          registrationNumber,
          studentName,
          answers: responseOptionMap,
          score: analytics.score,
          percentage: analytics.percentage,
          correctCount: analytics.correctCount,
          incorrectCount: analytics.incorrectCount,
          unattemptedCount: analytics.unattemptedCount
        });
      }
    });

    if (resultsList.length === 0) {
      setParseError('Failed to parse any valid student entries. Please look at the examples and try again.');
    } else {
      setParsedStudents(resultsList);
    }
  };

  // Batch save parsed students
  const handleCommitBulkUpload = async () => {
    setIsSaving(true);
    let successCount = 0;
    try {
      for (const student of parsedStudents) {
        const payload: TomorrowExamResult = {
          ...student,
          createdAt: new Date().toISOString()
        };
        await saveTomorrowExamResult(payload);
        successCount++;
      }
      setUploadSuccess(`Successfully cataloged and calculated scores for ${successCount} exam scholars!`);
      setParsedStudents([]);
      setBulkInput('');
      fetchData(); // reload
    } catch (err: any) {
      setParseError('Database submission failed: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Bulk Master Key Update
  const handleSaveBulkAnswerKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setUploadSuccess('');
    setParseError('');

    const newKeyMap: Record<string, string> = {};
    const keyMatches = bulkAnswerKey.match(/Q(\d+)-\s*([A-Da-d])/gi);

    if (!keyMatches || keyMatches.length === 0) {
      setParseError('Answer key format is invalid. Make sure it follows: Q1-A Q2-B Q3-C...');
      setIsSaving(false);
      return;
    }

    keyMatches.forEach(match => {
      const parts = match.split('-');
      const qNum = parts[0].replace(/Q/i, '').trim();
      const option = parts[1]?.trim().toUpperCase();
      if (qNum && option) {
        newKeyMap[qNum] = option;
      }
    });

    // Check if we have answers for the keys
    try {
      await saveTomorrowAnswerKey(newKeyMap);
      setAnswerKey(newKeyMap);
      setUploadSuccess('Master Answer Key has been updated and securely stored in Cloud Firestore!');
      fetchData(); // reload lists to recompute marks instantly
    } catch (err: any) {
      setParseError('Failed to save answer key: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Adjust Answer Option for individual Student and recalculate
  const handleAdjustAnswerOverride = async (qNum: string, optionChar: string | null) => {
    if (!editingStudent) return;

    const currentOverrides = editingStudent.answersOverride ? { ...editingStudent.answersOverride } : {};
    if (optionChar === null) {
      delete currentOverrides[qNum];
    } else {
      currentOverrides[qNum] = optionChar;
    }

    // Recompute scores on the fly for preview
    const analytics = calculateFinalScore(editingStudent.answers, currentOverrides);
    
    const updatedRecord: TomorrowExamResult = {
      ...editingStudent,
      answersOverride: currentOverrides,
      score: analytics.score,
      percentage: analytics.percentage,
      correctCount: analytics.correctCount,
      incorrectCount: analytics.incorrectCount,
      unattemptedCount: analytics.unattemptedCount
    };

    setEditingStudent(updatedRecord);
  };

  // Save the adjusted student override to Firebase
  const handleSaveAdjustedStudent = async () => {
    if (!editingStudent) return;
    setIsSaving(true);
    try {
      await saveTomorrowExamResult({
        ...editingStudent,
        createdAt: editingStudent.createdAt || new Date().toISOString()
      });
      setUploadSuccess(`Evaluation edits saved for ${editingStudent.studentName}! Marks recalculated.`);
      setEditingStudent(null);
      fetchData(); // reload live state
    } catch (err: any) {
      alert("Error saving evaluation changes: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveStudentScore = async (regNum: string) => {
    if (!window.confirm(`Are you sure you want to permanently erase student record "${regNum}" from the ledger? This is irreversible.`)) return;
    try {
      await removeTomorrowExamResult(regNum);
      setUploadSuccess(`Erase completed for student ID "${regNum}".`);
      fetchData();
    } catch (err: any) {
      alert("Delete failed: " + err.message);
    }
  };

  // Filter roster students
  const filteredRoster = dbResults.filter(
    s => s.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
         s.registrationNumber.includes(searchQuery)
  ).sort((a, b) => b.score - a.score); // standard high score ranking

  return (
    <div className="flex flex-col space-y-8 items-center max-w-5xl mx-auto w-full pb-16">
      
      {/* Visual Title Header */}
      <div className="text-center">
        <div className="mx-auto bg-[#f5f5f0] border border-[#1a1a1a]/10 p-2.5 flex items-center justify-center text-[#b87333] w-12 h-12 mb-4">
          <ClipboardCheck className="h-6 w-6" />
        </div>
        <h1 className="font-serif italic text-3xl font-bold text-[#1a1a1a]">Classical Exam Evaluator Desk</h1>
        <p className="text-xs font-serif text-[#5a5a40] max-w-xl mx-auto mt-2 leading-relaxed">
          Dynamic Grading Slate with instant +5 for Correct, -2 for Incorrect, and 0 for Unattempted question keys. Configured for tomorrow's 500-Mark Scriptural Assessment.
        </p>
      </div>

      {/* Primary Sub-Tabs Router */}
      <div className="flex space-x-1 border-b border-[#1a1a1a]/15 w-full max-w-md mx-auto justify-center">
        <button
          onClick={() => { setActiveSubTab('student-lookup'); setSearchTriggered(false); setStudentResult(null); }}
          className={`pb-2.5 px-4 text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer ${
            activeSubTab === 'student-lookup'
              ? 'border-b-2 border-[#b87333] text-[#b87333]'
              : 'text-[#5a5a40] hover:text-[#1a1a1a]'
          }`}
        >
          Student Transcript Desk
        </button>
        {currentUser?.role === 'admin' && (
          <button
            onClick={() => { setActiveSubTab('admin-panel'); setUploadSuccess(''); setParseError(''); }}
            className={`pb-2.5 px-4 text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer ${
              activeSubTab === 'admin-panel'
                ? 'border-b-2 border-[#b87333] text-[#b87333]'
                : 'text-[#5a5a40] hover:text-[#1a1a1a]'
            }`}
          >
            Admin Controller Board
          </button>
        )}
      </div>

      {/* Visual Workspace Router */}
      <div className="w-full">
        {activeSubTab === 'student-lookup' ? (
          
          /* LOOKUP FLOW */
          <div className="space-y-8 w-full max-w-3xl mx-auto">
            {/* Lookup Card Bar */}
            <div className="bg-[#fcfaf7] border border-[#1a1a1a]/10 p-6 sm:p-8 text-center">
              <h3 className="font-serif italic text-xl font-bold text-[#1a1a1a]">Secure Transcript Desk Retrieve</h3>
              <p className="text-xs font-serif text-[#5a5a40] max-w-sm mx-auto mt-1 leading-relaxed">
                Enter your issued 5-6 digit Registration Number or Name to instantaneously retrieve the calculated marked score sheet and exegesis accuracy metric.
              </p>

              <form onSubmit={handleStudentLookup} className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mt-6 max-w-md mx-auto w-full">
                <input
                  type="text"
                  required
                  placeholder="ID / Registration No (e.g. xxxxxx)"
                  value={lookupReg}
                  onChange={(e) => { setLookupReg(e.target.value); setSearchTriggered(false); }}
                  className="flex-1 px-4 py-2.5 bg-white border border-[#1a1a1a]/10 text-sm font-mono text-[#1a1a1a] focus:outline-none focus:border-[#b87333] font-bold text-center tracking-widest"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#1a1a1a] text-[#fcfaf7] hover:bg-[#b87333] text-[10px] font-bold uppercase tracking-widest cursor-pointer transition flex items-center justify-center space-x-1.5 shrink-0"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>Retrieve Scores</span>
                </button>
              </form>
            </div>

            {/* Results Output Block */}
            {searchTriggered && (
              <div className="animate-[fadeIn_0.3s_ease_forwards] w-full">
                {!studentResult ? (
                  <div className="border border-[#1a1a1a]/10 bg-transparent p-8 text-center">
                    <AlertCircle className="h-8 w-8 text-[#b87333] mx-auto mb-2" />
                    <span className="text-[10px] font-mono font-bold text-[#b87333] tracking-widest uppercase block">Register Lookup Fault</span>
                    <p className="text-xs font-serif text-[#5a5a40] max-w-sm mx-auto mt-1 leading-relaxed">
                      We could not located an exam answer sheet evaluated under Identity ID: <strong className="font-mono text-[#1a1a1a]">"{lookupReg}"</strong>. Please confirm with the class administrator.
                    </p>
                  </div>
                ) : (() => {
                  const analytics = calculateFinalScore(studentResult.answers, studentResult.answersOverride);
                  const isPassed = analytics.score >= 200; // pass mark set to 40% of 500 (200 marks)
                  const hasOverride = studentResult.answersOverride && Object.keys(studentResult.answersOverride).length > 0;

                  return (
                    <div className="space-y-6 w-full text-left">
                      {/* Detailed Score card */}
                      <div className="bg-[#fcfbf9] border border-[#1a1a1a]/15 p-6 sm:p-8 relative overflow-hidden">
                        <div className="absolute right-[-40px] top-[-30px] opacity-[0.02] pointer-events-none text-[#1a1a1a]">
                          <Award className="w-80 h-80" />
                        </div>

                        <div className="flex justify-between items-start pb-4 border-b border-[#1a1a1a]/10 mb-6">
                          <div>
                            <span className="text-[9px] font-bold text-[#b87333] uppercase tracking-[0.2em] block">EbBS Seminary Examination Slate</span>
                            <h3 className="font-serif italic text-xl font-bold text-[#1a1a1a] mt-1.5">Tomorrow's Exam Verified Transcript</h3>
                          </div>
                          <div className="border border-[#b87333]/30 bg-[#fbf5ee] text-[#b87333] px-3 py-1 text-[9px] font-mono font-bold tracking-wider uppercase flex items-center space-x-1 shrink-0">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Grade Evaluated</span>
                          </div>
                        </div>

                        {/* Student and Serial metadata */}
                        <div className="flex justify-between items-start gap-4 mb-8">
                          <div>
                            <p className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40]">Scholar Name</p>
                            <p className="text-xl font-bold text-[#1a1a1a] mt-1 font-serif">{studentResult.studentName}</p>
                            <span className="inline-block text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 mt-2 bg-[#1a1a1a] text-white border border-stone-800">
                              +5/-2 ASSESSMENT SYSTEM
                            </span>
                            {hasOverride && (
                              <span className="inline-block text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 mt-2 ml-2 bg-[#b87333]/10 text-[#b87333] border border-[#b87333]/30">
                                ADMIN OVERRIDDEN
                              </span>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40]">Registration ID</p>
                            <p className="text-xl font-mono font-bold text-[#1a1a1a] mt-1">{studentResult.registrationNumber}</p>
                          </div>
                        </div>

                        {/* Pass/Fail certificate line */}
                        <div className={`p-4 flex items-center justify-between border mb-8 text-xs ${
                          isPassed 
                            ? 'bg-emerald-50/50 border-emerald-200/50 text-emerald-800 font-bold' 
                            : 'bg-rose-50/50 border-rose-200/50 text-rose-800 font-bold'
                        }`}>
                          <div className="flex items-center space-x-2">
                            {isPassed ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <AlertCircle className="h-5 w-5 text-rose-600" />}
                            <span className="uppercase tracking-wider">{isPassed ? 'Passed Examination (Min. 40% threshold)' : 'Below Passing Evaluation Level'}</span>
                          </div>
                          <span className="italic font-serif font-normal">
                            {isPassed 
                              ? `${analytics.score - 200} marks above passing mark` 
                              : `${200 - analytics.score} marks short of passing mark`
                            }
                          </span>
                        </div>

                        {/* Grand Display of Numerical Score / Percentage */}
                        <div className="relative overflow-hidden border border-[#1a1a1a]/10 p-8 text-center flex flex-col items-center justify-center bg-white">
                          <span className="text-[9px] uppercase font-bold tracking-widest block text-[#5a5a40] mb-2">Compounded Marks Net Tally</span>
                          
                          <div className="font-serif italic font-black flex items-baseline justify-center space-x-1 text-5xl sm:text-6xl text-[#1a1a1a]">
                            <span>{analytics.score}</span>
                            <span className="font-sans font-bold text-2xl sm:text-3xl text-stone-400">/ 500</span>
                          </div>

                          <div className="mt-2 text-stone-500 font-serif italic text-sm">
                            Computed Score Percentage: <strong className="font-sans text-[#b87333] text-lg font-bold">{analytics.percentage}%</strong>
                          </div>

                          {studentResult.previousScore !== undefined && (
                            <div className="absolute bottom-2 right-3 text-[9px] font-mono font-bold text-[#5a5a40] opacity-60">
                              PREV (100 MARK SYS): {studentResult.previousScore}/100
                            </div>
                          )}

                          {/* Stats cards Grid */}
                          <div className="grid grid-cols-3 gap-3 mt-6 w-full max-w-md mx-auto">
                            <div className="text-center bg-[#fcfaf7] border border-[#1a1a1a]/5 py-2.5">
                              <span className="text-[9px] uppercase font-bold tracking-wider block text-emerald-700">Correct (+5)</span>
                              <span className="text-lg font-serif font-bold mt-0.5 block text-emerald-800">{analytics.correctCount}</span>
                            </div>
                            <div className="text-center bg-[#fcfaf7] border border-[#1a1a1a]/5 py-2.5">
                              <span className="text-[9px] uppercase font-bold tracking-wider block text-rose-700">Incorrect (-2)</span>
                              <span className="text-lg font-serif font-bold mt-0.5 block text-rose-800">{analytics.incorrectCount}</span>
                            </div>
                            <div className="text-center bg-[#fcfaf7] border border-[#1a1a1a]/5 py-2.5">
                              <span className="text-[9px] uppercase font-bold tracking-wider block text-stone-500">Unattempted</span>
                              <span className="text-lg font-serif font-bold mt-0.5 block text-stone-700">{analytics.unattemptedCount}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Question by question Comparative Sheet */}
                      <div className="border border-[#1a1a1a]/10 bg-white">
                        <button
                          onClick={() => setQuestionsExpanded(!questionsExpanded)}
                          className="w-full py-4 px-6 bg-[#f5f5f0] hover:bg-[#fbf5ee] text-[#1a1a1a] text-xs font-bold uppercase tracking-widest flex items-center justify-between transition-colors cursor-pointer"
                        >
                          <span className="flex items-center space-x-2">
                            <FileCheck className="h-4.5 w-4.5 text-[#b87333]" />
                            <span>Detailed Quest-by-Quest Diagnostic (100 Questions)</span>
                          </span>
                          {questionsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>

                        {questionsExpanded && (
                          <div className="overflow-x-auto p-0 scrollbar-thin">
                            <table className="w-full border-collapse text-xs text-left">
                              <thead>
                                <tr className="bg-white border-b border-[#1a1a1a]/10 text-[#5a5a40] text-[9px] uppercase tracking-widest">
                                  <th className="py-3 px-5 font-bold w-16">Q No.</th>
                                  <th className="py-3 px-5 font-bold">Your Response</th>
                                  <th className="py-3 px-5 font-bold">Official Key</th>
                                  <th className="py-3 px-5 font-bold text-center">Outcome</th>
                                  <th className="py-3 px-5 font-bold text-right">Marks Added</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#1a1a1a]/5">
                                {Array.from({ length: 100 }).map((_, idx) => {
                                  const qNo = String(idx + 1);
                                  const givenAns = studentResult.answersOverride?.[qNo] !== undefined 
                                    ? studentResult.answersOverride[qNo] 
                                    : studentResult.answers[qNo];
                                  const masterChar = answerKey[qNo];
                                  
                                  const isUnattempted = !givenAns || givenAns.trim() === '';
                                  const isCorrect = !isUnattempted && givenAns.toUpperCase() === masterChar?.toUpperCase();
                                  
                                  let rowBg = '';
                                  if (isUnattempted) rowBg = 'bg-stone-50/40';
                                  else if (!isCorrect) rowBg = 'bg-rose-50/25';

                                  return (
                                    <tr key={idx} className={`hover:bg-[#fcfaf7]/70 transition-colors ${rowBg}`}>
                                      <td className="py-2.5 px-5 font-mono font-bold text-[#1a1a1a]">Q{qNo}</td>
                                      <td className="py-2.5 px-5">
                                        <span className={`font-mono font-bold text-sm ${
                                          isUnattempted 
                                            ? 'text-stone-400 italic' 
                                            : (isCorrect ? 'text-emerald-700' : 'text-rose-700')
                                        }`}>
                                          {isUnattempted ? 'Omitted' : `Option ${givenAns}`}
                                        </span>
                                      </td>
                                      <td className="py-2.5 px-5 font-mono font-bold text-[#1a1a1a]">
                                        Option {masterChar || '?'}
                                      </td>
                                      <td className="py-2.5 px-5 text-center">
                                        {isUnattempted ? (
                                          <span className="text-[9px] tracking-wider uppercase font-sans font-semibold text-stone-400 border border-stone-200 px-1.5 py-0.5 bg-stone-100">Unanswered</span>
                                        ) : isCorrect ? (
                                          <div className="flex items-center justify-center text-emerald-700 gap-1 font-bold">
                                            <Check className="h-4 w-4" />
                                            <span>Correct</span>
                                          </div>
                                        ) : (
                                          <div className="flex items-center justify-center text-rose-700 gap-1 font-bold">
                                            <X className="h-4 w-4" />
                                            <span>Incorrect</span>
                                          </div>
                                        )}
                                      </td>
                                      <td className={`py-2.5 px-5 text-right font-bold text-sm font-mono ${
                                        isUnattempted 
                                          ? 'text-stone-400' 
                                          : (isCorrect ? 'text-emerald-700' : 'text-rose-700')
                                      }`}>
                                        {isUnattempted ? '0' : (isCorrect ? '+5' : '-2')}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        ) : (
          
          /* ADMIN CONTROLLER BOARD */
          <div className="space-y-8 animate-[fadeIn_0.3s_ease_forwards]">
            
            {/* Action Alert Banner */}
            {uploadSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 font-sans text-xs flex items-start space-x-2 w-full">
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold">Database Synchronized Successfully</p>
                  <p className="mt-1 leading-relaxed text-[11.5px]">{uploadSuccess}</p>
                </div>
              </div>
            )}

            {parseError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 font-sans text-xs flex items-start space-x-2 w-full">
                <AlertCircle className="h-4.5 w-4.5 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold">Data Parsing Exception Triggered</p>
                  <p className="mt-1 leading-relaxed text-[11.5px]">{parseError}</p>
                </div>
              </div>
            )}

            {/* Editing Override modal or section */}
            {editingStudent && (() => {
              const currentScoreMeta = calculateFinalScore(editingStudent.answers, editingStudent.answersOverride);
              const studentAnswersMap = { ...editingStudent.answers, ...editingStudent.answersOverride };

              return (
                <div className="bg-[#fbf9f6] border-2 border-[#b87333]/30 p-6 relative">
                  <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#1a1a1a]/10 mb-6">
                    <div>
                      <span className="text-[9px] font-bold text-[#b87333] uppercase tracking-[0.15em] block">Administrative Score Modifier</span>
                      <h3 className="font-serif italic text-xl font-bold text-[#1a1a1a] mt-1.5">
                        Interactive Adjustments: {editingStudent.studentName}
                      </h3>
                      <p className="text-xs text-[#5a5a40] font-sans mt-0.5">
                        Reg ID: <strong className="font-mono font-bold text-[#1a1a1a]">{editingStudent.registrationNumber}</strong>
                      </p>
                    </div>

                    <div className="mt-4 md:mt-0 bg-white border border-[#1a1a1a]/10 px-6 py-2.5 text-center">
                      <span className="text-[8.5px] text-[#5a5a40] uppercase font-bold block leading-none">Recalculated Score</span>
                      <span className="text-2xl font-serif font-bold text-[#1a1a1a] block mt-1">
                        {currentScoreMeta.score} <span className="text-xs text-[#5a5a40] font-sans font-bold">/ 500 ({currentScoreMeta.percentage}%)</span>
                      </span>
                    </div>
                  </div>

                  {/* Options override selector layout */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    
                    {/* Visual 100 Grid Navigator */}
                    <div className="lg:col-span-8 space-y-3">
                      <div className="flex justify-between items-center text-[10px] uppercase font-bold text-stone-500">
                        <span>Focal Question Sheet (1 to 100)</span>
                        <span className="lowercase font-mono italic">Click block to manually override options</span>
                      </div>

                      <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 p-2 bg-[#f5f5f0]/50 border border-[#1a1a1a]/5 max-h-[300px] overflow-y-auto">
                        {Array.from({ length: 100 }).map((_, i) => {
                          const qStr = String(i + 1);
                          const isSelected = selectedQNumber === qStr;
                          const studentAnswerChar = studentAnswersMap[qStr];
                          const correctKeyChar = answerKey[qStr];
                          
                          const isEmpty = !studentAnswerChar || studentAnswerChar.trim() === '';
                          const isCorrect = !isEmpty && studentAnswerChar.toUpperCase() === correctKeyChar?.toUpperCase();
                          const isOverriddenByUser = editingStudent.answersOverride?.[qStr] !== undefined;

                          let btnBg = 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50';
                          if (isSelected) {
                            btnBg = 'ring-2 ring-[#b87333] border-[#b87333] bg-[#fbf5ee] scale-102 font-bold z-10';
                          } else if (isEmpty) {
                            btnBg = 'bg-stone-50 text-stone-400 border-dashed border-stone-200';
                          } else if (isCorrect) {
                            btnBg = 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100/50';
                          } else {
                            btnBg = 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100/50';
                          }

                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setSelectedQNumber(qStr)}
                              className={`relative py-2.5 border text-center flex flex-col justify-center items-center transition-all cursor-pointer ${btnBg}`}
                            >
                              <span className="text-[9px] font-mono leading-none">Q{qStr}</span>
                              <span className="text-xs font-bold font-sans mt-0.5 block">
                                {studentAnswerChar || '—'}
                              </span>
                              {isOverriddenByUser && (
                                <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-[#b87333] rounded-full" title="Overridden by Admin" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Legend */}
                      <div className="flex flex-wrap gap-4 text-[9px] font-bold uppercase tracking-wider text-stone-500 font-mono pt-1">
                        <div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-emerald-50 border border-emerald-200" /> Correct Key (+5)</div>
                        <div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-rose-50 border border-rose-200" /> Incorrect (-2)</div>
                        <div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 bg-stone-50 border border-dashed border-stone-200" /> Unanswered (0)</div>
                        <div className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-[#b87333] rounded-full inline-block" /> Overridden</div>
                      </div>
                    </div>

                    {/* Single block controller overrides on right */}
                    <div className="lg:col-span-4 bg-white border border-[#1a1a1a]/10 p-4 sm:p-5 flex flex-col justify-between">
                      <div className="text-left space-y-4">
                        <div>
                          <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#b87333]">Active Modifier Question</span>
                          <h4 className="font-serif italic text-lg font-bold border-b border-[#1a1a1a]/10 pb-2 mb-3">
                            Question {selectedQNumber} of 100
                          </h4>
                        </div>

                        <div className="space-y-2 text-xs">
                          <div className="flex justify-between items-center">
                            <span className="text-stone-500 font-semibold uppercase text-[9px] tracking-wider">Correct Answer Key:</span>
                            <span className="font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5">
                              Option {answerKey[selectedQNumber] || '?'}
                            </span>
                          </div>

                          <div className="flex justify-between items-center">
                            <span className="text-stone-500 font-semibold uppercase text-[9px] tracking-wider">Student's Response:</span>
                            <span className={`font-mono font-bold px-2 py-0.5 border ${
                              studentAnswersMap[selectedQNumber] === answerKey[selectedQNumber]
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : (!studentAnswersMap[selectedQNumber] ? 'bg-stone-50 text-stone-400 border-stone-200' : 'bg-rose-50 text-rose-800 border-rose-200')
                            }`}>
                              Option {studentAnswersMap[selectedQNumber] || 'Omitted'}
                            </span>
                          </div>
                        </div>

                        {/* Click overrides option chars */}
                        <div className="space-y-2 pt-2 border-t border-stone-100">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-stone-500 block">Apply New Option Value</span>
                          <div className="grid grid-cols-4 gap-1.5">
                            {['A', 'B', 'C', 'D'].map(char => {
                              const isCharSet = studentAnswersMap[selectedQNumber] === char;
                              return (
                                <button
                                  key={char}
                                  type="button"
                                  onClick={() => handleAdjustAnswerOverride(selectedQNumber, char)}
                                  className={`py-2 border font-mono font-bold text-xs transition-colors cursor-pointer ${
                                    isCharSet 
                                      ? 'bg-[#1a1a1a] border-[#1a1a1a] text-white' 
                                      : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                                  }`}
                                >
                                  {char}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Undo modifications override */}
                        {editingStudent.answersOverride?.[selectedQNumber] !== undefined && (
                          <button
                            type="button"
                            onClick={() => handleAdjustAnswerOverride(selectedQNumber, null)}
                            className="w-full py-1.5 border border-dashed border-[#b87333]/40 bg-[#fbf5ee]/30 text-[#b87333] hover:bg-[#b87333]/5 text-[9px] font-mono font-bold uppercase tracking-widest transition-colors cursor-pointer"
                          >
                            Reset to Original ({editingStudent.answers[selectedQNumber] || 'Omitted'})
                          </button>
                        )}
                      </div>

                      <div className="mt-8 pt-4 border-t border-stone-100 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingStudent(null)}
                          className="flex-1 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer"
                        >
                          Cancel Adjust
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={handleSaveAdjustedStudent}
                          className="flex-1 py-2 bg-[#1a1a1a] hover:bg-[#b87333] text-white text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer flex items-center justify-center space-x-1"
                        >
                          {isSaving ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                          <span>Save Modifications</span>
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              );
            })()}

            {/* Answer Key management and Bulk Sheet parsing tabs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Answer Key management */}
              <div className="bg-white border border-[#1a1a1a]/10 p-6 flex flex-col justify-between text-left">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Key className="h-5 w-5 text-[#b87333]" />
                    <h3 className="font-serif italic text-lg font-bold text-[#1a1a1a]">Master 100-Question Answer Key</h3>
                  </div>
                  <p className="text-xs text-[#5a5a40] font-serif leading-relaxed mb-4">
                    Modify the definitive answer choices for each question. Modifying this key immediately recalculates the scores for all registered students rostered below.
                  </p>

                  <form onSubmit={handleSaveBulkAnswerKey} className="space-y-4">
                    <div>
                      <label className="text-[9px] font-bold uppercase tracking-widest text-[#5a5a40] block mb-1">Answer string (Format: Q1-A Q2-C...)</label>
                      <textarea
                        rows={7}
                        value={bulkAnswerKey}
                        onChange={(e) => setBulkAnswerKey(e.target.value)}
                        className="w-full p-3 bg-[#fcfaf7] border border-[#1a1a1a]/15 text-xs font-mono focus:outline-none focus:border-[#b87333] leading-relaxed select-all"
                        placeholder="Paste full answer key map..."
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="w-full py-2.5 bg-[#1a1a1a] hover:bg-[#b87333] text-white text-[10px] font-bold uppercase tracking-widest cursor-pointer transition flex items-center justify-center space-x-1.5"
                    >
                      {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <FileCheck className="h-4.5 w-4.5" />}
                      <span>Save Master Answer Key</span>
                    </button>
                  </form>
                </div>
              </div>

              {/* Bulk Student Answer parsing sheets */}
              <div className="bg-white border border-[#1a1a1a]/10 p-6 flex flex-col justify-between text-left">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <UploadCloud className="h-5 w-5 text-[#b87333]" />
                    <h3 className="font-serif italic text-lg font-bold text-[#1a1a1a]">Upload Bulk Answers / Register Sheet</h3>
                  </div>
                  <p className="text-xs text-[#5a5a40] font-serif leading-relaxed mb-4">
                    Upload multiple exam submissions at once. Simply paste names, registration codes, and their answers. Our system resolves formatting instantly.
                  </p>

                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-[9px] font-bold uppercase tracking-widest text-[#5a5a40]">Paste Text Area Block</label>
                        <span className="text-[9px] font-mono text-[#b87333] lowercase select-none">Example: James Miller | 99003 | Q1-A Q2-B Q15-C</span>
                      </div>
                      <textarea
                        rows={7}
                        value={bulkInput}
                        onChange={(e) => setBulkInput(e.target.value)}
                        className="w-full p-3 bg-[#fcfaf7] border border-[#1a1a1a]/15 text-xs font-mono focus:outline-none focus:border-[#b87333] leading-relaxed"
                        placeholder="Angel Mary | 99002 | Q1-A Q2-B Q3-C Q4-D Q5-A Q6-B Q7-C Q8-D Q9-A Q10-B&#10;James Prince | 99003 | Q1-B Q2-B Q3-D Q4-D Q5-A"
                      />
                    </div>
                    
                    <button
                      type="button"
                      onClick={handleParseBulkInput}
                      className="w-full py-2.5 bg-stone-100 hover:bg-[#b87333] hover:text-white text-[#1a1a1a] text-[10px] font-bold uppercase tracking-widest cursor-pointer transition flex items-center justify-center space-x-1.5 border border-stone-200"
                    >
                      <PenTool className="h-4 w-4" />
                      <span>Parse & Preview Results</span>
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Parsing preview grid block if parsed students are loaded */}
            {parsedStudents.length > 0 && (
              <div className="border-2 border-[#b87333]/30 bg-[#fdfdfc] p-6 text-left animate-[fadeIn_0.3s_ease_forwards]">
                <h4 className="font-serif italic text-lg font-bold text-[#1a1a1a] mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-4.5 w-4.5 text-[#b87333] animate-pulse" />
                    <span>Upload Preview Leads ({parsedStudents.length} Students Parsed)</span>
                  </span>
                  <button onClick={() => setParsedStudents([])} className="text-stone-400 hover:text-stone-700 text-xs font-sans uppercase font-bold tracking-wider cursor-pointer">Discard Preview</button>
                </h4>
                <p className="text-xs text-stone-500 mb-4 font-serif">Verify that the extracted student names, registration numbers, and answers are fully correct before registering them permanently in the roster.</p>

                <div className="overflow-x-auto max-h-[300px] border border-stone-200">
                  <table className="w-full border-collapse text-xs text-left">
                    <thead>
                      <tr className="bg-stone-50 border-b border-stone-200 text-stone-500 text-[9px] uppercase tracking-widest">
                        <th className="py-2.5 px-4 font-bold">Reg No</th>
                        <th className="py-2.5 px-4 font-bold">Scholar Name</th>
                        <th className="py-2.5 px-4 font-bold text-center">Submissions Count</th>
                        <th className="py-2.5 px-4 font-bold text-right">Computed Score (+5/-2)</th>
                        <th className="py-2.5 px-4 font-bold text-right">Percentage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {parsedStudents.map((s, idx) => (
                        <tr key={idx} className="hover:bg-stone-50/50">
                          <td className="py-2 px-4 font-mono font-bold text-[#1a1a1a]">{s.registrationNumber}</td>
                          <td className="py-2 px-4 font-serif italic text-[#1a1a1a]">{s.studentName}</td>
                          <td className="py-2 px-4 text-center font-mono">{Object.keys(s.answers).length} answered</td>
                          <td className="py-2 px-4 text-right font-serif font-bold text-[#b87333] text-sm">{s.score} / 500</td>
                          <td className="py-2 px-4 text-right font-bold font-mono text-emerald-800">{s.percentage}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 flex justify-end gap-2 border-t border-stone-100 pt-4">
                  <button
                    onClick={() => setParsedStudents([])}
                    className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-bold uppercase tracking-widest cursor-pointer"
                  >
                    Discard & Retry
                  </button>
                  <button
                    onClick={handleCommitBulkUpload}
                    disabled={isSaving}
                    className="px-6 py-2 bg-[#1a1a1a] hover:bg-[#b87333] text-white text-[10px] font-bold uppercase tracking-widest cursor-pointer transition flex items-center space-x-1.5 disabled:opacity-40"
                  >
                    {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-4 w-4" />}
                    <span>Confirm & Commit to Ledger</span>
                  </button>
                </div>
              </div>
            )}

            {/* Compiled Students Roster list */}
            <div className="border border-[#1a1a1a]/10 bg-white text-left">
              <div className="p-4 bg-[#f5f5f0] border-b border-[#1a1a1a]/10 flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex items-center space-x-2">
                  <Users className="h-4.5 w-4.5 text-[#b87333]" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#1a1a1a]">Master Rankings Ledger ({filteredRoster.length} Total Evaluated)</span>
                </div>

                {/* Filter search in roster */}
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-stone-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name / Reg ID..."
                    className="w-full pl-9 pr-4 py-1.5 bg-white border border-[#1a1a1a]/10 text-xs focus:outline-none focus:border-[#b87333]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full border-collapse text-xs text-left">
                  <thead>
                    <tr className="bg-white border-b border-[#1a1a1a]/10 text-[#5a5a40] text-[9.5px] uppercase tracking-widest">
                      <th className="py-3 px-4 font-bold text-center w-12">Rank</th>
                      <th className="py-3 px-4 font-bold">IDs/Serial</th>
                      <th className="py-3 px-4 font-bold">Scholar Name</th>
                      <th className="py-3 px-4 font-bold text-center">Submissions Map</th>
                      <th className="py-3 px-4 font-bold text-right">Computed Mark</th>
                      <th className="py-3 px-4 font-bold text-right">Percentage</th>
                      <th className="py-3 px-4 font-bold text-center w-40">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1a1a1a]/5">
                    {filteredRoster.map((s, idx) => {
                      const resultsMeta = calculateFinalScore(s.answers, s.answersOverride);
                      const isHighScorer = resultsMeta.score >= 400;

                      return (
                        <tr key={s.id} className="hover:bg-[#fcfaf7]/50 transition-colors">
                          <td className="py-3 px-4 text-center font-mono font-bold text-[#5a5a40]">{idx + 1}</td>
                          <td className="py-3 px-4 font-mono font-bold text-[#1a1a1a]">{s.registrationNumber}</td>
                          <td className="py-3 px-4 font-serif italic text-[#1a1a1a] text-sm">
                            <div className="flex items-center gap-2">
                              <span>{s.studentName}</span>
                              {isHighScorer && (
                                <span className="bg-[#b87333]/15 text-[#b87333] border border-[#b87333]/30 px-1 py-0.2 text-[7.5px] uppercase font-bold tracking-widest select-none">Excellent</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center font-mono text-stone-500">
                            {Object.keys(s.answers).length} / 100 questions
                          </td>
                          <td className="py-3 px-4 text-right font-serif font-black text-sm text-[#1a1a1a]">
                            {resultsMeta.score} <span className="font-sans font-bold text-stone-400 text-[10px]">/ 500</span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-[#b87333]">
                            {resultsMeta.percentage}%
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-center space-x-3 text-[10px] font-bold uppercase tracking-wider">
                              <button
                                onClick={() => { setEditingStudent(s); setSelectedQNumber('1'); }}
                                className="text-[#b87333] hover:underline cursor-pointer"
                              >
                                Modify Answers
                              </button>
                              <span className="text-stone-300">|</span>
                              <button
                                onClick={() => handleRemoveStudentScore(s.registrationNumber)}
                                className="text-rose-600 hover:text-rose-800 hover:underline cursor-pointer flex items-center space-x-1"
                              >
                                <Trash2 className="h-3 w-3 shrink-0" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredRoster.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center font-serif italic text-stone-500">
                          Roster ledger is currently empty. Use the Upload Sheet Panel above tool to scan and populate.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}
      </div>

    </div>
  );
}
