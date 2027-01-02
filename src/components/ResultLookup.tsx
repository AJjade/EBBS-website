﻿import { ConsolidatedGrade, QuizDefinition, OfflineStudentResult, OfflineTestSet, isCorrectAnswer, isCorrectWrittenAnswer, QuizAttempt } from '../types';
import { STUDENTS_A, STUDENTS_B } from '../data/quizData';
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { GraduationCap, Search, AlertCircle, ChevronDown, Check, X, Edit2, Download, FileText, ExternalLink } from 'lucide-react';
import { getQuizDefinitions, getOfflineStudentResults, getOfflineTestSets, getQuizAttemptsByStudent, getOfflineStudentResultsByStudent, deleteQuizAttempt, removeOfflineStudentResult, updateOfflineStudentResult, updateQuizAttemptRecord, saveOfflineStudentResult } from '../firebase';
import { subscribePocketBaseAdminAuth, getPocketBaseStudentExamPapers, StudentExamPaper } from '../pocketbase';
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
  
  const [historyRecords, setHistoryRecords] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [editForm, setEditForm] = useState({ title: '', score: 0, maxScore: 100, date: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  const [editingOverall, setEditingOverall] = useState(false);
  const [overallForm, setOverallForm] = useState({ score: 0, maxScore: 100 });
  const [examPapers, setExamPapers] = useState<StudentExamPaper[]>([]);
  const [viewingPaper, setViewingPaper] = useState<{ title: string; pageUrls: string[] } | null>(null);


  const [loading, setLoading] = useState(false);
  const [quizzes, setQuizzes] = useState<OfflineTestSet[]>([]);

  useEffect(() => {
    getOfflineTestSets().then(setQuizzes).catch(console.error);
    return subscribePocketBaseAdminAuth((authed) => {
      if (authed) {
        getOfflineTestSets().then(setQuizzes).catch(console.error);
      }
    });
  }, []);

  
const loadHistory = async (regNum: string) => {
    setLoadingHistory(true);
    try {
      const [offlineResults, papers] = await Promise.all([
        getOfflineStudentResultsByStudent(regNum),
        getPocketBaseStudentExamPapers(regNum).catch(() => []),
      ]);
      setExamPapers(papers);
      
      const combined: any[] = [];
      
      
      
      const fetchedTestSets = await getOfflineTestSets();
      const testSetsList = fetchedTestSets.length > 0 ? fetchedTestSets : quizzes;
      if (fetchedTestSets.length > 0) {
        setQuizzes(fetchedTestSets);
      }
      
      offlineResults.forEach(r => {
        const testSet = testSetsList.find(q => q.id === r.testSetId);
        let title = r.titleOverride || (testSet ? testSet.title : 'Offline Test');
        
        const internalsObj = r.internals || {};
        const internalsMaxObj = r.internalsMax || {};
        
        let internalsSum = 0;
        let internalsMaxSum = 0;
        
        Object.entries(internalsObj).forEach(([k, v]) => {
          internalsSum += Number(v) || 0;
          let m = internalsMaxObj[k];
          if (m === undefined) {
            const match = k.match(/[\(\/\[]\s*(\d+(?:\.\d+)?)\s*[\)\]]?$/);
            m = match ? parseFloat(match[1]) : 50;
          }
          internalsMaxSum += Number(m) || 50;
        });
        
        const hasAnswers = !!(r.answers && Object.keys(r.answers).length > 0);
        const hasQuestionsInTestSet = !!(testSet?.questions && testSet.questions.length > 0);
        const hasExplicitOfflineScore = r.offlineScore !== undefined && r.offlineScore > 0;
        const hasNoInternals = Object.keys(internalsObj).length === 0;
        
        const hasMainExam = hasAnswers || hasQuestionsInTestSet || (hasExplicitOfflineScore && hasNoInternals) || (r.maxScoreOverride !== undefined && hasNoInternals);
        
        let mainScore = 0;
        if (hasMainExam) {
          if (r.offlineScore !== undefined) mainScore = r.offlineScore;
          else if (hasNoInternals) mainScore = r.totalScore || 0;
        }
        
        let mainMaxScore = 0;
        if (hasMainExam) {
          if (r.maxScoreOverride !== undefined && r.maxScoreOverride > 0) {
            mainMaxScore = r.maxScoreOverride;
          } else if (testSet?.maxScoreOverride !== undefined && testSet.maxScoreOverride > 0) {
            mainMaxScore = testSet.maxScoreOverride;
          } else if (testSet?.questions && testSet.questions.length > 0) {
            mainMaxScore = testSet.questions.length;
          } else if (hasNoInternals) {
            mainMaxScore = 50;
          }
        }
        
        const calculatedTotalScore = r.totalScore !== undefined ? r.totalScore : (mainScore + internalsSum);
        const calculatedMaxScore = mainMaxScore + internalsMaxSum;
        
        combined.push({
          type: 'offline',
          id: r.id,
          title: title,
          date: r.createdAt,
          score: calculatedTotalScore,
          maxScore: calculatedMaxScore,
          totalScore: calculatedTotalScore,
          offlineScore: mainScore,
          offlineMaxScore: mainMaxScore,
          hasMainExam,
          internals: internalsObj,
          internalsMax: internalsMaxObj,
          studentName: r.name,
          answers: r.answers,
          correctAnswers: r.correctAnswers,
          answerStatuses: r.answerStatuses,
          testSetId: r.testSetId
        });
      });
      
      const getTime = (d: any) => {
        if (!d) return 0;
        if (d.toDate) return d.toDate().getTime();
        if (d.seconds) return d.seconds * 1000;
        return new Date(d).getTime();
      };
      combined.sort((a, b) => getTime(b.date) - getTime(a.date));
      setHistoryRecords(combined);
      setShowHistory(true);
    } catch(e) {
      console.error(e);
    }
    setLoadingHistory(false);
  };

  
  
  const handleEditClick = (rec: any) => {
    setEditingRecord(rec);
    setEditForm({
      title: rec.title || '',
      score: rec.score || 0,
      maxScore: rec.maxScore || 100,
      date: rec.date ? new Date(rec.date).toISOString().slice(0, 10) : ''
    });
  };

  const handleSaveEditHistoryRecord = async () => {
    if (!editingRecord) return;
    setSavingEdit(true);
    try {
      const dataToUpdate: any = {};
      if (editForm.title) dataToUpdate.titleOverride = editForm.title;
      if (editForm.score !== undefined) {
         if (editingRecord.type === 'offline') dataToUpdate.offlineScore = Number(editForm.score);
         else dataToUpdate.score = Number(editForm.score);
      }
      if (editForm.maxScore !== undefined) dataToUpdate.maxScoreOverride = Number(editForm.maxScore);
      if (editForm.date) {
         dataToUpdate.createdAt = new Date(editForm.date + "T00:00:00Z");
         // For online:
         if (editingRecord.type === 'online') {
            dataToUpdate.completedAt = new Date(editForm.date + "T00:00:00Z").toISOString();
         }
      }

      if (editingRecord.type === 'offline') {
        await updateOfflineStudentResult(editingRecord.id, dataToUpdate);
      } else {
        await updateQuizAttemptRecord(editingRecord.id, dataToUpdate);
      }
      
      setEditingRecord(null);
      loadHistory(lookupValue.trim());
    } catch(e) {
      console.error(e);
      alert('Failed to save record.');
    }
    setSavingEdit(false);
  };

  
  const handleEditOverallClick = () => {
    setOverallForm({
      score: student.totalScore || ((student.quiz1Mark || 0) + (student.quiz2Mark || 0) + (student.offlineExamMark || 0)),
      maxScore: student.maxScore || (selectedQuiz?.maxScoreOverride || (selectedQuiz ? selectedQuiz.questions.length : 100))
    });
    setEditingOverall(true);
  };

  const handleSaveOverall = async () => {
    setSavingEdit(true);
    try {
      if (historyRecords && historyRecords.length > 0) {
        const latestRecord = historyRecords[0];
        const dataToUpdate: any = {};
        
        // We set maxScoreOverride
        dataToUpdate.maxScoreOverride = Number(overallForm.maxScore);
        
        // For score, we want the final total score to be overallForm.score
        // So we subtract internalsSum if there are internals, or just set it directly if we assume they want to override the whole thing.
        // Wait, if they override the total score, they probably just want the final score to be what they type.
        // But getStudent adds internalsSum to it.
        const internalsSum = latestRecord.internals ? Object.values(latestRecord.internals).reduce((acc: any, v: any) => acc + (Number(v) || 0), 0) : 0;
        const newBaseScore = Number(overallForm.score) - (internalsSum as number);
        
        if (latestRecord.type === 'offline') {
           dataToUpdate.offlineScore = newBaseScore;
           await updateOfflineStudentResult(latestRecord.id, dataToUpdate);
        } else {
           dataToUpdate.score = newBaseScore;
           await updateQuizAttemptRecord(latestRecord.id, dataToUpdate);
        }
      } else {
        // No history record, create a manual override
        const overrideRecord = {
          id: 'manual_override_' + student.registrationNumber + '_' + Date.now(),
          testSetId: 'manual_override',
          registrationNumber: student.registrationNumber,
          name: student.name,
          internals: {},
          answers: {},
          offlineScore: Number(overallForm.score),
          totalScore: Number(overallForm.score),
          createdAt: new Date().toISOString(),
          titleOverride: 'Manual Override',
          maxScoreOverride: Number(overallForm.maxScore)
        };
        await saveOfflineStudentResult(overrideRecord as any);
      }
      setEditingOverall(false);
      loadHistory(lookupValue.trim());
    } catch(e) {
      console.error(e);
      alert('Failed to save overall score.');
    }
    setSavingEdit(false);
  };

  const handleDeleteHistoryRecord = async (rec: any) => {
    if (!window.confirm(`Are you sure you want to delete the record "${rec.title}"?`)) return;
    try {
      if (rec.type === 'offline') {
        await removeOfflineStudentResult(rec.id);
      } else {
        await deleteQuizAttempt(rec.id);
      }
      loadHistory(lookupValue.trim());
    } catch(e) {
      console.error('Failed to delete history record', e);
      alert('Failed to delete record');
    }
  };

    
  const handleDownloadStudentTestCSV = () => {
    if (currentUser?.role !== 'admin' || !selectedQuiz || !student) return;
    
    let header = 'No.,Your Answer,Key,Status,Question\n';
    const answersObj = student.answers || student.offlineAnswers || {};
    const correctObj = student.correctAnswers || {};
    const statusObj = student.answerStatuses || {};

    let questionItems: any[] = [];
    if (selectedQuiz.questions && selectedQuiz.questions.length > 0) {
      questionItems = selectedQuiz.questions;
    } else {
      const qNums = new Set<number>();
      Object.keys({ ...answersObj, ...correctObj, ...statusObj }).forEach(k => {
        const m = k.match(/^Q?(\d+)$/i);
        if (m) qNums.add(parseInt(m[1], 10));
      });
      const sorted = Array.from(qNums).sort((a, b) => a - b);
      questionItems = sorted.map(num => ({
        qNum: num,
        text: `Question ${num}`,
        correctAnswer: correctObj[`Q${num}`] || ''
      }));
    }

    const lines = questionItems.map((q: any, idx: number) => {
      const qNum = q.qNum || (idx + 1);
      let marked = answersObj[`Q${qNum}`] || answersObj[`${qNum}`] || '—';
      if (marked.toUpperCase() === 'N' || marked.toUpperCase() === 'BLANK') marked = '— (Unattended)';
      
      const isWritten = selectedQuiz.testType === 'written';
      const isPreGraded = selectedQuiz.testType === 'pregraded_written' || (statusObj && Object.keys(statusObj).length > 0);
      const isUnattended = marked.startsWith('—') || (isPreGraded && statusObj[`Q${qNum}`]?.toLowerCase() === 'blank');
      
      let ok = false;
      let status = '';
      let displayCorrectAnswer = '';

      if (isPreGraded) {
        status = statusObj[`Q${qNum}`] || (isUnattended ? 'Blank' : 'Incorrect');
        ok = status.toLowerCase() === 'correct';
        displayCorrectAnswer = correctObj[`Q${qNum}`] || '';
      } else {
        ok = !isUnattended && (isWritten ? isCorrectWrittenAnswer(marked, q.correctAnswer) : isCorrectAnswer(marked, q.correctAnswer));
        status = ok ? 'Correct' : (isUnattended ? 'Unattended' : 'Incorrect');
        displayCorrectAnswer = isWritten ? (q.correctAnswer || '').split('|').join(' / ') : (q.correctAnswer || '');
      }
      
      const questionText = (q.question || q.text || '').replace(/"/g, '""');
      
      return `"${qNum}","${marked.replace(/"/g, '""')}","${displayCorrectAnswer.replace(/"/g, '""')}","${status}","${questionText}"`;
    });
    
    const csvContent = header + lines.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Student_${student.registrationNumber}_${selectedQuiz.id}_Answers.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  
  const handleDownloadHistoryCSV = () => {
    if (currentUser?.role !== 'admin' || !student || historyRecords.length === 0) return;
    
    let header = 'Date,Exam Title,Internals Breakdown,Score,Max Score\n';
    
    const lines = historyRecords.map(rec => {
      const dateStr = rec.date ? new Date(rec.date).toLocaleDateString('en-GB') : 'N/A';
      
      const internalsStr = rec.internals ? Object.entries(rec.internals).map(([k, v]) => `${k}: ${v}/${rec.internalsMax?.[k] || 50}`).join('; ') : '';
      
      const scoreNum = rec.score;
      const maxScoreNum = rec.maxScore;
      
      return `"${dateStr}","${rec.title}","${internalsStr}","${scoreNum}","${maxScoreNum}"`;
    });
    
    const csvContent = header + lines.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Student_${student.registrationNumber}_Exam_History.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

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
    loadHistory(lookupValue.trim());
  };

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

  const getStudent = () => {
    const val = lookupValue.trim();
    if (!val) return null;
    
    const numVal = parseInt(val);
    let staticStudent = null;
    if (STUDENTS_A[numVal]) staticStudent = { ...STUDENTS_A[numVal], group: 'A', registrationNumber: val };
    else if (STUDENTS_B[numVal]) staticStudent = { ...STUDENTS_B[numVal], group: 'B', registrationNumber: val };
    
    if (historyRecords && historyRecords.length > 0) {
       const latestRecord = historyRecords[0];
       const recordWithName = historyRecords.find(r => r.studentName);
       const name = recordWithName ? recordWithName.studentName : (staticStudent ? staticStudent.name : 'Student ' + val);
       
       return { 
           ...staticStudent, 
           name, 
           registrationNumber: val, 
           group: staticStudent?.group || 'Unknown', 
           offlineScore: latestRecord.offlineScore !== undefined ? latestRecord.offlineScore : (latestRecord.score || 0), 
           offlineMaxScore: latestRecord.offlineMaxScore || 0,
           hasMainExam: latestRecord.hasMainExam,
           totalScore: latestRecord.totalScore !== undefined ? latestRecord.totalScore : latestRecord.score, 
           maxScore: latestRecord.maxScore,
           internals: latestRecord.internals,
           internalsMax: latestRecord.internalsMax,
           latestTitle: latestRecord.title,
           answers: latestRecord.answers,
           correctAnswers: latestRecord.correctAnswers,
           answerStatuses: latestRecord.answerStatuses,
           testSetId: latestRecord.testSetId
       };
    }
    
    if (staticStudent) return staticStudent;
    
    return null;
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
        <p className="text-xs font-serif text-[#1e4d38] max-w-xl mx-auto mt-2">
          Verify transcript and score marks
        </p>
      </div>

      <div id="transcript-search-box" className="bg-transparent border border-[#1a1a1a]/10 p-6 sm:p-8 flex flex-col justify-center text-center max-w-2xl mx-auto w-full">
        <div className="mx-auto bg-[#f5f5f0] border border-[#1a1a1a]/10 p-2.5 flex items-center justify-center text-[#059669] w-12 h-12 mb-4">
          <GraduationCap className="h-6 w-6" />
        </div>

        <h2 className="font-serif italic text-xl font-bold text-[#1a1a1a]">Secure Transcript Search Desk</h2>
        <p className="text-xs font-serif text-[#1e4d38] max-w-sm mx-auto mt-1 leading-relaxed">
          Student records are confidential. Enter your Registration Number.
        </p>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mt-6 max-w-md mx-auto w-full">
          <div className="flex-1 relative">
            <input
              type="text"
              required
              placeholder="Registration No (e.g. 691755)"
              value={lookupValue}
              onChange={(e) => { setLookupValue(e.target.value); setSearchTriggered(false); setHistoryRecords([]); }}
              className="w-full px-4 py-2.5 bg-white border border-[#1a1a1a]/10 text-sm text-[#1a1a1a] focus:outline-none focus:border-[#059669] font-mono font-bold text-center tracking-widest"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-[#1a1a1a] text-[#fcfaf7] hover:bg-[#059669] text-[10px] font-bold uppercase tracking-widest cursor-pointer transition flex items-center justify-center space-x-1.5 disabled:opacity-50"
          >
            <Search className="h-3.5 w-3.5" />
            <span>{loading ? 'Loading...' : 'Retrieve'}</span>
          </button>
        </form>
        
        {currentUser?.role === 'admin' && !viewingTeacherDashboard && (
          <button 
            onClick={() => {
              setViewingTeacherDashboard(true);
              setSearchTriggered(true);
            }}
            className="mt-4 text-xs font-bold text-[#059669] hover:text-[#1a1a1a] underline decoration-[#059669]/30 underline-offset-4 uppercase tracking-widest transition-colors"
          >
            Open Offline Tests Manager
          </button>
        )}
        {viewingTeacherDashboard && (
           <button 
             onClick={() => setViewingTeacherDashboard(false)}
             className="mt-4 text-xs font-bold text-[#1a1a1a] hover:text-[#059669] underline decoration-[#1a1a1a]/30 underline-offset-4 uppercase tracking-widest transition-colors"
           >
             Close Manager
           </button>
        )}
      </div>

      <ForgotRegistration />

      {(searchTriggered || viewingTeacherDashboard) && (
        <div id="results-area" className="w-full max-w-4xl mx-auto animate-[fadeIn_0.3s_ease_forwards]">
          {viewingTeacherDashboard ? (
             <OfflineTestManager />
          ) : loadingHistory ? (
            <div className="bg-white border border-[#1a1a1a]/10 p-8 text-center text-[#1e4d38]">
              <p className="text-xs font-mono uppercase tracking-widest font-bold">Loading student marks from registry...</p>
            </div>
          ) : (!student && historyRecords.length === 0) ? (
            <div className="bg-[#fbf0f0] border border-[#e8baba] p-6 text-center text-[#8a1f1f]">
              <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-80" />
              <h3 className="font-bold text-lg mb-1">Record Not Found</h3>
              <p className="text-xs">No matching registration found in the system for ID: <span className="font-mono font-bold">{lookupValue}</span></p>
            </div>
          ) : (
            <div className="space-y-8 animate-[fadeIn_0.5s_ease_forwards]">
              <div id="student-name-area" className="bg-gradient-to-br from-white via-[#f3faf5] to-[#e4f5ea] border border-emerald-400/40 p-4 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-5 sm:gap-6 relative overflow-hidden text-center md:text-left chamfer-card shadow-[0_18px_40px_-16px_rgba(5,150,105,0.25)]">
                <div className="flex flex-col sm:flex-row items-center gap-5 flex-1">
                  {/* Animated 3D-Styled Child Student & 7-Branched Menorah Illustration */}
                  <motion.div
                    initial={{ y: 8, opacity: 0, scale: 0.9 }}
                    animate={{ y: [0, -4, 0], opacity: 1, scale: 1 }}
                    transition={{ y: { duration: 3.5, repeat: Infinity, ease: 'easeInOut' }, opacity: { duration: 0.4 }, scale: { duration: 0.4 } }}
                    className="w-28 h-28 sm:w-24 sm:h-24 shrink-0 rounded-2xl bg-gradient-to-br from-[#071d14] to-[#11422c] border border-emerald-400/50 p-2 shadow-lg flex items-center justify-center relative"
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 96 96" className="w-full h-full">
                      <defs>
                        <linearGradient id="kidSkin" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#fde68a" />
                          <stop offset="100%" stopColor="#f59e0b" />
                        </linearGradient>
                        <linearGradient id="kidShirt" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#34d399" />
                          <stop offset="100%" stopColor="#059669" />
                        </linearGradient>
                      </defs>
                      {/* Glowing Halo Ring */}
                      <circle cx="48" cy="48" r="42" fill="none" stroke="#6ee7b7" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.55" />
                      {/* Graduation / Study Cap */}
                      <path d="M26 28 L48 18 L70 28 L48 38 Z" fill="#064e3b" stroke="#34d399" strokeWidth="1.5" />
                      <line x1="68" y1="29" x2="68" y2="41" stroke="#fbbf24" strokeWidth="2" />
                      <circle cx="68" cy="42" r="2.5" fill="#fbbf24" />
                      {/* Happy Child Face */}
                      <circle cx="48" cy="44" r="15" fill="url(#kidSkin)" />
                      <circle cx="43" cy="42" r="2" fill="#064e3b" />
                      <circle cx="53" cy="42" r="2" fill="#064e3b" />
                      <path d="M42 48 Q48 54 54 48" fill="none" stroke="#064e3b" strokeWidth="2.2" strokeLinecap="round" />
                      {/* Student Tunic & Open Bible */}
                      <path d="M28 78 C28 63 68 63 68 78 Z" fill="url(#kidShirt)" />
                      <path d="M32 66 L48 70 L64 66 L64 82 L48 86 L32 82 Z" fill="#ffffff" stroke="#059669" strokeWidth="1.5" />
                      <line x1="48" y1="70" x2="48" y2="86" stroke="#34d399" strokeWidth="1.5" />
                      {/* 7-Branched Golden Menorah */}
                      <g stroke="#fbbf24" strokeLinecap="round" fill="none">
                        <path d="M68 78 L84 78 M76 78 L76 56" strokeWidth="2" />
                        <path d="M65 56 C65 65 76 65 76 65 C76 65 87 65 87 56" strokeWidth="1.5" />
                        <path d="M69 56 C69 62 76 62 76 62 C76 62 83 62 83 56" strokeWidth="1.5" />
                        <path d="M72.5 56 C72.5 59.5 76 59.5 76 59.5 C76 59.5 79.5 59.5 79.5 56" strokeWidth="1.4" />
                        <circle cx="65" cy="53.5" r="1.1" fill="#fde047" stroke="none" />
                        <circle cx="69" cy="53.5" r="1.1" fill="#fde047" stroke="none" />
                        <circle cx="72.5" cy="53.5" r="1.1" fill="#fde047" stroke="none" />
                        <circle cx="76" cy="53" r="1.3" fill="#fef08a" stroke="none" />
                        <circle cx="79.5" cy="53.5" r="1.1" fill="#fde047" stroke="none" />
                        <circle cx="83" cy="53.5" r="1.1" fill="#fde047" stroke="none" />
                        <circle cx="87" cy="53.5" r="1.1" fill="#fde047" stroke="none" />
                      </g>
                    </svg>
                  </motion.div>

                  <div>
                    <div className="inline-block bg-gradient-to-r from-[#071d14] to-[#065f46] text-emerald-200 text-[9px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 mb-2.5 rounded-full border border-emerald-400/30">
                      Verified Candidate
                    </div>
                    <h2 className="font-serif italic text-3xl sm:text-4xl font-bold text-[#0f291e] mb-1">
                      {student.name}
                    </h2>
                    <div className="font-mono text-emerald-800/80 text-sm tracking-wider uppercase">
                      Reg. No: <span className="font-bold text-[#0f291e]">{student.registrationNumber}</span> · Group {student.group}
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-col items-center">
                  
<div className="text-[10px] font-bold tracking-[0.2em] uppercase mb-2 text-emerald-800/80 flex items-center justify-center">
  Total Cumulative Score
  {currentUser?.role === 'admin' && (
    <button onClick={handleEditOverallClick} className="ml-2 text-[#059669] hover:text-[#047857] transition-colors" title="Edit Total Score">
      <Edit2 className="h-3 w-3" />
    </button>
  )}
</div>

                  <motion.div 
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="font-serif italic font-black flex items-baseline justify-center text-[#047857]"
                  >
                    <span className="text-5xl sm:text-6xl">{student.totalScore !== undefined ? student.totalScore : ((student.quiz1Mark || 0) + (student.quiz2Mark || 0) + (student.offlineExamMark || 0))}</span>
                    <span className="text-2xl ml-2 opacity-60">/ {student.maxScore || (selectedQuiz?.maxScoreOverride || (selectedQuiz?.questions?.length ? selectedQuiz.questions.length : 50))}</span>
                  </motion.div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="bg-white border border-[#1a1a1a]/10 p-5">
                    <div className="flex justify-between items-center mb-4 border-b border-[#1a1a1a]/10 pb-2">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#1e4d38]">Internals Breakdown</h4>
                      {student.internals && Object.keys(student.internals).length > 1 && (
                        <span className="text-[10px] font-mono font-bold text-[#059669]">
                          {Object.keys(student.internals).length} Assessments
                        </span>
                      )}
                    </div>
                    <div className="space-y-2.5 font-mono text-sm">
                      {student.quiz1Mark !== undefined && (
                        <div className="flex justify-between items-center border-b border-dashed border-[#1a1a1a]/5 pb-1.5">
                          <span className="text-[#1e4d38]">Quiz 1</span>
                          <span className="font-bold text-[#1a1a1a]">{student.quiz1Mark} <span className="text-xs text-[#1e4d38] font-normal opacity-70">/ 50</span></span>
                        </div>
                      )}
                      {student.quiz2Mark !== undefined && (
                        <div className="flex justify-between items-center border-b border-dashed border-[#1a1a1a]/5 pb-1.5">
                          <span className="text-[#1e4d38]">Quiz 2</span>
                          <span className="font-bold text-[#1a1a1a]">{student.quiz2Mark} <span className="text-xs text-[#1e4d38] font-normal opacity-70">/ 50</span></span>
                        </div>
                      )}
                      {student.internals && Object.entries(student.internals).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => {
                        const maxVal = student.internalsMax?.[k] || 50;
                        return (
                          <div key={k} className="flex justify-between items-center border-b border-dashed border-[#1a1a1a]/5 pb-1.5">
                            <span className="text-[#1e4d38]">{k}</span>
                            <span className="font-bold text-[#1a1a1a]">
                              {v as number} <span className="text-xs text-[#1e4d38] font-normal opacity-70">/ {maxVal}</span>
                            </span>
                          </div>
                        );
                      })}
                      {(!student.internals || Object.keys(student.internals).length === 0) && student.quiz1Mark === undefined && student.quiz2Mark === undefined && (
                        <div className="text-xs text-[#1e4d38] italic py-2">No internal assessment marks recorded</div>
                      )}
                    </div>
                 </div>

                 <div className="bg-white border border-[#1a1a1a]/10 p-5">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#1e4d38] mb-4 border-b border-[#1a1a1a]/10 pb-2">Offline Exam Tally</h4>
                    <div className="flex items-baseline justify-center mt-6">
                      <span className="text-4xl font-serif font-bold text-[#1a1a1a]">{student.offlineScore || 0}</span>
                      {student.hasMainExam && student.offlineMaxScore > 0 && (
                        <span className="text-lg text-[#1e4d38] ml-1.5 opacity-70 font-normal">/ {student.offlineMaxScore}</span>
                      )}
                    </div>
                    <div className="text-center text-xs font-mono text-[#1e4d38] mt-2 italic">
                      {student.hasMainExam ? 'Calculated from final answers' : 'Not applicable for this test (internals only)'}
                    </div>
                 </div>
              </div>

              {student.hasMainExam && selectedQuiz && (
                <div className="w-full text-left bg-white border border-[#1a1a1a]/10 mt-6">
                  <button
                    onClick={() => setExpandedSection(!expandedSection)}
                    className="w-full py-4 px-6 bg-[#f5f5f0] hover:bg-[#fbf5ee] text-[#1a1a1a] text-xs font-bold uppercase tracking-wider flex items-center justify-between transition-colors"
                  >
                    <span>View Offline Exam Questionnaire ({student.answers ? Object.keys(student.answers).length : (student.offlineAnswers ? Object.keys(student.offlineAnswers).length : 0)} Questions Evaluated)</span>
                    <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${expandedSection ? 'rotate-180 text-[#059669]' : 'text-[#1e4d38]'}`} />
                  </button>

                {expandedSection && selectedQuiz && (() => {
                  const selectedPaper = examPapers.find(
                    (p) =>
                      p.testSetId === selectedQuiz.id ||
                      (p.examTitle && selectedQuiz.title && p.examTitle.toLowerCase() === selectedQuiz.title.toLowerCase())
                  );
                  return (
                  <div className="overflow-x-auto p-0">
                    {(currentUser?.role === 'admin' || (selectedPaper && selectedPaper.pageUrls.length > 0)) && (
                      <div className="p-3 border-b border-[#1a1a1a]/10 flex flex-wrap items-center justify-between gap-2 bg-white">
                        {selectedPaper && selectedPaper.pageUrls.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                              setViewingPaper({ title: selectedQuiz.title || 'Exam Paper', pageUrls: selectedPaper.pageUrls });
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#059669]/10 hover:bg-[#059669] text-[#059669] hover:text-white border border-[#059669]/30 text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>View My Paper</span>
                          </button>
                        ) : <span />}
                        {currentUser?.role === 'admin' && (
                          <button 
                            onClick={handleDownloadStudentTestCSV}
                            className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#059669] hover:bg-[#a6682e] text-white text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Download Answers CSV</span>
                          </button>
                        )}
                      </div>
                    )}
                    <table className="w-full border-collapse text-xs text-left">
                      <thead>
                        <tr className="bg-white border-b-2 border-[#1a1a1a]/10 text-[#1e4d38] text-[9px] uppercase tracking-widest">
                          <th className="py-3 px-4 font-bold w-12">No.</th>
                          <th className="py-3 px-4 font-bold">Your Answer</th>
                          <th className="py-3 px-4 font-bold">Key</th>
                          <th className="py-3 px-4 font-bold text-center">Status</th>
                          <th className="py-3 px-4 font-bold w-1/2">Question</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1a1a1a]/5">
                        {(() => {
                          const answersObj = student.answers || student.offlineAnswers || {};
                          const correctObj = student.correctAnswers || {};
                          const statusObj = student.answerStatuses || {};
                          let questionList = (selectedQuiz.questions && selectedQuiz.questions.length > 0) ? selectedQuiz.questions : [];
                          
                          if (questionList.length === 0) {
                            const qNums = new Set<number>();
                            Object.keys({ ...answersObj, ...correctObj, ...statusObj }).forEach(k => {
                              const m = k.match(/^Q?(\d+)$/i);
                              if (m) qNums.add(parseInt(m[1], 10));
                            });
                            const sorted = Array.from(qNums).sort((a, b) => a - b);
                            questionList = sorted.map(num => ({
                              qNum: num,
                              text: `Question ${num}`,
                              correctAnswer: correctObj[`Q${num}`] || ''
                            }));
                          }

                          return questionList.map((q, idx) => {
                            const qNum = q.qNum || (idx + 1);
                            let marked = answersObj[`Q${qNum}`] || answersObj[`${qNum}`] || '—';
                            if (marked.toUpperCase() === 'N') marked = '— (Unattended)';
                            const isWritten = selectedQuiz.testType === 'written';
                            const isPreGraded = selectedQuiz.testType === 'pregraded_written' || (statusObj && Object.keys(statusObj).length > 0);
                            
                            let ok = false;
                            let statusStr = '';
                            let displayCorrectAnswer = '';

                            if (isPreGraded) {
                              statusStr = statusObj[`Q${qNum}`] || (marked === 'BLANK' || marked.startsWith('—') ? 'Blank' : 'Incorrect');
                              ok = statusStr.toLowerCase() === 'correct';
                              displayCorrectAnswer = correctObj[`Q${qNum}`] || '';
                            } else {
                              const isUnattended = marked.startsWith('—');
                              ok = !isUnattended && (isWritten ? isCorrectWrittenAnswer(marked, q.correctAnswer) : isCorrectAnswer(marked, q.correctAnswer));
                              displayCorrectAnswer = isWritten ? (q.correctAnswer || '').split('|').join(' / ') : (q.correctAnswer || '');
                              statusStr = ok ? 'Correct' : (isUnattended ? 'Unattended' : 'Incorrect');
                            }

                            const isBlank = statusStr.toLowerCase() === 'blank' || marked.startsWith('—');
                            const isUnclear = statusStr.toLowerCase() === 'unclear';
                            const correctAnswers = q.correctAnswer ? q.correctAnswer.split(/[\s,;/|]+|or/gi).map((s: string) => s.trim().toUpperCase()).filter(Boolean) : [];
                            
                            return (
                              <tr key={idx} className={`hover:bg-[#f5f5f0]/50 transition-colors ${!ok && !isBlank ? 'bg-[#fbf0f0]/30' : ''}`}>
                                <td className="py-3 px-4 font-mono font-bold text-[#1a1a1a] align-top">Q{qNum}</td>
                                <td className={`py-3 px-4 font-medium align-top ${ok ? 'text-[#2d6b2a]' : (isBlank ? 'text-[#1e4d38]' : (isUnclear ? 'text-amber-800' : 'text-[#8a2020]'))}`}>
                                  <span className="font-bold">{marked}</span>
                                  {!(isWritten || isPreGraded) && q.options && q.options[marked as 'A'|'B'|'C'|'D'] ? <div className="text-[10px] mt-0.5 opacity-80">{q.options[marked as 'A'|'B'|'C'|'D']}</div> : null}
                                </td>
                                <td className="py-3 px-4 font-mono text-[#1e4d38] align-top">
                                  <span className="font-bold">{displayCorrectAnswer}</span>
                                  {!(isWritten || isPreGraded) && q.options && correctAnswers.length > 0 ? (
                                    <div className="text-[10px] mt-0.5 font-sans opacity-80">
                                      {correctAnswers.map((ca: string) => q.options && q.options[ca as 'A'|'B'|'C'|'D']).filter(Boolean).join(' / ')}
                                    </div>
                                  ) : null}
                                </td>
                                <td className="py-3 px-4 text-center align-top">
                                  {ok ? (
                                    <Check className="h-4 w-4 text-[#2d6b2a] mx-auto" />
                                  ) : isBlank ? (
                                    <span className="text-[#1e4d38] text-[10px] uppercase font-bold tracking-widest">—</span>
                                  ) : isUnclear ? (
                                    <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[9px] font-bold rounded">Unclear</span>
                                  ) : (
                                    <X className="h-4 w-4 text-[#8a2020] mx-auto" />
                                  )}
                                </td>
                                <td className="py-3 px-4 align-top">
                                  <div className="font-serif italic text-[#1a1a1a] font-medium mb-1">{q.text}</div>
                                  {!(isWritten || isPreGraded) && q.options && (
                                    <div className="space-y-0.5 text-[10px] text-[#1e4d38] font-sans">
                                      <div className={isCorrectAnswer('A', q.correctAnswer) ? 'font-bold text-[#2d6b2a]' : ''}>A) {q.options.A}</div>
                                      <div className={isCorrectAnswer('B', q.correctAnswer) ? 'font-bold text-[#2d6b2a]' : ''}>B) {q.options.B}</div>
                                      <div className={isCorrectAnswer('C', q.correctAnswer) ? 'font-bold text-[#2d6b2a]' : ''}>C) {q.options.C}</div>
                                      <div className={isCorrectAnswer('D', q.correctAnswer) ? 'font-bold text-[#2d6b2a]' : ''}>D) {q.options.D}</div>
                                    </div>
                                  )}
                                  {q.explanation && (
                                    <div className="mt-2 p-2 bg-[#fdfaf2] border border-[#059669]/15 rounded-xs text-[#059669] text-[11px] italic font-serif leading-relaxed">
                                      <span className="font-bold font-sans text-[9px] uppercase tracking-wider not-italic block mb-0.5 text-[#1e4d38]">Why this is the answer:</span>
                                      {q.explanation}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                  );
                })()}
                {expandedSection && !selectedQuiz && (
                   <div className="p-4 text-center text-xs text-stone-500 italic">No Answer Key Definitions Found in Database.</div>
                )}
              </div>
              )}

              <div className="w-full text-left bg-white border border-[#1a1a1a]/10 mt-6">
                <button
                  onClick={() => {
                    if (!showHistory) {
                      loadHistory(lookupValue.trim());
                    } else {
                      setShowHistory(false);
                    }
                  }}
                  className="w-full py-4 px-6 bg-[#1a1a1a] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-between transition-colors hover:bg-[#059669]"
                >
                  <span>{showHistory ? 'Hide Exam History' : 'View Full Exam History'}</span>
                  <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${showHistory ? 'rotate-180' : ''}`} />
                </button>
                {showHistory && (
                  <div className="overflow-x-auto p-4 sm:p-6 bg-white">
                    {loadingHistory ? (
                      <div className="text-center text-xs text-[#1e4d38] py-4">Loading history...</div>
                    ) : historyRecords.length === 0 ? (
                      <div className="text-center text-xs text-[#1e4d38] py-4 italic">No exam history found for this student.</div>
                    ) : (
                      <div className="space-y-4">
                        {currentUser?.role === 'admin' && (
                          <div className="flex justify-end">
                            <button 
                              onClick={handleDownloadHistoryCSV}
                              className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#1a1a1a] hover:bg-[#333] text-white text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Export Transcript</span>
                            </button>
                          </div>
                        )}
                        <table className="w-full border-collapse text-xs text-left">
                        <thead>
                          <tr className="bg-stone-50 border-b border-[#1a1a1a]/10 text-[#1e4d38] text-[9px] uppercase tracking-widest">
                            <th className="py-2 px-3 font-bold">Date</th>
                            <th className="py-2 px-3 font-bold">Exam Title</th>
                            
                            <th className="py-2 px-3 font-bold">Score</th>
                            <th className="py-2 px-3 font-bold text-right">Paper</th>
                            {currentUser?.role === 'admin' && <th className="py-2 px-3 font-bold text-right">Actions</th>}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100">
                          {historyRecords.map((rec, i) => {
                            const matchedPaper = examPapers.find(
                              (p) => p.testSetId === rec.testSetId || (p.examTitle && rec.title && p.examTitle.toLowerCase() === rec.title.toLowerCase())
                            );
                            return (
                            
<tr key={`${rec.type}-${rec.id}-${i}`} className="hover:bg-stone-50 transition-colors">
  <td className="py-3 px-3 whitespace-nowrap text-[#1e4d38]">
    {rec.date ? new Date(rec.date).toLocaleDateString('en-GB') : 'N/A'}
  </td>
  <td className="py-3 px-3 font-medium text-[#1a1a1a]">
    {rec.title}
    {rec.internals && Object.keys(rec.internals).length > 0 && (
      <div className="text-[10px] text-[#059669] mt-0.5 flex flex-col">
        <span>+ {Object.keys(rec.internals).length} internal(s)</span>
        <span className="text-[#1e4d38] opacity-80 text-[9px] mt-0.5">
          ({rec.hasMainExam ? `Main: ${rec.offlineScore || 0}/${rec.offlineMaxScore || 0}, ` : ''}{Object.entries(rec.internals).map(([k, v]) => `${k}: ${v}/${rec.internalsMax?.[k] || 50}`).join(', ')})
        </span>
      </div>
    )}
  </td>
  <td className="py-3 px-3 font-mono font-bold">
    {rec.score} <span className="text-[#1e4d38] font-normal text-[10px]">/ {rec.maxScore}</span>
  </td>
  <td className="py-3 px-3 text-right whitespace-nowrap">
    {matchedPaper && matchedPaper.pageUrls.length > 0 ? (
      <button
        type="button"
        onClick={() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setViewingPaper({ title: rec.title, pageUrls: matchedPaper.pageUrls });
        }}
        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#059669]/10 hover:bg-[#059669] text-[#059669] hover:text-white border border-[#059669]/30 text-[10px] font-bold uppercase tracking-wider rounded-sm transition-colors cursor-pointer"
      >
        <FileText className="h-3 w-3" />
        <span>View My Paper</span>
      </button>
    ) : (
      <span className="text-[10px] text-stone-400 italic">—</span>
    )}
  </td>
  {currentUser?.role === 'admin' && (
    <td className="py-3 px-3 text-right whitespace-nowrap">
      <button
        onClick={() => handleEditClick(rec)}
        className="text-[#059669] hover:bg-[#f5f5f0] p-1.5 rounded transition-colors inline-block mr-2"
        title="Edit Record"
      >
        <span className="text-xs font-bold uppercase tracking-wider">Edit</span>
      </button>
      <button
        onClick={() => handleDeleteHistoryRecord(rec)}
        className="text-[#8a2020] hover:bg-[#fbf0f0] p-1.5 rounded transition-colors inline-block"
        title="Delete Record"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </td>
  )}
</tr>

                            );
                          })}
                        </tbody>
                      </table>
                      </div>
                    )}
                  </div>
                )}
                
                
{viewingPaper && createPortal(
  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4" onClick={() => setViewingPaper(null)}>
    <div className="bg-white border border-[#1a1a1a]/20 w-full max-w-4xl max-h-[90vh] flex flex-col rounded-sm shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1a1a1a]/10 bg-[#f8fcf9]">
        <div>
          <h3 className="font-serif italic font-bold text-lg text-[#1a1a1a]">{viewingPaper.title}</h3>
          <p className="text-[10px] font-mono uppercase tracking-wider text-[#1e4d38]">
            {viewingPaper.pageUrls.length} {viewingPaper.pageUrls.length === 1 ? 'Page' : 'Pages'} · Student Answer Sheet
          </p>
        </div>
        <button
          type="button"
          onClick={() => setViewingPaper(null)}
          className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-sm cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-stone-100">
        {viewingPaper.pageUrls.map((url, idx) => {
          const isPdf = url.toLowerCase().split('?')[0].endsWith('.pdf');
          return (
            <div key={url} className="bg-white border border-stone-200 shadow-sm p-2 rounded-sm">
              <div className="flex items-center justify-between px-2 py-1.5 mb-2 border-b border-stone-100 text-[10px] font-mono uppercase tracking-wider text-stone-500">
                <span>Page {idx + 1} of {viewingPaper.pageUrls.length}</span>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#059669] hover:underline font-bold"
                >
                  <span>Open Full Size</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              {isPdf ? (
                <iframe src={url} title={`${viewingPaper.title} - Page ${idx + 1}`} className="w-full h-[70vh] border-0" />
              ) : (
                <img src={url} alt={`${viewingPaper.title} - Page ${idx + 1}`} className="w-full h-auto object-contain mx-auto" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  </div>,
  document.body
)}

{editingOverall && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div className="bg-white border border-[#1a1a1a]/10 w-full max-w-sm p-6 relative">
      <button onClick={() => setEditingOverall(false)} className="absolute top-4 right-4 text-[#1a1a1a]/40 hover:text-[#1a1a1a]">
        <X className="h-5 w-5" />
      </button>
      <h3 className="font-serif italic font-bold text-xl mb-4 text-[#1a1a1a]">Override Total Score</h3>
      <div className="space-y-4">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#1e4d38] mb-1">Total Score</label>
          <input type="number" value={overallForm.score} onChange={e => setOverallForm({...overallForm, score: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#059669] outline-none text-sm font-medium font-mono" />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#1e4d38] mb-1">Max Score</label>
          <input type="number" value={overallForm.maxScore} onChange={e => setOverallForm({...overallForm, maxScore: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#059669] outline-none text-sm font-medium font-mono" />
        </div>
        <div className="mt-6">
          <button onClick={handleSaveOverall} disabled={savingEdit} className="w-full bg-[#1a1a1a] text-white font-bold uppercase tracking-widest text-[10px] py-3 hover:bg-[#059669] transition-colors disabled:opacity-50">
            {savingEdit ? 'Saving...' : 'Save Override'}
          </button>
        </div>
      </div>
    </div>
  </div>
)}

{editingRecord && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white border border-[#1a1a1a]/10 w-full max-w-md p-6 relative">
                      <button onClick={() => setEditingRecord(null)} className="absolute top-4 right-4 text-[#1a1a1a]/40 hover:text-[#1a1a1a]">
                        <X className="h-5 w-5" />
                      </button>
                      <h3 className="font-serif italic font-bold text-xl mb-4">Edit Record</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#1e4d38] mb-1">Title</label>
                          <input type="text" value={editForm.title} onChange={e => setEditForm({...editForm, title: e.target.value})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#059669] outline-none text-sm font-medium" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#1e4d38] mb-1">Date</label>
                          <input type="date" value={editForm.date} onChange={e => setEditForm({...editForm, date: e.target.value})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#059669] outline-none text-sm font-medium" />
                        </div>
                        <div className="flex gap-4">
                          <div className="flex-1">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#1e4d38] mb-1">Score (Excl. Internals)</label>
                            <input type="number" value={editForm.score} onChange={e => setEditForm({...editForm, score: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#059669] outline-none text-sm font-medium font-mono" />
                          </div>
                          <div className="flex-1">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-[#1e4d38] mb-1">Max Score</label>
                            <input type="number" value={editForm.maxScore} onChange={e => setEditForm({...editForm, maxScore: Number(e.target.value)})} className="w-full px-3 py-2 border border-[#1a1a1a]/10 focus:border-[#059669] outline-none text-sm font-medium font-mono" />
                          </div>
                        </div>
                        <div className="mt-6">
                          <button onClick={handleSaveEditHistoryRecord} disabled={savingEdit} className="w-full bg-[#1a1a1a] text-white font-bold uppercase tracking-widest text-[10px] py-3 hover:bg-[#059669] transition-colors disabled:opacity-50">
                            {savingEdit ? 'Saving...' : 'Save Changes'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
