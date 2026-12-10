import React, { useState, useEffect, useRef } from 'react';
import { 
  getQuizDefinitions, saveQuizDefinition, deleteQuizDefinition, getQuizAttempt, saveQuizAttempt, 
  SimulatedUserState, deleteQuizAttempt,
  getAllQuizAttempts, getFirebaseQuizAttemptsBackup, getQuizBannerSettings, saveQuizBannerSettings, getAllHelplineRequests
 } from '../firebase';
import {
  isPocketBaseEnabled,
  isPocketBaseAdminAuthenticated,
  loginPocketBaseAdmin,
  subscribePocketBaseAdminAuth,
  formatPocketBaseError,
  savePocketBaseAdminQuizAttempt,
} from '../pocketbase';
import { QuizDefinition, QuizAttempt, QuizBannerSettings, HelplineRequest, PreQuizSurveyQuestion, isCorrectAnswer } from '../types';
import ForgotRegistration from './ForgotRegistration';
import { 
  Play, StopCircle, Clock, CheckCircle, CheckCircle2, ChevronLeft, ChevronRight, Save, Key, AlertTriangle, User, Users, Database, BookOpen,
  Edit, Trash2, Plus, X, Trash, RefreshCw, Globe, Pause, Image as ImageIcon, Upload, Lock
} from 'lucide-react';
import { STUDENTS_A, STUDENTS_B } from '../data/quizData';

const getDynamicScore = (attempt: QuizAttempt, quiz: QuizDefinition) => {
  if (!attempt || !quiz || !quiz.questions) return 0;
  if (typeof attempt.manualScoreOverride === 'number' && !Number.isNaN(attempt.manualScoreOverride)) {
    return attempt.manualScoreOverride;
  }
  if (!attempt.answers) return 0;
  let corr = 0;
  quiz.questions.forEach((q, idx) => {
    if (isCorrectAnswer(attempt.answers[idx], q.correctAnswer)) corr++;
  });
  return corr;
};

export default function QuizEngine({ currentUser }: { currentUser: SimulatedUserState | null }) {
  const [quizzes, setQuizzes] = useState<QuizDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState<QuizDefinition | null>(null);
  const [pausedQuizMessage, setPausedQuizMessage] = useState<string | null>(null);
  
  // Registration
  const [quizRegNums, setQuizRegNums] = useState<Record<string, string>>({});
  
  // Admin Leaderboard states
  const [adminLeaderboardQuiz, setAdminLeaderboardQuiz] = useState<QuizDefinition | null>(null);
  const [adminLeaderboardAttempts, setAdminLeaderboardAttempts] = useState<QuizAttempt[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [downloadContentType, setDownloadContentType] = useState<'options' | 'marks' | 'both'>('marks');
  
  // Attempt handling
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const questionCardRef = useRef<HTMLDivElement>(null);

  // Scroll to question card when index changes
  useEffect(() => {
    if (attempt && activeQuiz && !attempt.isCompleted) {
      // Small timeout to allow DOM/state updates to complete
      const timer = setTimeout(() => {
        questionCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [currentQuestionIdx, attempt?.isCompleted, activeQuiz]);

  // Admin New Quiz
  const [isAddingQuiz, setIsAddingQuiz] = useState(false);
  const [newQuizRawText, setNewQuizRawText] = useState('');
  const [newQuizRawKeys, setNewQuizRawKeys] = useState('');
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizAllowedRegistrationNumbers, setNewQuizAllowedRegistrationNumbers] = useState('');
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
  const [newQuizHasPreQuizSurvey, setNewQuizHasPreQuizSurvey] = useState(false);
  const [newQuizPreQuizSurveyRaw, setNewQuizPreQuizSurveyRaw] = useState('');
  const [newQuizHideMarksFromStudents, setNewQuizHideMarksFromStudents] = useState(false);

  // Admin Edit Quiz
  const [editingQuiz, setEditingQuiz] = useState<QuizDefinition | null>(null);
  const [editingQuizSelectIndex, setEditingQuizSelectIndex] = useState(0);
  const [editingQuizPreQuizSurveyRaw, setEditingQuizPreQuizSurveyRaw] = useState('');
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
  const [quizLogsError, setQuizLogsError] = useState('');
  const [checkingFirebaseLogs, setCheckingFirebaseLogs] = useState(false);
  const [firebaseBackupNote, setFirebaseBackupNote] = useState('');
  const [logsSubTab, setLogsSubTab] = useState<'view' | 'upload_offline'>('view');
  const [offlineStudentId, setOfflineStudentId] = useState("");
  const [offlineAnswersRaw, setOfflineAnswersRaw] = useState("");
  const [offlineSubmitError, setOfflineSubmitError] = useState("");
  const [offlineSubmitSuccess, setOfflineSubmitSuccess] = useState("");
  const [showPendingStudents, setShowPendingStudents] = useState(false);
  const [adminEditingAttempt, setAdminEditingAttempt] = useState<QuizAttempt | null>(null);
  const [adminEditingAnswers, setAdminEditingAnswers] = useState<Record<number, string>>({});
  const [adminEditingManualScore, setAdminEditingManualScore] = useState<string>('');
  const [adminEditingMarkCompleted, setAdminEditingMarkCompleted] = useState<boolean>(true);

  // PocketBase Admin session state (for viewing private exam logs, leaderboard, and answer keys)
  const [pbAdminConnected, setPbAdminConnected] = useState<boolean>(() => isPocketBaseAdminAuthenticated());
  const [pbEmail, setPbEmail] = useState('');
  const [pbPassword, setPbPassword] = useState('');
  const [pbAuthLoading, setPbAuthLoading] = useState(false);
  const [pbAuthError, setPbAuthError] = useState('');

  useEffect(() => {
    loadQuizzes();
    loadBannerSettings();
    return subscribePocketBaseAdminAuth((authed) => {
      setPbAdminConnected(authed);
      if (authed) {
        loadQuizzes();
      }
    });
  }, []);

  const loadQuizLogs = async (quiz: QuizDefinition) => {
    setViewingLogsForQuiz(quiz);
    setQuizLogsError('');
    setFirebaseBackupNote('');
    if (isPocketBaseEnabled() && !isPocketBaseAdminAuthenticated()) {
      setQuizLogs([]);
      setLoadingQuizLogs(false);
      return;
    }
    setLoadingQuizLogs(true);
    try {
      const logs = await getAllQuizAttempts(quiz.id);
      setQuizLogs(logs);
    } catch (e: any) {
      console.warn("Failed loading quiz logs:", e);
      setQuizLogsError(formatPocketBaseError(e));
    } finally {
      setLoadingQuizLogs(false);
    }
  };

  useEffect(() => {
    if (pbAdminConnected && viewingLogsForQuiz) {
      loadQuizLogs(viewingLogsForQuiz);
    }
  }, [pbAdminConnected]);

  const handlePocketBaseAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setPbAuthLoading(true);
    setPbAuthError('');
    try {
      await loginPocketBaseAdmin(pbEmail, pbPassword);
      setPbPassword('');
      setPbAdminConnected(true);
      await loadQuizzes();
      if (viewingLogsForQuiz) {
        await loadQuizLogs(viewingLogsForQuiz);
      }
      if (isEditingBanner) {
        await loadHelplineLogs();
      }
    } catch (err: any) {
      setPbAuthError(formatPocketBaseError(err));
    } finally {
      setPbAuthLoading(false);
    }
  };

  const handleCheckFirebaseBackupLogs = async () => {
    if (!viewingLogsForQuiz) return;
    setCheckingFirebaseLogs(true);
    setFirebaseBackupNote('');
    try {
      const fbLogs = await getFirebaseQuizAttemptsBackup(viewingLogsForQuiz.id);
      if (fbLogs.length === 0) {
        setFirebaseBackupNote('Checked Firebase backup: no additional attempts found for this quiz.');
        return;
      }
      const merged = new Map<string, QuizAttempt>();
      quizLogs.forEach((a) => merged.set(a.id, a));
      const toSyncToPocketBase: QuizAttempt[] = [];
      const countAnswered = (a?: QuizAttempt) =>
        a?.answers
          ? Object.values(a.answers).filter((v) => v && String(v).trim() !== '' && String(v).trim().toUpperCase() !== 'BLANK').length
          : 0;
      fbLogs.forEach((fb) => {
        const existing = merged.get(fb.id);
        const fbTime = Date.parse(String(fb.lastUpdatedAt || 0)) || 0;
        const existingTime = existing ? Date.parse(String(existing.lastUpdatedAt || 0)) || 0 : -1;
        const fbWinsByCompletion = Boolean(fb.isCompleted) && Boolean(existing && !existing.isCompleted);
        const existingWinsByCompletion = Boolean(existing?.isCompleted) && !fb.isCompleted;
        const fbWinsByProgress = !existingWinsByCompletion && !fb.isCompleted && existing && !existing.isCompleted && countAnswered(fb) > countAnswered(existing);
        const fbWinsByTime = !existingWinsByCompletion && (!existing || (countAnswered(fb) >= countAnswered(existing) && fbTime > existingTime));
        if (!existing || fbWinsByCompletion || fbWinsByProgress || fbWinsByTime) {
          merged.set(fb.id, fb);
          toSyncToPocketBase.push(fb);
        }
      });
      const combined = Array.from(merged.values()).sort(
        (a, b) => (Date.parse(String(b.lastUpdatedAt || 0)) || 0) - (Date.parse(String(a.lastUpdatedAt || 0)) || 0)
      );
      setQuizLogs(combined);

      let syncedToPb = 0;
      let pbSyncFailed = 0;
      if (toSyncToPocketBase.length > 0 && isPocketBaseEnabled() && isPocketBaseAdminAuthenticated()) {
        for (const att of toSyncToPocketBase) {
          try {
            await savePocketBaseAdminQuizAttempt(att);
            syncedToPb++;
          } catch (syncErr) {
            console.warn(`Failed syncing recovered attempt ${att.id} into PocketBase:`, syncErr);
            pbSyncFailed++;
          }
        }
      }

      if (toSyncToPocketBase.length > 0) {
        const syncSuffix =
          syncedToPb > 0
            ? ` and copied ${syncedToPb} into PocketBase${pbSyncFailed > 0 ? ` (${pbSyncFailed} failed)` : ''}`
            : pbSyncFailed > 0
              ? ` (failed to copy ${pbSyncFailed} to PocketBase)`
              : '';
        setFirebaseBackupNote(
          `Found ${fbLogs.length} record(s) in Firebase backup, merged ${toSyncToPocketBase.length} missing/newer attempt(s)${syncSuffix}.`
        );
      } else {
        setFirebaseBackupNote(`Checked Firebase backup: all ${fbLogs.length} backup record(s) are already in PocketBase.`);
      }
    } catch (err: any) {
      setFirebaseBackupNote(`Firebase backup check failed: ${err?.message || String(err)}`);
    } finally {
      setCheckingFirebaseLogs(false);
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
      
      await saveQuizAttempt(updated, { allowOverwriteCompleted: true });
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
        if (isCorrectAnswer(ans, q.correctAnswer)) {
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

  const handleStartEditAttempt = (log: QuizAttempt) => {
    setAdminEditingAttempt(log);
    setAdminEditingAnswers(log.answers || {});
    setAdminEditingManualScore(
      typeof log.manualScoreOverride === 'number' && !Number.isNaN(log.manualScoreOverride)
        ? String(log.manualScoreOverride)
        : ''
    );
    setAdminEditingMarkCompleted(Boolean(log.isCompleted));
  };

  const handleSaveEditAttempt = async () => {
    const quizContext = viewingLogsForQuiz || adminLeaderboardQuiz || activeQuiz;
    if (!adminEditingAttempt || !quizContext) return;
    try {
      setLoadingQuizLogs(true);
      const totalQ = quizContext.questions.length;
      const trimmedManual = adminEditingManualScore.trim();
      const hasManualScore = trimmedManual !== '';
      let parsedManualScore: number | undefined = undefined;
      if (hasManualScore) {
        const num = Number(trimmedManual);
        if (Number.isNaN(num) || num < 0 || num > totalQ) {
          alert(`Please enter a valid score between 0 and ${totalQ}.`);
          return;
        }
        parsedManualScore = num;
      }

      let scoreCount = 0;
      quizContext.questions.forEach((q, idx) => {
        if (isCorrectAnswer(adminEditingAnswers[idx], q.correctAnswer)) {
          scoreCount++;
        }
      });

      const finalScore = parsedManualScore !== undefined ? parsedManualScore : scoreCount;
      const finalIsCompleted = parsedManualScore !== undefined ? true : adminEditingMarkCompleted;

      const updatedAttempt: QuizAttempt = {
        ...adminEditingAttempt,
        answers: adminEditingAnswers,
        score: finalScore,
        totalMarks: totalQ,
        isCompleted: finalIsCompleted,
        lastUpdatedAt: new Date().toISOString()
      };
      if (parsedManualScore !== undefined) {
        updatedAttempt.manualScoreOverride = parsedManualScore;
      } else {
        delete updatedAttempt.manualScoreOverride;
      }

      await saveQuizAttempt(updatedAttempt, {
        allowOverwriteCompleted: !finalIsCompleted && Boolean(adminEditingAttempt.isCompleted),
      });
      setAdminEditingAttempt(null);
      
      // Update state based on where the override was performed
      if (viewingLogsForQuiz) {
        await loadQuizLogs(viewingLogsForQuiz);
      } else if (adminLeaderboardQuiz) {
        const attempts = await getAllQuizAttempts(adminLeaderboardQuiz.id);
        setAdminLeaderboardAttempts(attempts);
        // Also update the currently viewed attempt if it's the one we just edited
        if (attempt?.id === updatedAttempt.id) {
          setAttempt(updatedAttempt);
        }
      } else if (activeQuiz && attempt?.id === updatedAttempt.id) {
        // We are viewing a completed attempt directly
        setAttempt(updatedAttempt);
      }
    } catch (e: any) {
      console.error(e);
      alert("Failed to save changes: " + e.message);
    } finally {
      setLoadingQuizLogs(false);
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
    try {
      const qs = await getQuizDefinitions();
      setQuizzes(qs);
      setViewingLogsForQuiz((prev) => {
        if (!prev) return prev;
        return qs.find((q) => q.id === prev.id) || prev;
      });
    } catch (e) {
      console.warn("Failed loading quiz definitions:", e);
    } finally {
      setLoading(false);
    }
  };

  const parseQuizAdmin = async () => {
    const normalizedRaw = newQuizRawText.replace(/\r\n/g, '\n');
    const questionsMatch = normalizedRaw.match(/### \d+\.[\s\S]*?(?=\n\s*### |$)/g);
    const rawKey = newQuizRawKeys;
    const keyDict: Record<string, string> = {};
    const explanationDict: Record<string, string> = {};

    rawKey.split('\n').forEach(line => {
      const cleanLine = line.trim();
      if (!cleanLine) return;
      const firstDashIdx = cleanLine.indexOf('-');
      if (firstDashIdx === -1) return;
      
      const qNumStr = cleanLine.substring(0, firstDashIdx).trim();
      const remainder = cleanLine.substring(firstDashIdx + 1).trim();
      
      let ans = remainder;
      let explanation = '';
      
      const colonIdx = remainder.indexOf(':');
      if (colonIdx !== -1) {
        ans = remainder.substring(0, colonIdx).trim();
        explanation = remainder.substring(colonIdx + 1).trim();
      } else {
        const dashMatch = remainder.match(/^([A-D](?:\s*[,\/]\s*[A-D])*)\s*-\s*(.+)$/i);
        if (dashMatch) {
          ans = dashMatch[1].trim();
          explanation = dashMatch[2].trim();
        }
      }
      
      keyDict[qNumStr] = ans;
      if (explanation) {
        explanationDict[qNumStr] = explanation;
      }
    });

    let questions: any[] = [];
    if (questionsMatch) {
      questionsMatch.forEach(qm => {
        const lines = qm.split('\n');
        const numMatch = lines[0].match(/### (\d+)\./);
        if (!numMatch) return;
        const number = numMatch[1];
        
        const optionAIndex = lines.findIndex(l => l.startsWith('A) '));
        const headerLine = lines[0].replace(/### \d+\.\s/, '').trim();
        const otherLines = lines.slice(1, optionAIndex).map(l => l.trim());
        const text = [headerLine, ...otherLines].join('\n').trim();

        const aMatch = lines.find(l => l.startsWith('A) '));
        const bMatch = lines.find(l => l.startsWith('B) '));
        const cMatch = lines.find(l => l.startsWith('C) '));
        const dMatch = lines.find(l => l.startsWith('D) '));
        
        questions.push({
          questionText: text,
          options: {
            A: aMatch ? aMatch.replace(/A\)\s/, '').trim() : '',
            B: bMatch ? bMatch.replace(/B\)\s/, '').trim() : '',
            C: cMatch ? cMatch.replace(/C\)\s/, '').trim() : '',
            D: dMatch ? dMatch.replace(/D\)\s/, '').trim() : '',
          },
          correctAnswer: keyDict[number] || 'A', // Default if missing
          explanation: explanationDict[number] || ''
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

    let preQuizSurveyQuestions: PreQuizSurveyQuestion[] = [];
    if (newQuizHasPreQuizSurvey && newQuizPreQuizSurveyRaw) {
      const surveyMatch = newQuizPreQuizSurveyRaw.match(/### \d+\.[\s\S]*?(?=\n\s*### |$)/g);
      if (surveyMatch) {
        surveyMatch.forEach(qm => {
          const lines = qm.split('\n');
          const numMatch = lines[0].match(/### (\d+)\./);
          if (!numMatch) return;
          const number = numMatch[1];
          const optionAIndex = lines.findIndex(l => l.startsWith('A) '));
          const headerLine = lines[0].replace(/### \d+\.\s/, '').trim();
          const otherLines = optionAIndex > 0 ? lines.slice(1, optionAIndex).map(l => l.trim()) : lines.slice(1).map(l => l.trim());
          const text = [headerLine, ...otherLines].join('\n').trim();
          const aMatch = lines.find(l => l.startsWith('A) '));
          const bMatch = lines.find(l => l.startsWith('B) '));
          const cMatch = lines.find(l => l.startsWith('C) '));
          const dMatch = lines.find(l => l.startsWith('D) '));
          const eMatch = lines.find(l => l.startsWith('E) '));

          const options: Record<string, string> = {};
          if (aMatch) options.A = aMatch.replace('A)', '').trim();
          if (bMatch) options.B = bMatch.replace('B)', '').trim();
          if (cMatch) options.C = cMatch.replace('C)', '').trim();
          if (dMatch) options.D = dMatch.replace('D)', '').trim();
          if (eMatch) options.E = eMatch.replace('E)', '').trim();

          preQuizSurveyQuestions.push({
            id: `q${number}`,
            question: text,
            options
          });
        });
      }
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
      resultsReleased: newQuizResultsReleased,
      hasPreQuizSurvey: newQuizHasPreQuizSurvey,
      preQuizSurveyQuestions,
      allowedRegistrationNumbers: newQuizAllowedRegistrationNumbers ? newQuizAllowedRegistrationNumbers.split(',').map(s => s.trim()).filter(Boolean) : [],
      hideMarksFromStudents: newQuizHideMarksFromStudents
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
    setNewQuizHasPreQuizSurvey(false);
    setNewQuizPreQuizSurveyRaw('');
    setNewQuizHideMarksFromStudents(false);
    loadQuizzes();
  };

  const handleTogglePauseQuiz = async (quiz: QuizDefinition) => {
    const actionText = quiz.isPaused ? "RESUME" : "PAUSE";
    const confirmMessage = quiz.isPaused
      ? "Are you sure you want to RESUME this quiz? Students will be able to access and start/write the exam again."
      : "Are you sure you want to PAUSE this quiz? Any student attempting to write or access this quiz will be locked out and shown your custom message.";

    if (!window.confirm(confirmMessage)) {
      return;
    }

    try {
      setLoading(true);
      const updatedQuiz = {
        ...quiz,
        isPaused: !quiz.isPaused,
        pauseMessage: quiz.pauseMessage || "This quiz has been temporarily paused by the Administrator. Please try again later."
      };
      await saveQuizDefinition(updatedQuiz);
      await loadQuizzes();
    } catch (err: any) {
      console.error(err);
      alert("Failed to update quiz pause state: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartEditQuiz = (quiz: QuizDefinition) => {
    // Deep copy question list to avoid modifying in-place before saving
    const copiedQuestions = quiz.questions.map(q => ({
      ...q,
      questionText: q.questionText || '',
      options: {
        A: q.options?.A || '',
        B: q.options?.B || '',
        C: q.options?.C || '',
        D: q.options?.D || ''
      },
      correctAnswer: q.correctAnswer || 'A',
      options_ml: q.options_ml ? { ...q.options_ml } : undefined
    }));
    setEditingQuiz({
      ...quiz,
      questions: copiedQuestions
    });
    setEditingQuizSelectIndex(0);

    // Format pre-quiz survey questions back to raw text
    const surveyQs = quiz.preQuizSurveyQuestions || [];
    if (surveyQs.length > 0) {
      const formatted = surveyQs.map((q, i) => {
        const parts = [];
        parts.push(`### ${i + 1}. ${q.question}`);
        parts.push(``);
        if (q.options.A) parts.push(`A) ${q.options.A}`);
        if (q.options.B) parts.push(`B) ${q.options.B}`);
        if (q.options.C) parts.push(`C) ${q.options.C}`);
        if (q.options.D) parts.push(`D) ${q.options.D}`);
        if (q.options.E) parts.push(`E) ${q.options.E}`);
        return parts.join('\n');
      }).join('\n\n');
      setEditingQuizPreQuizSurveyRaw(formatted);
    } else {
      setEditingQuizPreQuizSurveyRaw('');
    }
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

  const handleEditExplanation = (value: string) => {
    if (!editingQuiz) return;
    const updatedQs = [...editingQuiz.questions];
    updatedQs[editingQuizSelectIndex] = {
      ...updatedQs[editingQuizSelectIndex],
      explanation: value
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
    const normalizedRaw = rawText.replace(/\r\n/g, '\n');
    const questionsMatch = normalizedRaw.match(/### \d+\.[\s\S]*?(?=\n\s*### |$)/g);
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
        const optionAIndex = lines.findIndex(l => l.startsWith('A) ') || l.startsWith('A)'));
        const headerLine = lines[0].replace(/### \d+\.\s/, '').trim();
        const otherLines = optionAIndex > 0 ? lines.slice(1, optionAIndex).map(l => l.trim()) : lines.slice(1).map(l => l.trim());
        const text = [headerLine, ...otherLines].join('\n').trim();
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

    try {
      let preQuizSurveyQuestions: PreQuizSurveyQuestion[] = [];
      if (editingQuiz.hasPreQuizSurvey && editingQuizPreQuizSurveyRaw) {
        const normalizedRaw = editingQuizPreQuizSurveyRaw.replace(/\r\n/g, '\n');
        const surveyMatch = normalizedRaw.match(/### \d+\.[\s\S]*?(?=\n\s*### |$)/g);
        if (surveyMatch) {
          surveyMatch.forEach(qm => {
            const lines = qm.split('\n');
            const numMatch = lines[0].match(/### (\d+)\./);
            if (!numMatch) return;
            const number = numMatch[1];
            const optionAIndex = lines.findIndex(l => l.startsWith('A) '));
            const headerLine = lines[0].replace(/### \d+\.\s/, '').trim();
            const otherLines = optionAIndex > 0 ? lines.slice(1, optionAIndex).map(l => l.trim()) : lines.slice(1).map(l => l.trim());
            const text = [headerLine, ...otherLines].join('\n').trim();
            const aMatch = lines.find(l => l.startsWith('A) '));
            const bMatch = lines.find(l => l.startsWith('B) '));
            const cMatch = lines.find(l => l.startsWith('C) '));
            const dMatch = lines.find(l => l.startsWith('D) '));
            const eMatch = lines.find(l => l.startsWith('E) '));

            const options: Record<string, string> = {};
            if (aMatch) options.A = aMatch.replace('A)', '').trim();
            if (bMatch) options.B = bMatch.replace('B)', '').trim();
            if (cMatch) options.C = cMatch.replace('C)', '').trim();
            if (dMatch) options.D = dMatch.replace('D)', '').trim();
            if (eMatch) options.E = eMatch.replace('E)', '').trim();

            preQuizSurveyQuestions.push({
              id: `q${number}`,
              question: text,
              options
            });
          });
        }
      }

      const updatedQuiz = {
        ...editingQuiz,
        preQuizSurveyQuestions,
        allowedRegistrationNumbers: (editingQuiz.allowedRegistrationNumbers || []).map(s => s.trim()).filter(Boolean)
      };

      await saveQuizDefinition(updatedQuiz);
      setEditingQuiz(null);
      setEditingQuizPreQuizSurveyRaw('');
      await loadQuizzes();
    } catch (e: any) {
      console.error("Failed to save edited quiz:", e);
      alert(`Error saving quiz: ${e.message || e}`);
    } finally {
      setLoading(false);
    }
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
        if (isCorrectAnswer(parsed[idx], q.correctAnswer)) {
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

    const allowedRegs = (q.allowedRegistrationNumbers || []).map(s => s.trim()).filter(Boolean);
    if (allowedRegs.length > 0 && !allowedRegs.includes(quizReg)) {
      alert("You are not authorized to take this quiz.");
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

    if (q.isPaused) {
      if (!existing || !existing.isCompleted) {
        setPausedQuizMessage(q.pauseMessage || "This quiz has been temporarily paused by the Administrator. Please try again later.");
        return;
      }
    }

    const studentOverride = q.studentOverrides?.[regUpper];

    if (q.status === 'stopped' && !studentOverride?.canAccessAfterStop) {
      if (!existing || !existing.isCompleted) {
         const stoppedAttempt: QuizAttempt = {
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
         const savedStopped = await saveQuizAttempt(stoppedAttempt);
         existing = savedStopped || stoppedAttempt;
         alert("This exam has been stopped. You can only view your result as 0.");
      }
    }

    if (!existing) {
      const isUnlimited = q.hasNoTimeLimit || studentOverride?.hasNoTimeLimit;
      const duration = isUnlimited ? 0 : (studentOverride?.durationMinutes ?? q.durationMinutes);

      const freshAttempt: QuizAttempt = {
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
      const savedFresh = await saveQuizAttempt(freshAttempt);
      existing = savedFresh || freshAttempt;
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
    if (!attToComplete || !activeQuiz || isSubmittingQuiz) return;

    setIsSubmittingQuiz(true);
    try {
      const answers = attToComplete.answers || {};
      const hasClientKeys = activeQuiz.questions.some(q => Boolean((q.correctAnswer || '').trim()));
      let score = 0;
      if (hasClientKeys) {
        activeQuiz.questions.forEach((q, idx) => {
          const ans = answers[idx];
          if (isCorrectAnswer(ans, q.correctAnswer)) {
            score += 1;
          }
        });
      }

      const completionMarks = activeQuiz.questions.length;

      const finalAttempt: QuizAttempt = {
        ...attToComplete,
        isCompleted: true,
        score,
        totalMarks: completionMarks,
        lastUpdatedAt: new Date().toISOString()
      };

      const savedAttempt = await saveQuizAttempt(finalAttempt);
      setAttempt(savedAttempt || finalAttempt);
    } catch (err) {
      console.error('Failed submitting exam:', err);
      alert('Could not submit exam. Please check your internet connection and click Finish Exam again.');
    } finally {
      setIsSubmittingQuiz(false);
    }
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

  // View: Pre-Quiz Survey Attempt
  if (attempt && activeQuiz && activeQuiz.hasPreQuizSurvey && !attempt.isCompleted && !attempt.surveyCompleted) {
    if (!activeQuiz.preQuizSurveyQuestions || activeQuiz.preQuizSurveyQuestions.length === 0) {
      // Fallback if no questions, just mark complete
      const skipSurvey = async () => {
        const updated = { ...attempt, surveyCompleted: true };
        setAttempt(updated);
        await saveQuizAttempt(updated);
      };
      skipSurvey();
      return <div className="p-8 text-center text-stone-500">Loading quiz...</div>;
    }

    const currentSurveyQuestion = activeQuiz.preQuizSurveyQuestions[currentQuestionIdx] || activeQuiz.preQuizSurveyQuestions[0];
    const isLastSurveyQuestion = currentQuestionIdx === activeQuiz.preQuizSurveyQuestions.length - 1;
    
    const handleSurveyOptionSelect = (qId: string, optKey: string) => {
      setAttempt(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          surveyAnswers: {
            ...(prev.surveyAnswers || {}),
            [qId]: optKey
          }
        };
      });
    };

    const handleNextSurveyQuestion = async () => {
      if (isLastSurveyQuestion) {
        // Complete survey
        const updated = { ...attempt, surveyCompleted: true };
        setAttempt(updated);
        await saveQuizAttempt(updated);
        setCurrentQuestionIdx(0); // Reset for actual quiz
      } else {
        setCurrentQuestionIdx(prev => prev + 1);
      }
    };

    return (
      <div className="w-full mx-auto p-0 sm:p-6 lg:p-8 font-sans">
        <div className="bg-white border-t border-[#b87333]/20 shadow-sm p-2 sm:p-6 mb-4 flex justify-between items-center bg-[#fcfaf7]">
          <div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-800">
              Pre-Quiz Questions
            </h2>
            <p className="text-xs text-[#b87333] mt-1 uppercase tracking-widest font-bold">
              Please answer the following before starting the quiz
            </p>
          </div>
        </div>

        <div className="bg-white shadow-sm border border-stone-200">
          <div className="p-2 sm:p-6 lg:p-8">
            <h3 className="font-bold text-lg text-stone-800 mb-6 leading-relaxed">
              <span className="text-[#b87333] mr-2">Q{currentQuestionIdx + 1}.</span> 
              {currentSurveyQuestion.question}
            </h3>
            
            <div className="space-y-3">
              {Object.entries(currentSurveyQuestion.options || {}).map(([optKey, optVal]) => {
                if (!optVal) return null;
                const isSelected = (attempt.surveyAnswers || {})[currentSurveyQuestion.id] === optKey;
                return (
                  <label key={optKey} className={`block w-full text-left p-3 pr-10 relative cursor-pointer outline-none group border rounded-sm transition-all ${isSelected ? "border-[#b87333] bg-[#b87333]/5 z-10" : "border-stone-200 hover:border-stone-300 hover:bg-stone-50"}`}>
                    <input type="radio" name="survey_opt" className="sr-only" checked={isSelected} onChange={() => handleSurveyOptionSelect(currentSurveyQuestion.id, optKey)} />
                    <div className="flex">
                      <span className={`mr-3 font-bold ${isSelected ? "text-[#b87333]" : "text-stone-400 group-hover:text-stone-500"}`}>
                        {optKey}.
                      </span>
                      <span className={`font-medium ${isSelected ? "text-[#b87333]" : "text-stone-700"}`}>
                        {optVal}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
            
            <div className="mt-8 flex justify-end">
              <button 
                onClick={handleNextSurveyQuestion}
                className="px-6 py-2 bg-[#1a1a1a] text-white hover:bg-[#b87333] flex items-center text-sm font-bold uppercase tracking-wider rounded-sm shadow-sm transition-colors cursor-pointer"
              >
                {isLastSurveyQuestion ? "Start Exam" : "Next"} <ChevronRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
        className={`w-full mx-auto p-0 sm:p-6 lg:p-8 font-sans ${selectStyle}`}
        {...disableCopyEvents}
      >
        <div className="bg-white border-t border-[#b87333]/20 shadow-sm p-2 sm:p-6 mb-4 flex flex-col sm:flex-row justify-between items-center bg-[#fcfaf7]">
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
          <div ref={questionCardRef} className="lg:col-span-8 bg-white shadow-sm border border-stone-200">
            <div className="p-2 sm:p-6 lg:p-8">
              <h3 className="font-bold text-lg text-stone-800 mb-6 leading-relaxed whitespace-pre-wrap">
                <span className="text-[#b87333] mr-2">Q{currentQuestionIdx + 1}.</span> 
                {dispQuestionText}
              </h3>
              
              {q.imageUrl && (
                <div className="mb-6 flex justify-center">
                  <img src={q.imageUrl} alt={`Question ${currentQuestionIdx + 1}`} className="max-h-64 object-contain border border-stone-200 rounded-sm shadow-sm" />
                </div>
              )}
              
              <div className="space-y-3">
                {['A', 'B', 'C', 'D'].map(optKey => {
                  const optVal = dispOptions[optKey];
                  if (!optVal) return null;
                  const isSelected = (attempt.answers || {})[currentQuestionIdx] === optKey;
                  const isAdmin = currentUser?.role === 'admin';
                  const isCorrect = isAdmin && isCorrectAnswer(optKey, activeQuiz.questions[currentQuestionIdx].correctAnswer);
                  return (
                    <label key={optKey} className={`block w-full text-left p-3 pr-10 relative cursor-pointer outline-none group border rounded-sm transition-all ${isSelected ? "border-[#b87333] bg-[#b87333]/5 z-10" : "border-stone-200 hover:border-stone-300 hover:bg-stone-50"} ${isCorrect ? "ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/30" : ""}`}>
                      <input type="radio" name="answer_opt" className="sr-only" checked={isSelected} onChange={() => handleSelectAnswer(optKey)} />
                      <div className="flex justify-between items-center w-full">
                        <div className="flex">
                          <span className={`mr-3 font-bold ${isSelected ? "text-[#b87333]" : "text-stone-400 group-hover:text-stone-500"} ${isCorrect ? "text-emerald-700" : ""}`}>
                            {optKey}.
                          </span>
                          <span className={`text-sm leading-relaxed ${isCorrect ? "text-emerald-800 font-bold" : "text-stone-700"}`}>{optVal}</span>
                        </div>
                        {isCorrect && (
                          <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-sm">Correct Answer</span>
                        )}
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
                      Clear selection / தேர்வை நீக்கவும்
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
                    <ChevronLeft className="w-4 h-4 mr-1" /> Previous / முந்தைய
                  </button>

                  <div className="text-xs font-mono text-stone-400 font-bold font-sans">
                    {currentQuestionIdx + 1} / {activeQuiz.questions.length}
                  </div>

                  {currentQuestionIdx < activeQuiz.questions.length - 1 ? (
                    <button 
                      onClick={() => setCurrentQuestionIdx(currentQuestionIdx + 1)}
                      className="px-4 py-2 bg-[#1a1a1a] text-white hover:bg-[#b87333] flex items-center text-sm font-bold uppercase tracking-wider rounded-sm transition-colors cursor-pointer"
                    >
                      Next / அடுத்து <ChevronRight className="w-4 h-4 ml-1" />
                    </button>
                  ) : (
                    <button 
                      onClick={() => handleCompleteQuiz()}
                      disabled={isSubmittingQuiz}
                      className="px-6 py-2 bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 flex items-center text-sm font-bold uppercase tracking-wider rounded-sm shadow-sm transition-colors cursor-pointer"
                    >
                      {isSubmittingQuiz ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Calculating Score... / மதிப்பெண் கணக்கிடுகிறது...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2" /> Finish Exam / தேர்வை முடிக்கவும்
                        </>
                      )}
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
            <div className="grid grid-cols-5 gap-2 pr-1">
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
    const getEffectiveAnswerKey = (q: QuizDefinition['questions'][number], idx: number) =>
      String(q.correctAnswer || '').trim() || String(attempt.answerKeys?.[idx] || '').trim();
    const getEffectiveExplanation = (q: QuizDefinition['questions'][number], idx: number) =>
      String(q.explanation || '').trim() || String(attempt.explanations?.[idx] || '').trim();

    const totalQuestions = activeQuiz.questions.length;
    const answers = attempt.answers || {};
    const hasManualScore = typeof attempt.manualScoreOverride === 'number' && !Number.isNaN(attempt.manualScoreOverride);
    const hasRecordedAnswers = Object.values(answers).some((v) => v && v !== 'Blank');
    const hasAnswerKeys = activeQuiz.questions.some((q, idx) => Boolean(getEffectiveAnswerKey(q, idx)));

    let corr = 0;
    let wrg = 0;
    let blnk = 0;

    if (hasManualScore) {
      corr = Math.max(0, Math.min(attempt.manualScoreOverride as number, totalQuestions));
      wrg = Math.max(0, totalQuestions - corr);
      blnk = 0;
    } else if (hasAnswerKeys) {
      activeQuiz.questions.forEach((q, idx) => {
        const ans = answers[idx];
        const key = getEffectiveAnswerKey(q, idx);
        if (isCorrectAnswer(ans, key)) corr++;
        else if (ans && ans !== 'Blank') wrg++;
        else blnk++;
      });
    } else {
      let answeredCount = 0;
      activeQuiz.questions.forEach((_, idx) => {
        const ans = answers[idx];
        if (ans && ans !== 'Blank') answeredCount++;
        else blnk++;
      });
      const serverScore = typeof attempt.score === 'number' && !Number.isNaN(attempt.score) ? attempt.score : 0;
      corr = Math.max(0, Math.min(serverScore, totalQuestions));
      wrg = Math.max(0, answeredCount - corr);
    }

    const isStudentHidingMarks = activeQuiz.hideMarksFromStudents && currentUser?.role !== 'admin';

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
          
          {currentUser?.role === 'admin' && (
            <button
              onClick={() => handleStartEditAttempt(attempt)}
              className="inline-flex items-center text-[9px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 hover:bg-amber-700 hover:text-white border border-amber-200 px-3 py-1.5 rounded-sm transition-all shadow-xs cursor-pointer"
            >
              Override Options
            </button>
          )}
        </div>
        <div className="bg-white border-t-2 border-emerald-600 shadow-md p-4 sm:p-8 text-center">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-200">
            <CheckCircle className="w-6 h-6 sm:w-8 sm:h-8" />
          </div>
          <h2 className="text-xl sm:text-2xl font-serif italic text-stone-800 mb-2">Examination Completed</h2>
          <p className="text-xs sm:text-sm text-stone-500 mb-6 uppercase tracking-widest">{attempt.registrationNumber} • {activeQuiz.title}</p>
          
          {/* Results Summary */}
          {isStudentHidingMarks ? (
            <div className="max-w-lg mx-auto mb-8 p-6 bg-amber-50 border border-amber-200/60 rounded-sm text-center">
              <p className="text-sm text-amber-800 font-serif italic leading-relaxed">
                இந்த தேர்விற்கான மதிப்பெண்கள் மற்றும் விடைகள் தற்காலிகமாக மறைக்கப்பட்டுள்ளன. உங்கள் பதில்கள் வெற்றிகரமாக சமர்ப்பிக்கப்பட்டுள்ளன.
              </p>
              <p className="text-xs text-stone-500 font-sans uppercase tracking-widest mt-3">
                Marks and answers are hidden for this exam. Your responses have been submitted successfully.
              </p>
            </div>
          ) : (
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
          )}

          {/* Detailed Question View */}
          {!isStudentHidingMarks && hasManualScore && !hasRecordedAnswers && (
            <div className="max-w-lg mx-auto mt-6 p-4 bg-[#fcfaf7] border border-[#b87333]/25 rounded-sm text-center">
              <p className="text-xs text-stone-600 font-sans">
                Your verified final score ({corr} / {totalQuestions}) has been recorded by the administrator.
              </p>
            </div>
          )}
          {!isStudentHidingMarks && (!hasManualScore || hasRecordedAnswers) && (
            <div className="text-left mt-8 border-t pt-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-4">
                <h3 className="font-serif italic text-stone-800">Question Breakdown</h3>
                {!hasAnswerKeys && (
                  <span className="text-[11px] font-mono text-[#5a5a40]">
                    Score graded above • Detailed answer key pending release
                  </span>
                )}
              </div>
              <div className="space-y-4">
                {activeQuiz.questions.map((q, idx) => {
                  const ans = answers[idx];
                  const isAnswered = Boolean(ans && ans !== 'Blank');
                  const effectiveKey = getEffectiveAnswerKey(q, idx);
                  const effectiveExplanation = getEffectiveExplanation(q, idx);
                  const isCorrect = hasAnswerKeys && isAnswered && isCorrectAnswer(ans, effectiveKey);
                  const studentOverride = activeQuiz.studentOverrides?.[attempt.registrationNumber];
                  const prefLanguage = studentOverride?.language || 'default';
                  const isMl = prefLanguage === 'ml';
                  const dispQuestionText = (isMl && q.questionText_ml) ? q.questionText_ml : q.questionText;
                  const dispOptions = (isMl && q.options_ml) ? q.options_ml : q.options;

                  let statusLabel = 'Incorrect / தவறு';
                  let statusStyle = 'bg-rose-100 text-rose-800';
                  let containerStyle = 'bg-rose-50/40 border-rose-200';

                  if (!hasAnswerKeys) {
                    if (isAnswered) {
                      statusLabel = 'Answered / பதிலளிக்கப்பட்டது';
                      statusStyle = 'bg-[#b87333]/15 text-[#8a5626]';
                      containerStyle = 'bg-[#fcfaf7] border-stone-200';
                    } else {
                      statusLabel = 'Unattended / விடையளிக்கப்படவில்லை';
                      statusStyle = 'bg-stone-100 text-stone-600';
                      containerStyle = 'bg-stone-50 border-stone-200';
                    }
                  } else if (isCorrect) {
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
                      
                      <div className="text-sm font-medium text-stone-900 leading-relaxed whitespace-pre-wrap">
                        {dispQuestionText}
                        {isMl && <span className="ml-2 bg-teal-50 text-teal-700 font-bold border border-teal-100 px-1 py-0.5 rounded text-[9px] uppercase font-mono tracking-wider">Malayalam Translation</span>}
                      </div>
                      
                      {q.imageUrl && (
                        <div className="flex justify-start my-2">
                          <img src={q.imageUrl} alt={`Question ${idx + 1}`} className="max-h-48 object-contain border border-stone-200 rounded-sm shadow-sm" />
                        </div>
                      )}
                      
                      {/* Render the options */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2 pt-2 border-t border-stone-200/40">
                        {['A', 'B', 'C', 'D'].map(optKey => {
                          const optVal = dispOptions[optKey];
                          if (!optVal) return null;
                          
                          const isStudentAnswer = ans === optKey;
                          const isOptionCorrect = hasAnswerKeys && isCorrectAnswer(optKey, effectiveKey);
                          
                          let optionStyle = 'border-stone-200 bg-white/70 text-stone-700';
                          let labelStyle = 'text-stone-400 font-bold';
                          let checkDot = null;
                          
                          if (isOptionCorrect) {
                            optionStyle = 'border-emerald-500 bg-emerald-50/80 text-emerald-900 shadow-xs';
                            labelStyle = 'text-emerald-700 font-bold';
                            checkDot = <span className="ml-auto text-[9.5px] uppercase tracking-wider bg-emerald-600 text-white font-mono font-bold px-1.5 py-0.5 rounded-xs shrink-0 whitespace-nowrap">Correct Answer / சரியான விடை</span>;
                          } else if (isStudentAnswer) {
                            if (!hasAnswerKeys) {
                              optionStyle = 'border-[#b87333] bg-[#b87333]/10 text-[#1a1a1a] shadow-xs';
                              labelStyle = 'text-[#b87333] font-bold';
                              checkDot = <span className="ml-auto text-[9.5px] uppercase tracking-wider bg-[#b87333] text-white font-mono font-bold px-1.5 py-0.5 rounded-xs shrink-0">Your Answer / உங்கள் விடை</span>;
                            } else {
                              optionStyle = 'border-rose-300 bg-rose-50/80 text-rose-950 shadow-xs';
                              labelStyle = 'text-rose-700 font-bold';
                              checkDot = <span className="ml-auto text-[9.5px] uppercase tracking-wider bg-rose-600 text-white font-mono font-bold px-1.5 py-0.5 rounded-xs shrink-0">Your Answer / உங்கள் விடை</span>;
                            }
                          }
                          
                          if (isStudentAnswer && isOptionCorrect) {
                            optionStyle = 'border-emerald-600 bg-emerald-100/90 text-emerald-950 shadow-xs';
                            labelStyle = 'text-emerald-800 font-bold';
                            checkDot = <span className="ml-auto text-[9.5px] uppercase tracking-wider bg-[#0f766e] text-white font-mono font-bold px-1.5 py-0.5 rounded-xs shrink-0">Your & Correct Answer / உங்கள் சரியான விடை</span>;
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

                      {hasAnswerKeys && effectiveExplanation && (
                        <div className="mt-2 p-2.5 bg-[#fdfaf2] border border-[#b87333]/20 rounded-xs text-[#8a5626] text-xs italic font-serif leading-relaxed">
                          <span className="font-bold font-sans text-[9.5px] uppercase tracking-wider not-italic block mb-0.5 text-[#5a5a40]">Explanation:</span>
                          {effectiveExplanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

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
    const handleDownload = (format: 'txt' | 'csv') => {
      try {
        let attemptsToExport = [...adminLeaderboardAttempts];
        if (downloadContentType === 'marks' || downloadContentType === 'both') {
            attemptsToExport = attemptsToExport.filter(a => a.isCompleted);
        }
        
        attemptsToExport.sort((a, b) => {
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

        const qs = adminLeaderboardQuiz.questions || [];
        
        let header = "";
        const lines = attemptsToExport.map((a, index) => {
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
            
            const nameStr = format === 'csv' ? `"${a.studentName || 'Unknown'}"` : (a.studentName || 'Unknown');
            const regStr = format === 'csv' ? `"${a.registrationNumber}"` : a.registrationNumber;
            const scoreStr = format === 'csv' ? `"${score}/${qs.length}"` : `${score}/${qs.length}`;
            const timeStr = format === 'csv' ? `"${durationStr}"` : durationStr;
            const subTimeStr = format === 'csv' ? `"${subTime}"` : subTime;
            
            const answersArray = qs.map((q, i) => {
               const val = a.answers?.[i] || 'N';
               return format === 'csv' ? `"${val}"` : `Q${i + 1}-${val}`;
            });

            if (downloadContentType === 'marks') {
                return format === 'csv' 
                   ? `"${index + 1}",${regStr},${nameStr},${scoreStr},${timeStr},${subTimeStr}`
                   : `${index + 1}\t${a.registrationNumber}\t${a.studentName || 'Unknown'}\t${score}/${qs.length}\t${durationStr}\t${subTime}`;
            } else if (downloadContentType === 'options') {
                return format === 'csv'
                   ? `${nameStr},${regStr},${answersArray.join(',')}`
                   : `${a.studentName || 'Unknown'}\t${a.registrationNumber}\t${answersArray.join(' ')}`;
            } else { // both
                return format === 'csv'
                   ? `"${index + 1}",${regStr},${nameStr},${scoreStr},${timeStr},${subTimeStr},${answersArray.join(',')}`
                   : `${index + 1}\t${a.registrationNumber}\t${a.studentName || 'Unknown'}\t${score}/${qs.length}\t${durationStr}\t${subTime}\t${answersArray.join(' ')}`;
            }
        });
        
        if (downloadContentType === 'marks') {
            header = format === 'csv' 
               ? "Rank,Registration Number,Name,Score,Time Taken,Submission Time\n"
               : "Rank\tRegistration Number\tName\tScore\tTime Taken\tSubmission Time\n";
        } else if (downloadContentType === 'options') {
            const qHeaders = qs.map((_, i) => `Q${i + 1}`);
            header = format === 'csv'
               ? `Name,Reg no,${qHeaders.join(',')}\n`
               : "Name\tReg No\tAnswers\n";
        } else {
            const qHeaders = qs.map((_, i) => `Q${i + 1}`);
            header = format === 'csv'
               ? `Rank,Registration Number,Name,Score,Time Taken,Submission Time,${qHeaders.join(',')}\n`
               : "Rank\tRegistration Number\tName\tScore\tTime Taken\tSubmission Time\tAnswers\n";
        }

        const blob = new Blob([header + lines.join('\n')], { type: format === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.style.display = 'none';
        link.href = url;
        link.download = `Quiz_${downloadContentType}_${adminLeaderboardQuiz.id}.${format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 100);
        setShowDownloadModal(false);
      } catch (err) {
        console.error("Error downloading", err);
      }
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
          <div className="flex gap-2">
            <button 
              onClick={() => setShowDownloadModal(true)}
              className="bg-[#b87333] hover:bg-[#a6682e] text-white text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-sm transition-colors shadow-sm"
            >
              Download Data
            </button>
          </div>
        </div>

        {showDownloadModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-sm shadow-xl max-w-sm w-full overflow-hidden">
              <div className="p-4 border-b border-stone-200 flex justify-between items-center bg-stone-50">
                <h3 className="font-bold text-stone-800">Download Data</h3>
                <button onClick={() => setShowDownloadModal(false)} className="text-stone-400 hover:text-stone-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                <label className="block text-xs font-bold uppercase tracking-widest text-stone-500 mb-3">Content to Download</label>
                <div className="space-y-3 mb-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="radio" 
                      name="downloadContent" 
                      value="marks"
                      checked={downloadContentType === 'marks'}
                      onChange={() => setDownloadContentType('marks')}
                      className="text-[#b87333] focus:ring-[#b87333]"
                    />
                    <span className="text-sm font-medium text-stone-700">Marks Only</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="radio" 
                      name="downloadContent" 
                      value="options"
                      checked={downloadContentType === 'options'}
                      onChange={() => setDownloadContentType('options')}
                      className="text-[#b87333] focus:ring-[#b87333]"
                    />
                    <span className="text-sm font-medium text-stone-700">Options Only</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="radio" 
                      name="downloadContent" 
                      value="both"
                      checked={downloadContentType === 'both'}
                      onChange={() => setDownloadContentType('both')}
                      className="text-[#b87333] focus:ring-[#b87333]"
                    />
                    <span className="text-sm font-medium text-stone-700">Both Options & Marks</span>
                  </label>
                </div>
                
                <div className="flex gap-2 w-full">
                  <button
                    onClick={() => handleDownload('txt')}
                    className="flex-1 bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold uppercase tracking-widest py-2 rounded-sm transition-colors text-center"
                  >
                    Download TXT
                  </button>
                  <button
                    onClick={() => handleDownload('csv')}
                    className="flex-1 bg-[#b87333] hover:bg-[#a6682e] text-white text-xs font-bold uppercase tracking-widest py-2 rounded-sm transition-colors text-center"
                  >
                    Download CSV
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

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
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {adminLeaderboardAttempts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-4 text-center text-stone-500">No attempts found for this exam.</td>
                </tr>
              ) : (
                adminLeaderboardAttempts.map((attempt, index) => (
                  <tr key={attempt.id} 
                    onClick={() => { setAttempt(attempt); setActiveQuiz(adminLeaderboardQuiz); }}
                    className="border-b border-stone-100 last:border-b-0 hover:bg-stone-50/50 cursor-pointer group"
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
                    <td className="p-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartEditAttempt(attempt);
                        }}
                        className="opacity-0 group-hover:opacity-100 inline-flex items-center text-[9px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 hover:bg-amber-700 hover:text-white border border-amber-200 px-2 py-1 rounded-sm transition-all shadow-xs cursor-pointer"
                        title="Manually override student answers"
                      >
                        Override Options
                      </button>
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
            <div className="md:col-span-3">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1.5">Allowed Registration Numbers (Comma Separated, Optional)</label>
              <input 
                type="text" 
                value={editingQuiz.allowedRegistrationNumbers?.join(',') || ''} 
                onChange={(e) => setEditingQuiz({ ...editingQuiz, allowedRegistrationNumbers: e.target.value ? e.target.value.split(',') : [] })}
                className="w-full border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none rounded-xs font-mono"
                placeholder="E.g. 728537, 359093"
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
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1.5">Pause Status</label>
              <select 
                value={editingQuiz.isPaused ? 'paused' : 'running'} 
                onChange={(e) => setEditingQuiz({ ...editingQuiz, isPaused: e.target.value === 'paused' })}
                className="w-full border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none rounded-xs font-bold bg-white"
              >
                <option value="running">Running (Resume)</option>
                <option value="paused">Paused (Temporarily Lock)</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1.5">Custom Pause Message (Shown to students trying to write when paused)</label>
              <textarea 
                value={editingQuiz.pauseMessage || ''} 
                onChange={(e) => setEditingQuiz({ ...editingQuiz, pauseMessage: e.target.value })}
                rows={2}
                className="w-full border border-stone-300 p-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none rounded-xs font-serif italic bg-white"
                placeholder="E.g., This quiz has been temporarily paused by the Administrator. Please try again later."
              />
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

              {!editingQuiz.isOffline && (
                <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={editingQuiz.hideMarksFromStudents || false} 
                    onChange={(e) => setEditingQuiz({ ...editingQuiz, hideMarksFromStudents: e.target.checked })}
                    className="rounded border-stone-300 text-rose-600 focus:ring-rose-600"
                  />
                  <span className="text-rose-700 font-bold">Hide Marks from Students</span>
                </label>
              )}
            </div>

            <div className="mt-3 pt-3 border-t border-stone-100">
              <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none mb-2">
                <input 
                  type="checkbox" 
                  checked={editingQuiz.hasPreQuizSurvey || false} 
                  onChange={(e) => setEditingQuiz({ ...editingQuiz, hasPreQuizSurvey: e.target.checked })}
                  className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                />
                <span className="text-[#b87333]">Enable Pre-Quiz Survey (Has {editingQuiz.preQuizSurveyQuestions?.length || 0} questions)</span>
              </label>
              {editingQuiz.hasPreQuizSurvey && (
                <textarea
                  placeholder={`Paste survey questions here...\nFormat:\n### 1. Survey Question Text?\n\nA) Option 1\nB) Option 2`}
                  className="w-full h-32 border border-stone-300 p-2 font-mono text-xs focus:ring-1 focus:ring-[#b87333] outline-none mt-2"
                  value={editingQuizPreQuizSurveyRaw}
                  onChange={(e) => setEditingQuizPreQuizSurveyRaw(e.target.value)}
                />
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
                        const isCorrect = isCorrectAnswer(studentAns, q.correctAnswer);
                        const hasAns = !!studentAns;

                        return (
                          <div key={qIndex} className="flex justify-between items-center py-1.5 font-sans">
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-stone-500 font-bold">Q{qIndex + 1}:</span>
                              <span className="text-stone-700 italic whitespace-pre-wrap">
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
                          if (isCorrectAnswer(parsed[idx], q.correctAnswer)) {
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
            <div className="bg-white border border-stone-200 p-4 rounded-sm flex flex-col">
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
              <div className="space-y-1.5 pr-1">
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
                        <span className="text-xs font-serif italic whitespace-pre-wrap">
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

                {/* Optional Image Attachment */}
                <div className="pt-1">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1.5 flex items-center">
                    <ImageIcon className="w-3 h-3 mr-1" /> Attached Image (Optional)
                  </label>
                  <div className="flex space-x-2">
                    <input 
                      type="url"
                      value={currentQ.imageUrl || ''} 
                      onChange={(e) => {
                        if (!editingQuiz) return;
                        const updatedQs = [...editingQuiz.questions];
                        updatedQs[editingQuizSelectIndex] = {
                          ...updatedQs[editingQuizSelectIndex],
                          imageUrl: e.target.value
                        };
                        setEditingQuiz({ ...editingQuiz, questions: updatedQs });
                      }}
                      className="flex-1 px-3 py-2 border border-stone-300 text-sm focus:outline-none focus:ring-1 focus:ring-[#b87333] rounded-xs"
                      placeholder="Image URL (https://...) or click Upload"
                    />
                    <label className="flex items-center justify-center bg-stone-100 hover:bg-stone-200 border border-stone-300 px-3 py-2 text-xs font-bold uppercase tracking-widest cursor-pointer rounded-xs transition-colors">
                      <Upload className="w-4 h-4 mr-1" /> Upload
                      <input 
                        type="file" 
                        accept="image/*"
                        className="hidden" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const img = new window.Image();
                            img.onload = () => {
                              const canvas = document.createElement('canvas');
                              let width = img.width;
                              let height = img.height;
                              
                              const MAX_SIZE = 800;
                              if (width > height) {
                                if (width > MAX_SIZE) {
                                  height = Math.round((height * MAX_SIZE) / width);
                                  width = MAX_SIZE;
                                }
                              } else {
                                if (height > MAX_SIZE) {
                                  width = Math.round((width * MAX_SIZE) / height);
                                  height = MAX_SIZE;
                                }
                              }
                              
                              canvas.width = width;
                              canvas.height = height;
                              const ctx = canvas.getContext('2d');
                              if (!ctx) return;
                              
                              ctx.drawImage(img, 0, 0, width, height);
                              
                              // Compress to JPEG with 0.6 quality to drastically reduce size
                              const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6);
                              
                              // Ensure it stays under 200KB (~270,000 chars) to prevent Firestore 1MB document limit
                              if (compressedBase64.length > 270000) {
                                alert("Image is too complex/large even after compression. Please choose a smaller image.");
                                return;
                              }

                              if (!editingQuiz) return;
                              const updatedQs = [...editingQuiz.questions];
                              updatedQs[editingQuizSelectIndex] = {
                                ...updatedQs[editingQuizSelectIndex],
                                imageUrl: compressedBase64
                              };
                              setEditingQuiz({ ...editingQuiz, questions: updatedQs });
                            };
                            img.src = event.target?.result as string;
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                  </div>
                  {currentQ.imageUrl && (
                    <div className="mt-2 relative inline-block">
                      <img src={currentQ.imageUrl} alt="Attached" className="h-24 w-auto object-contain border border-stone-200 rounded-xs" />
                      <button 
                        onClick={() => {
                          if (!editingQuiz) return;
                          const updatedQs = [...editingQuiz.questions];
                          updatedQs[editingQuizSelectIndex] = {
                            ...updatedQs[editingQuizSelectIndex],
                            imageUrl: ''
                          };
                          setEditingQuiz({ ...editingQuiz, questions: updatedQs });
                        }}
                        className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 hover:bg-rose-600 transition-colors shadow-sm"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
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

                {/* Explanation Section */}
                <div className="pt-4 border-t border-stone-100 mt-4">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1">Question Explanation (Optional)</label>
                  <p className="text-[11px] text-stone-500 leading-normal mb-2">
                    Provide a brief explanation of why this answer is correct. This will be shown to students after they complete the quiz.
                  </p>
                  <input 
                    type="text" 
                    value={currentQ.explanation || ''} 
                    onChange={(e) => handleEditExplanation(e.target.value)}
                    className="w-full border border-stone-300 px-3 py-2 text-sm focus:ring-1 focus:ring-[#b87333] outline-none rounded-sm"
                    placeholder="e.g. Genesis 1:1 reveals that God created the heavens and the earth."
                  />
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
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#5a5a40] mb-1">Allowed Registration Numbers (Comma Separated, Optional)</label>
              <input 
                type="text" 
                placeholder="E.g. 728537, 359093"
                value={newQuizAllowedRegistrationNumbers} 
                onChange={(e) => setNewQuizAllowedRegistrationNumbers(e.target.value)}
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

              {!newQuizIsOffline && (
                <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={newQuizHideMarksFromStudents} 
                    onChange={(e) => setNewQuizHideMarksFromStudents(e.target.checked)}
                    className="rounded border-stone-300 text-rose-600 focus:ring-rose-600"
                  />
                  <span className="text-rose-700 font-bold">Hide Marks from Students</span>
                </label>
              )}
            </div>

            <div className="mt-3 pt-3 border-t border-stone-100">
              <label className="flex items-center space-x-2 text-stone-700 text-sm font-semibold cursor-pointer select-none mb-2">
                <input 
                  type="checkbox" 
                  checked={newQuizHasPreQuizSurvey} 
                  onChange={(e) => setNewQuizHasPreQuizSurvey(e.target.checked)}
                  className="rounded border-stone-300 text-[#b87333] focus:ring-[#b87333]"
                />
                <span className="text-[#b87333]">Enable Pre-Quiz Survey</span>
              </label>
              {newQuizHasPreQuizSurvey && (
                <textarea
                  placeholder={`Paste survey questions here...\nFormat:\n### 1. Survey Question Text?\n\nA) Option 1\nB) Option 2`}
                  className="w-full h-32 border border-stone-300 p-2 font-mono text-xs focus:ring-1 focus:ring-[#b87333] outline-none"
                  value={newQuizPreQuizSurveyRaw}
                  onChange={(e) => setNewQuizPreQuizSurveyRaw(e.target.value)}
                />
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
            placeholder="Paste answer key here. Format: 1-A: Optional explanation text (or 1-A - explanation)"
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

      {currentUser?.role === 'admin' && isPocketBaseEnabled() && !pbAdminConnected && (
        <div className="bg-[#fcfaf7] border border-[#b87333]/35 p-5 rounded-sm space-y-3">
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#b87333] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#1a1a1a]">
                Admin PocketBase Sign-In (One-Time Per Device)
              </h3>
              <p className="text-xs text-[#5a5a40] mt-1 leading-relaxed">
                Students can take quizzes right now without signing in. Sign in once with your PocketBase admin account below to view Exam Takers / Login Logs, Leaderboards, and Answer Keys on this device.
              </p>
            </div>
          </div>
          {pbAuthError && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 font-mono">
              {pbAuthError}
            </div>
          )}
          <form onSubmit={handlePocketBaseAdminSignIn} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="email"
              required
              value={pbEmail}
              onChange={(e) => setPbEmail(e.target.value)}
              placeholder="PocketBase admin email"
              className="px-3 py-2 bg-white border border-stone-200 text-xs font-mono focus:outline-none focus:border-[#b87333]"
            />
            <input
              type="password"
              required
              value={pbPassword}
              onChange={(e) => setPbPassword(e.target.value)}
              placeholder="PocketBase admin password"
              className="px-3 py-2 bg-white border border-stone-200 text-xs font-mono focus:outline-none focus:border-[#b87333]"
            />
            <button
              type="submit"
              disabled={pbAuthLoading}
              className="px-4 py-2 bg-[#b87333] hover:bg-[#9c612a] text-white text-[10.5px] font-bold uppercase tracking-widest transition-colors disabled:opacity-50 cursor-pointer"
            >
              {pbAuthLoading ? 'Signing In...' : 'Sign In & Remember'}
            </button>
          </form>
        </div>
      )}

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
                {quiz.isPaused && (
                  <span className="flex items-center font-bold px-1.5 py-0.5 rounded-sm bg-amber-100 text-amber-800 animate-pulse">
                    <Pause className="w-2.5 h-2.5 mr-0.5 text-amber-600" /> PAUSED
                  </span>
                )}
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
                    onClick={() => handleTogglePauseQuiz(quiz)} 
                    className="flex items-center text-stone-700 hover:text-[#b87333] transition-colors text-[10px] uppercase tracking-widest font-bold px-2.5 py-1.5 bg-white border border-stone-200 hover:border-[#b87333]/30 rounded-sm shadow-xs"
                    title={quiz.isPaused ? "Resume Quiz access" : "Pause Quiz access"}
                  >
                    {quiz.isPaused ? (
                      <>
                        <Play className="w-3 h-3 mr-1 text-emerald-600 animate-pulse" /> Resume
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3 mr-1 text-rose-600" /> Pause
                      </>
                    )}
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

      {/* Admin Override Attempt Modal */}
      {adminEditingAttempt && (viewingLogsForQuiz || adminLeaderboardQuiz || activeQuiz) && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs z-[70] flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease_out]">
          <div className="bg-[#fcfaf7] border border-[#b87333]/30 text-left max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl rounded-sm p-6 animate-[scaleIn_0.2s_ease_out]">
            <div className="flex items-center justify-between border-b border-[#b87333]/20 pb-4 mb-4">
              <h3 className="font-serif italic font-bold text-xl text-[#1a1a1a]">
                Override Options for {adminEditingAttempt.studentName}
              </h3>
              <button onClick={() => setAdminEditingAttempt(null)} className="text-stone-500 hover:text-stone-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Direct Score Override (Quick Restore) */}
            <div className="mb-5 p-4 bg-amber-50/70 border border-[#b87333]/30 rounded-sm">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex-1">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-[#8a5626] mb-1">
                    Direct Manual Score Override (Optional)
                  </label>
                  <p className="text-xs text-stone-600 mb-2">
                    Enter a score directly (e.g. <span className="font-mono font-bold">16</span> out of {(viewingLogsForQuiz || adminLeaderboardQuiz || activeQuiz)?.questions?.length || 0}) to restore or set the final mark without selecting each question below. Leave blank to grade from selected options.
                  </p>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={0}
                      max={(viewingLogsForQuiz || adminLeaderboardQuiz || activeQuiz)?.questions?.length || 100}
                      step="1"
                      value={adminEditingManualScore}
                      onChange={(e) => {
                        setAdminEditingManualScore(e.target.value);
                        if (e.target.value.trim() !== '') {
                          setAdminEditingMarkCompleted(true);
                        }
                      }}
                      placeholder="Auto"
                      className="w-28 px-3 py-1.5 text-sm font-mono font-bold bg-white border border-stone-300 rounded-sm focus:outline-none focus:border-[#b87333]"
                    />
                    <span className="text-xs font-mono font-bold text-stone-500">
                      / {(viewingLogsForQuiz || adminLeaderboardQuiz || activeQuiz)?.questions?.length || 0}
                    </span>
                    {adminEditingManualScore.trim() !== '' && (
                      <button
                        type="button"
                        onClick={() => setAdminEditingManualScore('')}
                        className="text-[10px] font-bold uppercase tracking-wider text-stone-500 hover:text-rose-600 underline cursor-pointer"
                      >
                        Clear Override
                      </button>
                    )}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-bold text-stone-700 cursor-pointer select-none bg-white px-3 py-2 border border-stone-200 rounded-sm">
                  <input
                    type="checkbox"
                    checked={adminEditingManualScore.trim() !== '' ? true : adminEditingMarkCompleted}
                    disabled={adminEditingManualScore.trim() !== ''}
                    onChange={(e) => setAdminEditingMarkCompleted(e.target.checked)}
                    className="accent-[#b87333]"
                  />
                  <span>Mark Exam as Submitted</span>
                </label>
              </div>
            </div>

            <div className="space-y-4">
              {(viewingLogsForQuiz || adminLeaderboardQuiz || activeQuiz)?.questions?.map((q, idx) => (
                <div key={idx} className="p-4 bg-white border border-stone-200 rounded-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-serif text-sm font-bold text-stone-800">Q{idx + 1}. {q.questionText}</p>
                    <button
                      onClick={() => {
                        const newAnswers = { ...adminEditingAnswers };
                        delete newAnswers[idx];
                        setAdminEditingAnswers(newAnswers);
                      }}
                      className="text-[9px] font-bold uppercase tracking-widest text-stone-500 hover:text-rose-600 border border-transparent hover:border-rose-200 px-2 py-1 rounded-sm transition-colors cursor-pointer"
                    >
                      Clear Answer
                    </button>
                  </div>
                  {q.imageUrl && (
                    <div className="mb-2">
                      <img src={q.imageUrl} alt={`Question ${idx + 1}`} className="max-h-24 object-contain border border-stone-200 rounded-sm" />
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-2">
                    {['A', 'B', 'C', 'D'].map((optKey) => {
                      const optVal = q.options ? q.options[optKey] : undefined;
                      if (!optVal) return null;
                      return (
                        <label key={optKey} className={`flex items-center space-x-2 p-2 border rounded-sm cursor-pointer transition-colors ${adminEditingAnswers[idx] === optKey ? 'bg-[#b87333]/10 border-[#b87333]' : 'bg-stone-50 border-transparent hover:bg-stone-100'}`}>
                          <input
                            type="radio"
                            name={`override-q-${idx}`}
                            value={optKey}
                            checked={adminEditingAnswers[idx] === optKey}
                            onChange={() => setAdminEditingAnswers({ ...adminEditingAnswers, [idx]: optKey })}
                            className="text-[#b87333] focus:ring-[#b87333] accent-[#b87333]"
                          />
                          <span className="font-bold text-stone-500 w-4">{optKey}.</span>
                          <span className="text-sm font-sans">{optVal}</span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="text-[10px] mt-2 font-mono text-emerald-700">Correct Answer: {q.correctAnswer}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => setAdminEditingAttempt(null)}
                className="px-5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold uppercase tracking-widest transition-colors duration-200 rounded-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEditAttempt}
                disabled={loadingQuizLogs}
                className="px-5 py-2.5 bg-[#1a1a1a] hover:bg-[#b87333] text-white text-xs font-bold uppercase tracking-widest transition-colors duration-200 rounded-sm cursor-pointer disabled:opacity-50"
              >
                {loadingQuizLogs ? 'Saving...' : 'Save Override'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Quiz Paused Message Modal */}
      {pausedQuizMessage && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs z-[60] flex items-center justify-center p-4 animate-[fadeIn_0.2s_ease_out]">
          <div className="bg-[#fcfaf7] border border-[#b87333]/30 text-left max-w-md w-full shadow-2xl rounded-sm p-6 animate-[scaleIn_0.2s_ease_out]">
            <div className="flex items-center space-x-3 text-[#b87333] mb-4">
              <div className="p-2 bg-[#b87333]/10 rounded-full">
                <Pause className="h-6 w-6 animate-pulse" />
              </div>
              <h3 className="font-serif italic font-bold text-lg text-[#1a1a1a]">Exam Paused / தேர்வு இடைநிறுத்தப்பட்டது</h3>
            </div>
            
            <p className="text-sm text-stone-700 leading-relaxed bg-white border border-[#b87333]/10 p-4 rounded-xs font-serif italic text-center whitespace-pre-wrap">
              {pausedQuizMessage}
            </p>
            
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setPausedQuizMessage(null)}
                className="w-full sm:w-auto px-5 py-2.5 bg-[#1a1a1a] hover:bg-[#b87333] text-white text-xs font-bold uppercase tracking-widest transition-colors duration-200 rounded-sm cursor-pointer text-center"
              >
                Understood / சரி
              </button>
            </div>
          </div>
        </div>
      )}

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
                {viewingLogsForQuiz.hasPreQuizSurvey && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          const qs = viewingLogsForQuiz.preQuizSurveyQuestions || [];
                          const lines = quizLogs.map(a => {
                            const ansStr = qs.map((q, i) => `Q${i + 1}-${a.surveyAnswers?.[q.id] || 'N'}`).join(' ');
                            return `${a.studentName || 'Unknown'}\t${a.registrationNumber}\t${ansStr}`;
                          });
                          const header = "Name\tReg No\tAnswers\n";
                          const blob = new Blob([header + lines.join('\n')], { type: 'text/plain;charset=utf-8' });
                          const url = URL.createObjectURL(blob);
                          const link = document.createElement('a');
                          link.style.display = 'none';
                          link.href = url;
                          link.download = `Survey_${viewingLogsForQuiz.id}.txt`;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                          setTimeout(() => URL.revokeObjectURL(url), 100);
                        } catch (err) {
                          console.error("Error downloading survey txt", err);
                        }
                      }}
                      className="text-[10px] font-bold uppercase tracking-widest text-[#b87333] hover:text-[#8a5626] transition-colors cursor-pointer border border-[#b87333]/20 px-3 py-1.5 bg-[#b87333]/5 rounded-sm"
                    >
                      Download Survey (TXT)
                    </button>
                  </div>
                )}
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
                  {isPocketBaseEnabled() && !pbAdminConnected ? (
                    <div className="bg-[#fcfaf7] border border-[#b87333]/40 p-6 rounded-sm space-y-4">
                      <div className="flex items-start gap-3">
                        <Lock className="w-5 h-5 text-[#b87333] shrink-0 mt-0.5" />
                        <div>
                          <h3 className="text-xs font-bold uppercase tracking-widest text-[#1a1a1a]">
                            PocketBase Admin Sign-In Required to View Exam Logs
                          </h3>
                          <p className="text-xs text-[#5a5a40] mt-1 leading-relaxed">
                            Student exam logs are locked to administrators on your PocketBase server. Sign in once on this device below to load all Exam Takers / Login Logs automatically.
                          </p>
                        </div>
                      </div>
                      {pbAuthError && (
                        <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 font-mono">
                          {pbAuthError}
                        </div>
                      )}
                      <form onSubmit={handlePocketBaseAdminSignIn} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="email"
                          required
                          value={pbEmail}
                          onChange={(e) => setPbEmail(e.target.value)}
                          placeholder="PocketBase admin email"
                          className="px-3 py-2 bg-white border border-stone-200 text-xs font-mono focus:outline-none focus:border-[#b87333]"
                        />
                        <input
                          type="password"
                          required
                          value={pbPassword}
                          onChange={(e) => setPbPassword(e.target.value)}
                          placeholder="PocketBase admin password"
                          className="px-3 py-2 bg-white border border-stone-200 text-xs font-mono focus:outline-none focus:border-[#b87333]"
                        />
                        <button
                          type="submit"
                          disabled={pbAuthLoading}
                          className="px-4 py-2 bg-[#b87333] hover:bg-[#9c612a] text-white text-[10.5px] font-bold uppercase tracking-widest transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {pbAuthLoading ? 'Signing In...' : 'Sign In & Load Logs'}
                        </button>
                      </form>
                    </div>
                  ) : (
                    <>
                  {!loadingQuizLogs && quizLogs.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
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
                      <div className="bg-stone-100 border border-stone-200 p-3 rounded-sm flex flex-col items-center justify-center gap-1.5">
                        <button 
                          onClick={() => loadQuizLogs(viewingLogsForQuiz)}
                          className="flex items-center justify-center gap-1.5 text-stone-600 hover:text-[#b87333] transition-colors cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span className="text-[9px] uppercase font-bold tracking-wider">Refresh</span>
                        </button>
                        {isPocketBaseEnabled() && (
                          <button
                            type="button"
                            onClick={handleCheckFirebaseBackupLogs}
                            disabled={checkingFirebaseLogs}
                            className="text-[8.5px] uppercase font-bold tracking-wider text-[#b87333] hover:underline disabled:opacity-50 cursor-pointer"
                          >
                            {checkingFirebaseLogs ? 'Checking Backup...' : 'Check Firebase Backup'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {firebaseBackupNote && (
                    <div className="mb-4 px-3 py-2 bg-[#fcfaf7] border border-[#b87333]/30 text-xs text-[#5a5a40] font-mono">
                      {firebaseBackupNote}
                    </div>
                  )}

                  {quizLogsError && (
                    <div className="mb-4 p-4 bg-rose-50 border border-rose-200 rounded-sm text-xs text-rose-800 flex items-center justify-between gap-3">
                      <span className="font-mono break-words">Could not load exam logs: {quizLogsError}</span>
                      <button
                        type="button"
                        onClick={() => loadQuizLogs(viewingLogsForQuiz)}
                        className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-[10px] font-bold uppercase tracking-widest rounded-sm shrink-0 cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {loadingQuizLogs ? (
                    <div className="text-center py-10 text-stone-500 text-sm">
                      <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-[#b87333]" />
                      Loading logs from database...
                    </div>
                  ) : quizLogs.length === 0 ? (
                    <div className="text-center py-12 border border-dashed border-stone-200 rounded-sm space-y-4">
                      <div>
                        <Database className="h-8 w-8 text-stone-300 mx-auto mb-2" />
                        <p className="text-sm text-stone-500 font-mono">No students have started this exam yet.</p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => loadQuizLogs(viewingLogsForQuiz)}
                          className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-bold uppercase tracking-widest rounded-sm cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <RefreshCw className="h-3 w-3" /> Refresh
                        </button>
                        {isPocketBaseEnabled() && (
                          <button
                            type="button"
                            onClick={handleCheckFirebaseBackupLogs}
                            disabled={checkingFirebaseLogs}
                            className="px-3 py-1.5 bg-[#fcfaf7] hover:bg-[#b87333]/10 text-[#b87333] border border-[#b87333]/40 text-[10px] font-bold uppercase tracking-widest rounded-sm cursor-pointer disabled:opacity-50"
                          >
                            {checkingFirebaseLogs ? 'Checking Firebase Backup...' : 'Check Firebase Backup'}
                          </button>
                        )}
                      </div>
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

                            // Calculate correct answers count out of total (respecting manual score override)
                            const correctCount = viewingLogsForQuiz ? getDynamicScore(log, viewingLogsForQuiz) : (log.score || 0);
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
                                        onClick={() => handleStartEditAttempt(log)}
                                        className="inline-flex items-center text-[9px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 hover:bg-amber-700 hover:text-white border border-amber-200 px-2 py-1 rounded-sm transition-all shadow-xs cursor-pointer"
                                        title="Manually override student answers"
                                      >
                                        Override Options
                                      </button>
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
                                    <>
                                      <button
                                        onClick={() => handleStartEditAttempt(log)}
                                        className="inline-flex items-center text-[9px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 hover:bg-amber-700 hover:text-white border border-amber-200 px-2 py-1 rounded-sm transition-all shadow-xs cursor-pointer"
                                        title="Manually override student answers"
                                      >
                                        Override Options
                                      </button>
                                      <button
                                        onClick={() => handleForceSubmitAttempt(log)}
                                        className="inline-flex items-center text-[9px] font-bold uppercase tracking-wider text-stone-700 bg-stone-50 hover:bg-stone-700 hover:text-white border border-stone-200 px-2 py-1 rounded-sm transition-all shadow-xs cursor-pointer"
                                        title="Force submit active attempt"
                                      >
                                        Force Submit
                                      </button>
                                    </>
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
                              const isCorrect = isCorrectAnswer(studentAns, q.correctAnswer);
                              const hasAns = !!studentAns;

                              return (
                                <div key={qIndex} className="flex justify-between items-center py-1.5 font-sans">
                                  <div className="flex items-center space-x-2">
                                    <span className="font-mono text-stone-500 font-bold">Q{qIndex + 1}:</span>
                                    <span className="text-stone-700 italic text-[11px] whitespace-pre-wrap flex items-center">
                                      {q.questionText}
                                      {q.imageUrl && <ImageIcon className="w-3 h-3 ml-1 text-stone-400" />}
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
                                if (isCorrectAnswer(parsed[idx], q.correctAnswer)) {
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
                                if (isCorrectAnswer(parsed[idx], q.correctAnswer)) {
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
