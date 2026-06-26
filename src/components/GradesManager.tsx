import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Check, X, Search, FileSpreadsheet, Calculator } from 'lucide-react';
import { getConsolidatedGrades, saveConsolidatedGrade, removeConsolidatedGrade, getQuizDefinitions } from '../firebase';
import { ConsolidatedGrade, QuizDefinition } from '../types';

export default function GradesManager() {
  const [grades, setGrades] = useState<ConsolidatedGrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<ConsolidatedGrade>>({});
  const [search, setSearch] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [newGrade, setNewGrade] = useState<Partial<ConsolidatedGrade>>({
    name: '',
    registrationNumber: '',
    quiz1Mark: 0,
    quiz2Mark: 0,
    offlineExamMark: 0,
    group: 'A'
  });

  const [quizzes, setQuizzes] = useState<QuizDefinition[]>([]);
  const [selectedQuizId, setSelectedQuizId] = useState<string>('');
  const [evaluatorString, setEvaluatorString] = useState('');
  const [evaluatorResult, setEvaluatorResult] = useState<{score: number, max: number} | null>(null);

  useEffect(() => {
    fetchGrades();
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    const data = await getQuizDefinitions();
    setQuizzes(data);
    if (data.length > 0) {
      setSelectedQuizId(data[0].id);
    }
  };

  const calculateScore = (answerString: string) => {
    if (!selectedQuizId) return 0;
    const quiz = quizzes.find(q => q.id === selectedQuizId);
    if (!quiz) return 0;

    const cleaned = answerString.replace(/[^A-D\-]/gi, '').toUpperCase();
    let score = 0;
    const max = quiz.questions.length;

    for (let i = 0; i < Math.min(cleaned.length, max); i++) {
      if (cleaned[i] === quiz.questions[i].correctAnswer) {
        score++;
      }
    }
    
    setEvaluatorResult({ score, max });
    return score;
  };

  const handleCalculateForNew = () => {
    const score = calculateScore(evaluatorString);
    setNewGrade(prev => ({ ...prev, offlineExamMark: score }));
  };

  const handleCalculateForEdit = () => {
    const score = calculateScore(evaluatorString);
    setEditForm(prev => ({ ...prev, offlineExamMark: score }));
  };

  const fetchGrades = async () => {
    setLoading(true);
    const data = await getConsolidatedGrades();
    setGrades(data);
    setLoading(false);
  };

  const handleSaveNew = async () => {
    if (!newGrade.name || !newGrade.registrationNumber) return;
    const gradeToSave: ConsolidatedGrade = {
      id: newGrade.registrationNumber || Date.now().toString(),
      name: newGrade.name || '',
      registrationNumber: newGrade.registrationNumber || '',
      quiz1Mark: Number(newGrade.quiz1Mark) || 0,
      quiz2Mark: Number(newGrade.quiz2Mark) || 0,
      offlineExamMark: Number(newGrade.offlineExamMark) || 0,
      group: newGrade.group || 'A',
    };
    await saveConsolidatedGrade(gradeToSave);
    setShowAdd(false);
    setNewGrade({
      name: '',
      registrationNumber: '',
      quiz1Mark: 0,
      quiz2Mark: 0,
      offlineExamMark: 0,
      group: 'A'
    });
    fetchGrades();
  };

  const handleUpdate = async () => {
    if (!editingId) return;
    const existing = grades.find(g => g.id === editingId);
    if (!existing) return;

    const updated: ConsolidatedGrade = {
      ...existing,
      ...editForm,
      quiz1Mark: Number(editForm.quiz1Mark ?? existing.quiz1Mark),
      quiz2Mark: Number(editForm.quiz2Mark ?? existing.quiz2Mark),
      offlineExamMark: Number(editForm.offlineExamMark ?? existing.offlineExamMark),
    };
    await saveConsolidatedGrade(updated);
    setEditingId(null);
    setEditForm({});
    fetchGrades();
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this record?")) {
      const password = window.prompt("Security Check: Enter Password to delete record:");
      if (password !== "onemoment150905") {
        alert("Unauthorized: Incorrect password. Deletion cancelled.");
        return;
      }
      await removeConsolidatedGrade(id);
      fetchGrades();
    }
  };

  const filteredGrades = grades.filter(g => 
    (g.name || '').toLowerCase().includes(search.toLowerCase()) || 
    (g.registrationNumber || '').includes(search)
  ).sort((a, b) => {
    const totalA = (a.quiz1Mark || 0) + (a.quiz2Mark || 0) + (a.offlineExamMark || 0);
    const totalB = (b.quiz1Mark || 0) + (b.quiz2Mark || 0) + (b.offlineExamMark || 0);
    return totalB - totalA;
  });

  return (
    <div className="bg-white border border-[#1a1a1a]/10 w-full mb-8">
      <div className="bg-[#1a1a1a] p-6 text-center border-b-[4px] border-[#b87333]">
        <FileSpreadsheet className="h-8 w-8 text-[#b87333] mx-auto mb-3" />
        <h3 className="font-serif italic text-2xl font-bold text-white">Consolidated Grades Master</h3>
        <p className="text-[10px] text-[#f5f5f0]/70 uppercase tracking-widest font-mono mt-2">Quiz 1 + Quiz 2 + Offline Tally</p>
      </div>

      <div className="p-4 sm:p-6 bg-[#fcfaf7]">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#1a1a1a]/40" />
            <input 
              type="text" 
              placeholder="Search Reg No or Name..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-[#1a1a1a]/10 text-xs font-mono focus:outline-none focus:border-[#b87333]"
            />
          </div>
          <div className="flex items-center gap-2">
             <button 
               onClick={() => setShowAdd(!showAdd)}
               className="bg-[#1a1a1a] text-white hover:bg-[#b87333] text-[10px] uppercase font-bold tracking-wider px-4 py-2 transition-colors flex items-center gap-1.5 cursor-pointer"
             >
               {showAdd ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
               {showAdd ? 'Cancel' : 'Add New Record'}
             </button>
             {/* Note: Google Sheets sync will be enabled here later once format is finalized */}
             <button className="bg-emerald-600/10 text-emerald-800 border border-emerald-600/20 hover:bg-emerald-600/20 text-[10px] uppercase font-bold tracking-wider px-3 py-2 transition-colors flex items-center gap-1.5 opacity-60 cursor-not-allowed" title="Google Sheets integration placeholder">
                <Calculator className="h-3.5 w-3.5" />
                Sheet Sync (Soon)
             </button>
          </div>
        </div>

        <div className="bg-white border border-[#b87333]/30 p-4 mb-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
             <Calculator className="h-4 w-4 text-[#b87333]" />
             <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#b87333]">Offline Answers Evaluator</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
             <div className="md:col-span-4">
               <label className="text-[9px] uppercase font-bold text-stone-500 block mb-1">Answer Key Source</label>
               <select value={selectedQuizId} onChange={e => setSelectedQuizId(e.target.value)} className="w-full border border-[#1a1a1a]/20 p-2 text-xs font-mono bg-[#fcfaf7]">
                  <option value="">Select Quiz Definition...</option>
                  {quizzes.map(q => <option key={q.id} value={q.id}>{q.title}</option>)}
               </select>
             </div>
             <div className="md:col-span-5">
               <label className="text-[9px] uppercase font-bold text-stone-500 block mb-1">Student Answers (e.g. A, B, C, D...)</label>
               <input type="text" value={evaluatorString} onChange={e => setEvaluatorString(e.target.value)} placeholder="Paste answers (spaces/hyphens ignored)..." className="w-full border border-[#1a1a1a]/20 p-2 text-xs font-mono uppercase bg-[#fcfaf7]" />
             </div>
             <div className="md:col-span-3">
               <button onClick={() => {
                  if (showAdd) handleCalculateForNew();
                  else if (editingId) handleCalculateForEdit();
                  else alert('Please open "Add New Record" or edit an existing record to apply the evaluated score.');
               }} className="w-full bg-[#1a1a1a] text-white text-[10px] font-bold uppercase tracking-wider px-3 py-2 hover:bg-[#b87333] transition-colors cursor-pointer">
                 Evaluate & Apply
               </button>
             </div>
          </div>
          {evaluatorResult && (
             <div className="mt-3 p-2 bg-emerald-50 border border-emerald-200 text-xs text-stone-700 flex justify-between items-center">
               <span>Evaluated Score: <strong className="text-emerald-700 font-mono text-sm">{evaluatorResult.score}</strong> / {evaluatorResult.max}</span>
               <span className="text-[9px] uppercase tracking-wider text-stone-500 font-bold">Applied to active input</span>
             </div>
          )}
        </div>

        {showAdd && (
          <div className="bg-white border border-[#b87333]/30 p-4 mb-6 shadow-sm">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#b87333] mb-3">Add New Student Record</h4>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <input type="text" placeholder="Reg Number" value={newGrade.registrationNumber} onChange={e => setNewGrade({...newGrade, registrationNumber: e.target.value})} className="col-span-2 sm:col-span-1 border border-[#1a1a1a]/20 p-2 text-xs font-mono" />
              <input type="text" placeholder="Student Name" value={newGrade.name} onChange={e => setNewGrade({...newGrade, name: e.target.value})} className="col-span-2 border border-[#1a1a1a]/20 p-2 text-xs font-mono" />
              <select value={newGrade.group} onChange={e => setNewGrade({...newGrade, group: e.target.value})} className="col-span-2 sm:col-span-1 border border-[#1a1a1a]/20 p-2 text-xs font-mono">
                 <option value="A">Group A</option>
                 <option value="B">Group B</option>
              </select>
              <input type="number" placeholder="Quiz 1 (50)" value={newGrade.quiz1Mark || ''} onChange={e => setNewGrade({...newGrade, quiz1Mark: Number(e.target.value)})} className="col-span-1 border border-[#1a1a1a]/20 p-2 text-xs font-mono" />
              <input type="number" placeholder="Quiz 2 (50)" value={newGrade.quiz2Mark || ''} onChange={e => setNewGrade({...newGrade, quiz2Mark: Number(e.target.value)})} className="col-span-1 border border-[#1a1a1a]/20 p-2 text-xs font-mono" />
              <input type="number" placeholder="Offline (100)" value={newGrade.offlineExamMark || ''} onChange={e => setNewGrade({...newGrade, offlineExamMark: Number(e.target.value)})} className="col-span-1 border border-[#1a1a1a]/20 p-2 text-xs font-mono" />
            </div>
            <div className="mt-3 flex justify-end">
              <button onClick={handleSaveNew} className="bg-[#b87333] text-white text-[10px] font-bold uppercase tracking-wider px-4 py-2 hover:bg-stone-800 transition-colors">
                Save Record
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin h-6 w-6 border-2 border-[#b87333] border-t-transparent mx-auto"></div>
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#1a1a1a]/10 bg-white">
            <table className="w-full border-collapse text-xs text-left whitespace-nowrap">
              <thead>
                <tr className="bg-[#f5f5f0] border-b border-[#1a1a1a]/15 text-[#5a5a40] text-[9px] uppercase tracking-widest">
                  <th className="py-3 px-3 font-bold text-center">Rank</th>
                  <th className="py-3 px-3 font-bold">Group</th>
                  <th className="py-3 px-3 font-bold">Reg Number</th>
                  <th className="py-3 px-3 font-bold">Scholar Name</th>
                  <th className="py-3 px-3 font-bold text-center">Quiz 1 (50)</th>
                  <th className="py-3 px-3 font-bold text-center">Quiz 2 (50)</th>
                  <th className="py-3 px-3 font-bold text-center">Offline (100)</th>
                  <th className="py-3 px-3 font-bold text-center text-[#b87333]">Total (200)</th>
                  <th className="py-3 px-3 font-bold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1a]/5">
                {filteredGrades.map((g, i) => {
                  const isEditing = editingId === g.id;
                  const total = (g.quiz1Mark || 0) + (g.quiz2Mark || 0) + (g.offlineExamMark || 0);

                  if (isEditing) {
                    return (
                      <tr key={g.id} className="bg-[#fbf5ee]">
                        <td className="py-3 px-3 text-center text-[#1a1a1a]/30">—</td>
                        <td className="py-3 px-3">
                           <select value={editForm.group ?? g.group} onChange={e => setEditForm({...editForm, group: e.target.value})} className="border border-[#1a1a1a]/20 p-1 w-full text-xs font-mono">
                             <option value="A">Group A</option>
                             <option value="B">Group B</option>
                           </select>
                        </td>
                        <td className="py-3 px-3">
                          <input type="text" value={editForm.registrationNumber ?? g.registrationNumber} onChange={e => setEditForm({...editForm, registrationNumber: e.target.value})} className="border border-[#1a1a1a]/20 p-1 w-20 text-xs font-mono" />
                        </td>
                        <td className="py-3 px-3">
                          <input type="text" value={editForm.name ?? g.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="border border-[#1a1a1a]/20 p-1 w-full text-xs font-mono" />
                        </td>
                        <td className="py-3 px-3 text-center">
                          <input type="number" value={editForm.quiz1Mark ?? g.quiz1Mark} onChange={e => setEditForm({...editForm, quiz1Mark: Number(e.target.value)})} className="border border-[#1a1a1a]/20 p-1 w-12 text-center text-xs font-mono" />
                        </td>
                        <td className="py-3 px-3 text-center">
                          <input type="number" value={editForm.quiz2Mark ?? g.quiz2Mark} onChange={e => setEditForm({...editForm, quiz2Mark: Number(e.target.value)})} className="border border-[#1a1a1a]/20 p-1 w-12 text-center text-xs font-mono" />
                        </td>
                        <td className="py-3 px-3 text-center">
                          <input type="number" value={editForm.offlineExamMark ?? g.offlineExamMark} onChange={e => setEditForm({...editForm, offlineExamMark: Number(e.target.value)})} className="border border-[#1a1a1a]/20 p-1 w-12 text-center text-xs font-mono" />
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-[#b87333]">
                           {Number(editForm.quiz1Mark ?? g.quiz1Mark) + Number(editForm.quiz2Mark ?? g.quiz2Mark) + Number(editForm.offlineExamMark ?? g.offlineExamMark)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={handleUpdate} className="text-emerald-600 hover:text-emerald-800 p-1" title="Save">
                              <Check className="h-4 w-4" />
                            </button>
                            <button onClick={() => setEditingId(null)} className="text-rose-600 hover:text-rose-800 p-1" title="Cancel">
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={g.id} className="hover:bg-[#fcfaf7] transition-colors">
                      <td className="py-3 px-3 text-center font-mono font-bold">{i + 1}</td>
                      <td className="py-3 px-3 text-[10px] uppercase font-bold text-[#5a5a40]">Group {g.group}</td>
                      <td className="py-3 px-3 font-mono font-bold text-[#1a1a1a]">{g.registrationNumber}</td>
                      <td className="py-3 px-3 font-serif italic text-sm text-[#1a1a1a]">{g.name}</td>
                      <td className="py-3 px-3 text-center font-mono">{g.quiz1Mark}</td>
                      <td className="py-3 px-3 text-center font-mono">{g.quiz2Mark}</td>
                      <td className="py-3 px-3 text-center font-mono">{g.offlineExamMark}</td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-[#b87333] text-sm">{total}</td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <button onClick={() => {
                            setEditingId(g.id);
                            setEditForm({});
                          }} className="text-[#5a5a40] hover:text-[#b87333] transition-colors cursor-pointer" title="Edit">
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => handleDelete(g.id)} className="text-[#5a5a40] hover:text-rose-600 transition-colors cursor-pointer" title="Delete">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredGrades.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-[#5a5a40] text-xs font-serif italic">
                      No consolidated grades found. Add new records above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
