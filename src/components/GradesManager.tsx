import React, { useState, useEffect, useRef } from 'react';
import { Plus, Edit2, Trash2, Check, X, Search, FileSpreadsheet, Calculator, Upload } from 'lucide-react';
import { getConsolidatedGrades, saveConsolidatedGrade, removeConsolidatedGrade, getQuizDefinitions } from '../firebase';
import { ConsolidatedGrade, QuizDefinition } from '../types';
import Papa from 'papaparse';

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
    internals: {},
    offlineAnswers: {},
    offlineScore: 0,
    totalScore: 0,
    group: 'A'
  });

  const [quizzes, setQuizzes] = useState<QuizDefinition[]>([]);
  const [selectedQuizId, setSelectedQuizId] = useState<string>('');
  const [showImport, setShowImport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const fetchGrades = async () => {
    setLoading(true);
    const data = await getConsolidatedGrades();
    setGrades(data);
    setLoading(false);
  };

  // Dynamically collect all internal keys from existing grades
  const internalKeys: string[] = Array.from<string>(new Set(
    grades.flatMap(g => Object.keys(g.internals || {}).concat(
      g.quiz1Mark !== undefined ? ['Quiz 1'] : [],
      g.quiz2Mark !== undefined ? ['Quiz 2'] : []
    ))
  )).sort();

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!selectedQuizId) {
      alert("Please select an Answer Key Source (Quiz Definition) first to evaluate Q1-Q100.");
      return;
    }

    const quiz = quizzes.find(q => q.id === selectedQuizId);
    if (!quiz) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        setLoading(true);
        for (const row of results.data as any[]) {
          const regNo = row['Reg. No.'] || row['registrationNumber'] || row['Reg No'] || row['id'];
          const name = row['Name'] || row['name'] || row['Student Name'];
          if (!regNo) continue;

          let internals: Record<string, number> = {};
          let offlineAnswers: Record<string, string> = {};
          
          Object.keys(row).forEach(key => {
            const val = (row[key] || '').toString().trim();
            if (key.toLowerCase().startsWith('internal') || key.toLowerCase().startsWith('quiz')) {
              // Parse formats like "50/50" or "49"
              const parsed = parseFloat(val.split('/')[0]);
              if (!isNaN(parsed)) internals[key] = parsed;
            } else if (key.match(/^Q\d+$/i)) {
              offlineAnswers[key.toUpperCase()] = val.toUpperCase();
            }
          });

          // Evaluate offline answers
          let offlineScore = 0;
          Object.keys(offlineAnswers).forEach(qKey => {
            const qNum = parseInt(qKey.substring(1));
            const ans = offlineAnswers[qKey];
            if (!isNaN(qNum) && qNum > 0 && qNum <= quiz.questions.length) {
              if (ans === quiz.questions[qNum - 1].correctAnswer) {
                offlineScore++;
              }
            }
          });

          let totalScore = offlineScore;
          Object.values(internals).forEach(v => totalScore += v);

          const grade: ConsolidatedGrade = {
            id: regNo,
            registrationNumber: regNo,
            name: name || 'Unknown',
            internals,
            offlineAnswers,
            offlineScore,
            totalScore,
            offlineQuizId: selectedQuizId,
            group: 'A' // default
          };

          await saveConsolidatedGrade(grade);
        }
        setShowImport(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
        fetchGrades();
      }
    });
  };

  const handleUpdate = async () => {
    if (!editingId) return;
    const existing = grades.find(g => g.id === editingId);
    if (!existing) return;

    let updatedTotal = (editForm.offlineScore || 0);
    if (editForm.internals) {
      Object.values(editForm.internals).forEach(v => updatedTotal += v);
    }
    if (editForm.quiz1Mark) updatedTotal += editForm.quiz1Mark;
    if (editForm.quiz2Mark) updatedTotal += editForm.quiz2Mark;

    const updated: ConsolidatedGrade = {
      ...existing,
      ...editForm,
      totalScore: updatedTotal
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
        alert("Unauthorized: Incorrect password.");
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
    return (b.totalScore || 0) - (a.totalScore || 0);
  });

  return (
    <div className="bg-white border border-[#1a1a1a]/10 w-full mb-8">
      <div className="bg-[#1a1a1a] p-6 text-center border-b-[4px] border-[#b87333]">
        <FileSpreadsheet className="h-8 w-8 text-[#b87333] mx-auto mb-3" />
        <h3 className="font-serif italic text-2xl font-bold text-white">Dynamic Grades & Evaluation</h3>
        <p className="text-[10px] text-[#f5f5f0]/70 uppercase tracking-widest font-mono mt-2">Internals + Offline CSV Upload</p>
      </div>

      <div className="p-4 sm:p-6 bg-[#fcfaf7]">
        <div className="flex flex-col lg:flex-row justify-between items-center gap-4 mb-6">
          <div className="relative w-full lg:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#1a1a1a]/40" />
            <input 
              type="text" 
              placeholder="Search Reg No or Name..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-[#1a1a1a]/10 text-xs font-mono focus:outline-none focus:border-[#b87333]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
             <button 
               onClick={() => setShowImport(!showImport)}
               className="bg-[#b87333] text-white hover:bg-stone-800 text-[10px] uppercase font-bold tracking-wider px-4 py-2 transition-colors flex items-center gap-1.5 cursor-pointer"
             >
               <Upload className="h-3.5 w-3.5" />
               Bulk CSV Import
             </button>
             <button 
               onClick={() => setShowAdd(!showAdd)}
               className="bg-[#1a1a1a] text-white hover:bg-[#b87333] text-[10px] uppercase font-bold tracking-wider px-4 py-2 transition-colors flex items-center gap-1.5 cursor-pointer"
             >
               {showAdd ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
               {showAdd ? 'Cancel' : 'Add Manual Record'}
             </button>
          </div>
        </div>

        {showImport && (
          <div className="bg-white border border-[#b87333]/30 p-5 mb-6 shadow-sm">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#b87333] mb-3 flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4" /> Import CSV Format
            </h4>
            <p className="text-xs text-stone-500 mb-4 leading-relaxed">
              Upload a CSV file containing columns like <strong className="text-stone-800 font-mono text-[10px]">S.No., Name, Reg. No., Internal 1, Internal 2, Q1, Q2...</strong><br/>
              The system will automatically parse the answers for Q1, Q2, etc., evaluate them against the selected Answer Key, and calculate total marks.
            </p>
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1">
                <label className="text-[9px] uppercase font-bold text-stone-500 block mb-1">Answer Key Source</label>
                <select value={selectedQuizId} onChange={e => setSelectedQuizId(e.target.value)} className="w-full border border-[#1a1a1a]/20 p-2 text-xs font-mono bg-[#fcfaf7]">
                  <option value="">Select Quiz Definition...</option>
                  {quizzes.map(q => <option key={q.id} value={q.id}>{q.title}</option>)}
                </select>
              </div>
              <div className="flex-1">
                <label className="text-[9px] uppercase font-bold text-stone-500 block mb-1">Upload CSV</label>
                <input 
                  type="file" 
                  accept=".csv"
                  ref={fileInputRef}
                  onChange={handleImportCSV}
                  className="w-full border border-[#1a1a1a]/20 p-1.5 text-xs font-mono bg-white cursor-pointer file:mr-4 file:py-1 file:px-3 file:border-0 file:text-[10px] file:font-bold file:uppercase file:bg-[#1a1a1a] file:text-white hover:file:bg-[#b87333] file:transition-colors file:cursor-pointer" 
                />
              </div>
            </div>
          </div>
        )}

        {showAdd && (
          <div className="bg-white border border-[#b87333]/30 p-4 mb-6 shadow-sm">
             {/* Manual Add Placeholder - For full editing we typically rely on CSV upload in this new flow, but basic manual add is here */}
             <div className="text-xs text-stone-500 italic p-4 text-center">Manual record addition is simplified. Please use CSV Import for bulk internals and offline answers evaluation.</div>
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
                  {internalKeys.map(k => (
                    <th key={k} className="py-3 px-3 font-bold text-center">{k}</th>
                  ))}
                  <th className="py-3 px-3 font-bold text-center">Offline Score</th>
                  <th className="py-3 px-3 font-bold text-center text-[#b87333]">Total</th>
                  <th className="py-3 px-3 font-bold text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1a]/5">
                {filteredGrades.map((g, i) => {
                  const isEditing = editingId === g.id;
                  const total = g.totalScore || ((g.quiz1Mark || 0) + (g.quiz2Mark || 0) + (g.offlineExamMark || 0));
                  const offScore = g.offlineScore || g.offlineExamMark || 0;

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
                        
                        {internalKeys.map(k => {
                          let val: number | undefined;
                          if (k === 'Quiz 1') val = editForm.quiz1Mark ?? g.quiz1Mark;
                          else if (k === 'Quiz 2') val = editForm.quiz2Mark ?? g.quiz2Mark;
                          else val = (editForm.internals || g.internals || {})[k];

                          const handleInternalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
                            const num = Number(e.target.value);
                            if (k === 'Quiz 1') setEditForm({...editForm, quiz1Mark: num});
                            else if (k === 'Quiz 2') setEditForm({...editForm, quiz2Mark: num});
                            else {
                              setEditForm({
                                ...editForm, 
                                internals: { ...(editForm.internals || g.internals || {}), [k]: num }
                              });
                            }
                          };

                          return (
                             <td key={k} className="py-3 px-3 text-center font-mono">
                               <input type="number" value={val ?? ''} onChange={handleInternalChange} className="border border-[#1a1a1a]/20 p-1 w-12 text-center text-xs font-mono" />
                             </td>
                          );
                        })}

                        <td className="py-3 px-3 text-center">
                          <input type="number" value={editForm.offlineScore ?? offScore} onChange={e => setEditForm({...editForm, offlineScore: Number(e.target.value)})} className="border border-[#1a1a1a]/20 p-1 w-12 text-center text-xs font-mono" />
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-[#b87333]">
                           —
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
                      
                      {internalKeys.map(k => {
                        let val: any = '-';
                        if (k === 'Quiz 1' && g.quiz1Mark !== undefined) val = g.quiz1Mark;
                        else if (k === 'Quiz 2' && g.quiz2Mark !== undefined) val = g.quiz2Mark;
                        else if (g.internals && g.internals[k] !== undefined) val = g.internals[k];
                        return (
                           <td key={k} className="py-3 px-3 text-center font-mono">{val}</td>
                        );
                      })}

                      <td className="py-3 px-3 text-center font-mono font-semibold">{offScore}</td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-[#b87333] text-sm">{total}</td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-3">
                          <button onClick={() => {
                            setEditingId(g.id);
                            setEditForm({
                              ...g,
                              internals: { ...(g.internals || {}) } // clone to edit
                            });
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
                    <td colSpan={10} className="py-6 text-center text-[#5a5a40] text-xs font-serif italic">
                      No grades found. Import CSV above.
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
