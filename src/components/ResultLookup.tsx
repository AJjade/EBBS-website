/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Search, GraduationCap, Award, Shield, Plus, Trash2, Calendar, FileCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { QuizResult } from '../types';
import { getQuizResultByReg, getAllQuizResults, saveQuizResult, removeQuizResult, SimulatedUserState } from '../firebase';

interface ResultLookupProps {
  currentUser: SimulatedUserState | null;
}

export default function ResultLookup({ currentUser }: ResultLookupProps) {
  // Student Lookup Desk States
  const [lookupReg, setLookupReg] = useState('');
  const [lookedResult, setLookedResult] = useState<QuizResult | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);

  // Admin Ledger States
  const [allResults, setAllResults] = useState<QuizResult[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);

  // Admin Creator Panel
  const [isAdding, setIsAdding] = useState(false);
  const [newReg, setNewReg] = useState('');
  const [newName, setNewName] = useState('');
  const [newTitle, setNewTitle] = useState('Torah & Pentateuch Midterm');
  const [newScore, setNewScore] = useState(85);
  const [newTotal, setNewTotal] = useState(100);
  const [newRemarks, setNewRemarks] = useState('');

  const isAdmin = currentUser?.role === 'admin';

  const fetchAdminResultsRoster = async () => {
    if (!isAdmin) return;
    setAdminLoading(true);
    try {
      const list = await getAllQuizResults();
      setAllResults(list);
    } catch (e) {
      console.error(e);
    } finally {
      setAdminLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchAdminResultsRoster();
    }
  }, [isAdmin]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupReg.trim()) return;
    setLookupLoading(true);
    setHasSearched(false);
    setLookedResult(null);

    try {
      const match = await getQuizResultByReg(lookupReg.trim());
      if (match) {
        setLookedResult(match);
      }
      setHasSearched(true);
    } catch (err) {
      console.error(err);
      alert('Error fetching test results. Database offline or permissions locked.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCreateResult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReg.trim() || !newName.trim() || !newTitle.trim()) {
      alert('All fields are mandatory to chronicle student marks.');
      return;
    }

    const res: QuizResult = {
      id: newReg.trim().toUpperCase(),
      registrationNumber: newReg.trim().toUpperCase(),
      studentName: newName.trim(),
      quizTitle: newTitle.trim(),
      score: Number(newScore),
      totalMarks: Number(newTotal),
      remarks: newRemarks,
      createdAt: new Date().toISOString()
    };

    try {
      await saveQuizResult(res);
      setNewReg('');
      setNewName('');
      setNewRemarks('');
      setIsAdding(false);
      await fetchAdminResultsRoster();
      alert('Student score sheet committed securely to the roster!');
    } catch (err) {
      alert('Permission check failed. Ensure Admin credentials are valid.');
    }
  };

  const handleDeleteResult = async (regNum: string) => {
    if (confirm(`Expunge results registered under ${regNum} entirely? This cannot be undone.`)) {
      try {
        await removeQuizResult(regNum);
        await fetchAdminResultsRoster();
        if (lookedResult?.registrationNumber === regNum) {
          setLookedResult(null);
          setHasSearched(false);
        }
      } catch (err) {
        alert('Permission lookup failure.');
      }
    }
  };

  const calculateGrade = (score: number, total: number) => {
    const percent = (score / total) * 100;
    if (percent >= 90) return 'A (Excellent)';
    if (percent >= 80) return 'B (Very Good)';
    if (percent >= 70) return 'C (Proficient)';
    if (percent >= 60) return 'D (Passing)';
    return 'F (Unsatisfactory)';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 min-h-[calc(100vh-10rem)]" id="result-lookup-panel">
      
      {/* 1. Student Private Retrieve Desk (Left/Center area - spans 6 columns if Admin, 12 if student) */}
      <div className={`${isAdmin ? 'lg:col-span-6' : 'lg:col-span-12'} flex flex-col space-y-6`} id="lookup-panel-student">
        
        {/* Lookup Card Box */}
        <div className="bg-transparent border border-[#1a1a1a]/10 p-6 flex flex-col justify-center text-center max-w-2xl mx-auto w-full" id="lookup-selector-card">
          <div className="mx-auto bg-[#f5f5f0] border border-[#1a1a1a]/10 p-2.5 flex items-center justify-center text-[#b87333] w-12 h-12 mb-4">
            <GraduationCap className="h-6 w-6" />
          </div>

          <h2 className="font-serif italic text-xl font-bold text-[#1a1a1a]">Secure Transcript Search Desk</h2>
          <p className="text-xs font-serif text-[#5a5a40] max-w-sm mx-auto mt-1">
            Student records are highly confidential. Please enter your issued serial number to verify transcript and score marks.
          </p>

          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mt-6 max-w-md mx-auto w-full" id="lookup-form">
            <input
              type="text"
              id="student-serial-input"
              required
              placeholder="e.g. STUDENT-2026-001"
              value={lookupReg}
              onChange={(e) => setLookupReg(e.target.value)}
              className="px-4 py-2 bg-white border border-[#1a1a1a]/10 text-xs text-[#1a1a1a] focus:outline-none focus:border-[#b87333] flex-1 uppercase font-mono font-bold text-center tracking-widest"
            />
            <button
              type="submit"
              id="get-gradesheet-btn"
              disabled={lookupLoading}
              className="px-5 py-2.5 bg-[#1a1a1a] text-[#fcfaf7] hover:bg-[#b87333] text-[10px] font-bold uppercase tracking-widest cursor-pointer transition duration-150 flex items-center justify-center space-x-1.5"
            >
              {lookupLoading ? (
                <span className="font-mono text-[9px]">Verifying...</span>
              ) : (
                <>
                  <Search className="h-3.5 w-3.5" />
                  <span>Retrieve Grades</span>
                </>
              )}
            </button>
          </form>

          {/* Quick Helper code in simulation node */}
          <div className="mt-5 pt-3 border-t border-[#1a1a1a]/10 text-[9px] text-[#5a5a40] font-mono" id="simulated-cheat-codes">
            <span className="font-bold uppercase tracking-wider">Simulation Registry: </span>
            <span className="cursor-pointer underline text-[#b87333] font-bold ml-1 hover:opacity-75" onClick={() => setLookupReg('STUDENT-2026-001')}>STUDENT-2026-001</span>
            <span className="cursor-pointer underline text-[#b87333] font-bold ml-2 hover:opacity-75" onClick={() => setLookupReg('STUDENT-2026-002')}>STUDENT-2026-002</span>
          </div>
        </div>

        {/* Lookup Output Sheet */}
        {lookupLoading ? null : lookedResult ? (
          /* DIGITAL DIPLOMA GRADINGSHEET */
          <div className="bg-[#fcfbf9] border border-[#1a1a1a]/15 p-8 max-w-2xl mx-auto w-full relative overflow-hidden" id="certificate-look-out">
            {/* Watermark design background */}
            <div className="absolute right-[-40px] top-[-30px] opacity-[0.02] select-none pointer-events-none text-[#1a1a1a]">
              <GraduationCap className="w-80 h-80" />
            </div>

            <div className="flex justify-between items-start pb-4 border-b border-[#1a1a1a]/10 mb-6" id="cert-header">
              <div>
                <span className="text-[9px] font-bold text-[#b87333] uppercase tracking-[0.2em] block">Veritas Seminary Examination Board</span>
                <h3 className="font-serif italic text-lg font-bold text-[#1a1a1a] mt-1">Official Student Score Report</h3>
              </div>
              <div className="border border-[#b87333]/30 bg-[#fbf5ee] text-[#b87333] px-3 py-1 text-[9px] font-mono font-bold tracking-wider uppercase flex items-center space-x-1">
                <CheckCircle2 className="h-3 w-3 text-[#b87333]" />
                <span>Score Verified</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 text-left" id="cert-details">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40]">Student Scholar</p>
                <p className="text-sm font-bold text-[#1a1a1a] mt-0.5 font-serif">{lookedResult.studentName}</p>
              </div>
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40]">Registration Code</p>
                <p className="text-xs font-mono font-bold text-[#1a1a1a] mt-0.5 uppercase tracking-widest">{lookedResult.registrationNumber}</p>
              </div>
              <div className="md:col-span-2">
                <p className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40]">Course / Exam Context</p>
                <p className="text-xs text-[#1a1a1a] mt-0.5 font-serif font-bold italic">{lookedResult.quizTitle}</p>
              </div>
            </div>

            {/* Assessment Score Grid */}
            <div className="bg-[#f5f5f0] border border-[#1a1a1a]/10 p-5 grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 text-center" id="scorecard-evaluation">
              <div className="border-b md:border-b-0 md:border-r border-[#1a1a1a]/10 pb-3 md:pb-0">
                <span className="text-[9px] text-[#5a5a40] uppercase font-bold tracking-wider block">Marks Earned</span>
                <span className="text-2xl font-serif font-bold text-[#1a1a1a] mt-1 block">
                  {lookedResult.score} <span className="text-xs text-[#5a5a40]/60">/ {lookedResult.totalMarks}</span>
                </span>
              </div>
              <div className="border-b md:border-b-0 md:border-r border-[#1a1a1a]/10 pb-3 md:pb-0">
                <span className="text-[9px] text-[#5a5a40] uppercase font-bold tracking-wider block">Percentage</span>
                <span className="text-2xl font-serif font-bold text-[#1a1a1a] mt-1 block">
                  {Math.round((lookedResult.score / lookedResult.totalMarks) * 100)}%
                </span>
              </div>
              <div>
                <span className="text-[9px] text-[#5a5a40] uppercase font-bold tracking-wider block">Assigned Grade</span>
                <span className="text-2xl font-serif font-bold text-[#b87333] mt-1 block uppercase italic">
                  {calculateGrade(lookedResult.score, lookedResult.totalMarks).split(' ')[0]}
                </span>
              </div>
            </div>

            {/* Instructor Notes */}
            <div className="text-left bg-white p-4 border border-[#1a1a1a]/10" id="instructor-remarks-panel">
              <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-[#b87333] mb-2 flex items-center space-x-1.5 border-b border-[#1a1a1a]/10 pb-1">
                <Award className="h-3.5 w-3.5 text-[#b87333]" />
                <span>Theological Evaluation Remarks</span>
              </span>
              <p className="text-xs text-[#1a1a1a] leading-relaxed font-serif italic pr-1">
                "{lookedResult.remarks || "No supplementary remarks filed by the grader panel for this assessment sequence."}"
              </p>
            </div>

            {/* Footing */}
            <div className="mt-6 pt-4 border-t border-[#1a1a1a]/10 flex justify-between items-center text-[9px] text-[#5a5a40] font-mono" id="cert-footing">
              <span>Date Processed: {new Date(lookedResult.createdAt).toLocaleDateString()}</span>
              <span>Record Reference: {lookedResult.id}</span>
            </div>

          </div>
        ) : hasSearched ? (
          <div className="bg-transparent border border-[#1a1a1a]/10 p-8 text-center max-w-2xl mx-auto w-full" id="no-result-found">
            <AlertCircle className="h-8 w-8 text-[#b87333] mx-auto mb-2" />
            <span className="text-[10px] font-mono font-bold text-[#b87333] tracking-widest uppercase block">Registry Exception</span>
            <p className="text-xs font-serif text-[#5a5a40] max-w-sm mx-auto mt-1">
              Could not locate marks cataloged under <strong className="font-mono text-[#1a1a1a]">"{lookupReg}"</strong>. Ensure correct capitalization and spelling or contact administration.
            </p>
          </div>
        ) : null}

      </div>

      {/* 2. Admin Class Ledger Tab (Right area - spans 6 columns, only shown if is Admin) */}
      {isAdmin && (
        <div className="lg:col-span-6 bg-[#fcfaf7] border border-[#1a1a1a]/10 p-6 flex flex-col h-full" id="lookup-panel-admin">
          
          <div className="flex justify-between items-center border-b border-[#1a1a1a]/10 pb-3 mb-6">
            <h3 className="font-serif italic text-md font-bold text-[#1a1a1a]">
              <span>Grades Ledger</span>
            </h3>

            <button
              onClick={() => setIsAdding(!isAdding)}
              id="admin-results-creator-trigger"
              className="px-3 py-1.5 border border-[#1a1a1a] text-[#1a1a1a] text-[10px] font-bold uppercase tracking-widest hover:bg-[#1a1a1a] hover:text-white transition duration-150 cursor-pointer"
            >
              <Plus className="h-3 w-3 mr-1" />
              <span>Record Grade</span>
            </button>
          </div>

          {isAdding && (
            /* ADMIN RECORD SCORE WORKSPACE */
            <form onSubmit={handleCreateResult} className="bg-[#f5f5f0] border border-[#1a1a1a]/15 p-4 space-y-4 mb-6 text-left" id="grades-recorder-form">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#1a1a1a] border-b border-[#1a1a1a]/10 pb-1 flex items-center space-x-1.5">
                <FileCheck className="h-3.5 w-3.5 text-[#b87333]" />
                <span>Submit Student Grade Record</span>
              </h4>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Serial ID</label>
                  <input
                    type="text"
                    required
                    placeholder="STUDENT-2026-004"
                    value={newReg}
                    onChange={(e) => setNewReg(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-[#1a1a1a]/10 text-xs text-[#1a1a1a] uppercase font-mono font-bold tracking-wider focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Scholar Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Barnabas Cole"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-[#1a1a1a]/10 text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Exam / Study Context</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Torah & Pentateuch Midterm"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-[#1a1a1a]/10 text-xs focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Marks Obtained</label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    required
                    value={newScore}
                    onChange={(e) => setNewScore(Number(e.target.value))}
                    className="w-full px-3 py-1.5 bg-white border border-[#1a1a1a]/10 text-xs text-[#1a1a1a]"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Total Marks</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={newTotal}
                    onChange={(e) => setNewTotal(Number(e.target.value))}
                    className="w-full px-3 py-1.5 bg-white border border-[#1a1a1a]/10 text-xs text-[#1a1a1a]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[9px] font-bold uppercase tracking-wider text-[#5a5a40] block mb-1">Scholastic Evaluation Remarks</label>
                <textarea
                  placeholder="Provide scholastic praise or advisory pointers for reference..."
                  value={newRemarks}
                  onChange={(e) => setNewRemarks(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#1a1a1a]/10 text-xs focus:outline-none h-14"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-1 border-t border-[#1a1a1a]/10">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-3 py-1.5 border border-[#1a1a1a]/20 text-[#1a1a1a]/70 text-[9px] font-bold uppercase tracking-wider hover:bg-[#fcfaf7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="submit-record-btn"
                  className="px-3.5 py-1.5 bg-[#1a1a1a] text-white hover:bg-[#b87333] text-[9px] font-bold uppercase tracking-wider cursor-pointer"
                >
                  Post Grade
                </button>
              </div>
            </form>
          )}

          {/* TABLE OF CLASS MARKS */}
          <div className="overflow-x-auto flex-1 min-h-[300px]" id="class-roster-table-container">
            {adminLoading ? (
              <div className="text-center py-12 text-xs text-[#1a1a1a]/50 font-mono">Opening ledger files...</div>
            ) : allResults.length === 0 ? (
              <div className="text-center py-20 text-xs text-[#1a1a1a]/50 italic font-serif">Ledger database does not contain student profiles yet.</div>
            ) : (
              <table className="w-full text-xs text-left" id="ledger-data-table">
                <thead>
                  <tr className="border-b border-[#1a1a1a]/15 text-[#5a5a40] font-bold text-[9px] uppercase tracking-wider bg-[#f5f5f0]/80">
                    <th className="p-3">Serial ID</th>
                    <th className="p-3">Scholar</th>
                    <th className="p-3">Marks</th>
                    <th className="p-3">Exam Date</th>
                    <th className="p-3 text-center">Expunge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a1a1a]/5">
                  {allResults.map(res => (
                    <tr key={res.id} id={`ledger-row-${res.id}`} className="hover:bg-[#f5f5f0]/30 transition">
                      <td className="p-3 font-mono font-bold text-[#1a1a1a] uppercase tracking-wider">{res.registrationNumber}</td>
                      <td className="p-3 font-serif italic text-[#1a1a1a]/85 font-medium">{res.studentName}</td>
                      <td className="p-3 font-bold text-[#1a1a1a]/95">{res.score} / {res.totalMarks}</td>
                      <td className="p-3 text-[#5a5a40]/80 font-mono text-[10px]">{new Date(res.createdAt).toLocaleDateString()}</td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => handleDeleteResult(res.registrationNumber)}
                          id={`btn-delete-record-${res.registrationNumber}`}
                          className="p-1 hover:text-red-700 text-stone-400 transition cursor-pointer"
                          title="Purge student score sheet"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
