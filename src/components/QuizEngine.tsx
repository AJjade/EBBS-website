import React, { useState, useEffect, useRef } from 'react';
import { 
  getQuizDefinitions, saveQuizDefinition, getQuizAttempt, saveQuizAttempt, 
  SimulatedUserState,
  getAllQuizAttempts
} from '../firebase';
import { QuizDefinition, QuizAttempt } from '../types';
import { 
  Play, StopCircle, Clock, CheckCircle, ChevronLeft, ChevronRight, Save, Key, AlertTriangle, User, Database, BookOpen
} from 'lucide-react';
import { STUDENTS_A, STUDENTS_B } from '../data/quizData';

export default function QuizEngine({ currentUser }: { currentUser: SimulatedUserState | null }) {
  const [quizzes, setQuizzes] = useState<QuizDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState<QuizDefinition | null>(null);
  
  // Registration
  const [quizRegNums, setQuizRegNums] = useState<Record<string, string>>({});
  const [quizStudentNames, setQuizStudentNames] = useState<Record<string, string>>({});
  
  // Attempt handling
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);

  // Admin New Quiz
  const [isAddingQuiz, setIsAddingQuiz] = useState(false);
  const [newQuizRawText, setNewQuizRawText] = useState('');
  const [newQuizRawKeys, setNewQuizRawKeys] = useState('');
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizDuration, setNewQuizDuration] = useState('120');

  useEffect(() => {
    loadQuizzes();
  }, []);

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

    const questions: any[] = [];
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

    const newQuiz: QuizDefinition = {
      id: `quiz-${Date.now()}`,
      title: newQuizTitle || 'Untitled Quiz',
      durationMinutes: parseInt(newQuizDuration) || 120,
      createdAt: new Date().toISOString(),
      questions
    };

    await saveQuizDefinition(newQuiz);
    setIsAddingQuiz(false);
    setNewQuizRawText('');
    setNewQuizRawKeys('');
    setNewQuizTitle('');
    loadQuizzes();
  };

  const handleStartQuiz = async (q: QuizDefinition) => {
    const quizReg = (quizRegNums[q.id] || '').trim();
    if (!quizReg) {
      alert("Please enter your Registration Number.");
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

    const attemptId = `${q.id}_${quizReg.toUpperCase()}`;
    let existing = await getQuizAttempt(attemptId);
    
    if (!existing) {
      existing = {
        id: attemptId,
        quizId: q.id,
        registrationNumber: quizReg.toUpperCase(),
        studentName: student.name,
        startTime: Date.now(),
        remainingSeconds: q.durationMinutes * 60,
        answers: {},
        isCompleted: false,
        lastUpdatedAt: new Date().toISOString()
      };
      await saveQuizAttempt(existing);
    }
    
    setAttempt(existing);
    setQuizStudentNames(prev => ({ ...prev, [q.id]: student.name }));
    setActiveQuiz(q);
    setCurrentQuestionIdx(0);
  };

  // Timer effect
  useEffect(() => {
    if (attempt && !attempt.isCompleted && activeQuiz) {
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
      answers: { ...attempt.answers, [currentQuestionIdx]: optKey },
      lastUpdatedAt: new Date().toISOString()
    };
    setAttempt(updated);
    await saveQuizAttempt(updated);
  };

  const handleCompleteQuiz = async (currentAtt?: QuizAttempt) => {
    const attToComplete = currentAtt || attempt;
    if (!attToComplete || !activeQuiz) return;
    
    // Calculate score. Note: +5/-2 logic.
    let score = 0;
    Object.keys(attToComplete.answers).forEach(qIdxStr => {
      const idx = parseInt(qIdxStr);
      const q = activeQuiz.questions[idx];
      const ans = attToComplete.answers[idx];
      if (ans === q.correctAnswer) {
        score += 5;
      } else if (ans !== 'Blank' && ans) {
        score -= 2;
      }
    });

    const completionMarks = activeQuiz.questions.length * 5;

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
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    return `${m}m ${s}s`;
  };

  if (loading) return <div className="p-8 text-center text-stone-500">Loading modules...</div>;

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
          <input 
            type="number" 
            placeholder="Duration in Minutes (e.g. 120)" 
            value={newQuizDuration} 
            onChange={(e) => setNewQuizDuration(e.target.value)}
            className="w-full border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none"
          />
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
          <button onClick={parseQuizAdmin} className="bg-[#b87333] text-white px-4 py-2 font-bold uppercase tracking-wider text-sm hover:bg-[#a6682e] transition-colors rounded-sm">
            Parse & Save Quiz
          </button>
        </div>
      </div>
    );
  }

  // View: In-Progress Quiz Attempt
  if (attempt && activeQuiz && !attempt.isCompleted) {
    const q = activeQuiz.questions[currentQuestionIdx];
    return (
      <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 font-sans">
        <div className="bg-white border-t border-[#b87333]/20 shadow-sm p-4 sm:p-6 mb-4 flex flex-col sm:flex-row justify-between items-center bg-[#fcfaf7]">
          <div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-800">{activeQuiz.title}</h2>
            <p className="text-xs text-stone-500 mt-1 uppercase tracking-widest">{attempt.registrationNumber} • {attempt.studentName}</p>
          </div>
          <div className="mt-4 sm:mt-0 flex items-center space-x-2 text-[#b87333]">
            <Clock className="w-5 h-5" />
            <span className="font-mono text-lg font-bold">{formatTime(attempt.remainingSeconds)}</span>
          </div>
        </div>

        <div className="bg-white shadow-sm border border-stone-200">
          <div className="p-4 sm:p-6 lg:p-8">
            <h3 className="font-bold text-lg text-stone-800 mb-6 leading-relaxed">
              <span className="text-[#b87333] mr-2">Q{currentQuestionIdx + 1}.</span> 
              {q.questionText}
            </h3>
            
            <div className="space-y-3">
              {['A', 'B', 'C', 'D'].map(optKey => {
                const optVal = q.options[optKey];
                if (!optVal) return null;
                const isSelected = attempt.answers[currentQuestionIdx] === optKey;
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
            
            <div className="mt-4 flex justify-end">
              {attempt.answers[currentQuestionIdx] && attempt.answers[currentQuestionIdx] !== 'Blank' && (
                <button 
                  onClick={() => handleSelectAnswer('Blank')}
                  className="text-[10px] uppercase font-bold tracking-widest text-[#b87333] border border-[#b87333]/30 px-3 py-1.5 hover:bg-[#b87333] hover:text-white rounded-sm transition-all shadow-sm"
                >
                  Clear selection
                </button>
              )}
            </div>
            
            <div className="mt-6 pt-6 border-t border-stone-100 flex justify-between items-center">
              <button 
                onClick={() => setCurrentQuestionIdx(Math.max(0, currentQuestionIdx - 1))}
                disabled={currentQuestionIdx === 0}
                className="px-4 py-2 text-stone-500 hover:text-[#b87333] disabled:opacity-30 disabled:hover:text-stone-500 flex items-center text-sm font-bold uppercase tracking-wider transition-colors"
              >
                <ChevronLeft className="w-4 h-4 mr-1" /> Previous
              </button>
              
              <div className="text-xs font-mono text-stone-400">
                {currentQuestionIdx + 1} / {activeQuiz.questions.length}
              </div>

              {currentQuestionIdx < activeQuiz.questions.length - 1 ? (
                <button 
                  onClick={() => setCurrentQuestionIdx(currentQuestionIdx + 1)}
                  className="px-4 py-2 bg-[#1a1a1a] text-white hover:bg-[#b87333] flex items-center text-sm font-bold uppercase tracking-wider rounded-sm transition-colors"
                >
                  Next <ChevronRight className="w-4 h-4 ml-1" />
                </button>
              ) : (
                <button 
                  onClick={() => handleCompleteQuiz()}
                  className="px-6 py-2 bg-emerald-600 text-white hover:bg-emerald-700 flex items-center text-sm font-bold uppercase tracking-wider rounded-sm shadow-sm transition-colors"
                >
                  <CheckCircle className="w-4 h-4 mr-2" /> Finish Exam
                </button>
              )}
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
    activeQuiz.questions.forEach((q, idx) => {
      const ans = attempt.answers[idx];
      if (ans === q.correctAnswer) corr++;
      else if (ans && ans !== 'Blank') wrg++;
      else blnk++;
    });

    return (
      <div className="max-w-3xl mx-auto p-4 sm:p-6 lg:p-8 font-sans mt-4">
        <div className="bg-white border-t-2 border-emerald-600 shadow-md p-8 text-center">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-serif italic text-stone-800 mb-2">Examination Completed</h2>
          <p className="text-sm text-stone-500 mb-8 uppercase tracking-widest">{attempt.registrationNumber} • {activeQuiz.title}</p>
          
          <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto mb-6">
            <div className="bg-[#fcfaf7] p-6 border border-[#b87333]/30 rounded-sm relative overflow-hidden flex flex-col justify-center items-center">
              <div className="text-5xl font-mono text-[#1a1a1a] font-black flex items-baseline">
                {attempt.score}
                <span className="text-2xl text-stone-400 font-semibold ml-1">/ {attempt.totalMarks}</span>
              </div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#b87333] mt-2">Overall Score (+5/-2)</div>
            </div>
            
            <div className="bg-stone-50 p-6 border border-stone-200 rounded-sm flex flex-col justify-center text-left space-y-2">
               <div className="flex justify-between items-center text-sm">
                  <span className="font-bold text-emerald-700">Correct (+5)</span>
                  <span className="font-mono text-stone-600">{corr}</span>
               </div>
               <div className="flex justify-between items-center text-sm">
                  <span className="font-bold text-rose-700">Incorrect (-2)</span>
                  <span className="font-mono text-stone-600">{wrg}</span>
               </div>
               <div className="flex justify-between items-center text-sm">
                  <span className="font-bold text-stone-500">Blank (0)</span>
                  <span className="font-mono text-stone-600">{blnk}</span>
               </div>
            </div>
          </div>

          <button onClick={() => { setAttempt(null); setActiveQuiz(null); setQuizRegNums({}); setQuizStudentNames({}); }} className="inline-block mt-4 bg-[#1a1a1a] text-white px-6 py-2 uppercase text-xs font-bold tracking-widest hover:bg-[#b87333] transition-colors rounded-sm">
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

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
          <button 
            onClick={() => setIsAddingQuiz(true)}
            className="mt-4 sm:mt-0 flex items-center bg-[#1a1a1a] text-white px-4 py-2 text-[10.5px] font-bold uppercase tracking-widest hover:bg-[#b87333] transition-colors rounded-xs shadow-sm"
          >
            + Create New Quiz
          </button>
        )}
      </div>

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
              <div className="flex items-center text-xs text-stone-500 font-mono mb-6 space-x-4">
                <span className="flex items-center"><Clock className="w-3.5 h-3.5 mr-1" /> {quiz.durationMinutes} min</span>
                <span className="flex items-center"><Database className="w-3.5 h-3.5 mr-1" /> {quiz.questions.length} questions</span>
              </div>
              
              <div className="mt-auto pt-4 border-t border-stone-100 flex flex-col space-y-3">
                <input 
                  type="text"
                  placeholder="Enter Reg Number (e.g. XXXXXX)"
                  className="border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none font-mono placeholder:font-sans uppercase"
                  value={quizRegNums[quiz.id] || ''}
                  onChange={(e) => setQuizRegNums(prev => ({ ...prev, [quiz.id]: e.target.value }))}
                />
                <input 
                  type="text"
                  placeholder="Your Name (Optional)"
                  className="border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none"
                  value={quizStudentNames[quiz.id] || ''}
                  onChange={(e) => setQuizStudentNames(prev => ({ ...prev, [quiz.id]: e.target.value }))}
                />
                <button 
                  onClick={() => handleStartQuiz(quiz)}
                  className="w-full bg-[#1a1a1a] hover:bg-[#b87333] text-white py-2.5 flex items-center justify-center text-[11px] font-bold uppercase tracking-widest rounded-sm transition-colors"
                >
                  <Play className="w-3.5 h-3.5 mr-1.5" /> Start Exam Exam Phase
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
