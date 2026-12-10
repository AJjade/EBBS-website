/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'student' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  name: string;
  createdAt: any;
  maxScoreOverride?: number; // Firestore Timestamp or Date ISO string
}

export interface Post {
  id: string;
  title: string;
  bibleBook: string;
  bibleChapter: number;
  content: string; // HTML-rich editor text or Markdown
  contentTamil?: string;
  outlineKids?: string;
  outlineKidsTamil?: string;
  tags: string[];
  authorId: string;
  createdAt: any;
  updatedAt: any;
}

export interface Resource {
  id: string;
  title: string;
  type: 'youtube' | 'local_image' | 'local_video' | 'document';
  url: string; // YouTube URL/ID or media URL
  description: string;
  createdAt: any;
}

export interface QuizResult {
  id: string; // registrationNumber
  registrationNumber: string;
  studentName: string;
  quizTitle: string;
  score: number;
  totalMarks: number;
  remarks: string; // Can be used to store group 'A' or 'B'
  answers: string[];
  answersOverride?: Record<number, string>;
  createdAt: any;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'info' | 'test_date' | 'holiday' | 'urgent';
  eventDate?: any; // Optional event timestamp/date
  createdAt: any;
}

export interface TomorrowExamResult {
  id: string; // e.g. "student_reg"
  registrationNumber: string;
  studentName: string;
  answers: Record<string, string>; // e.g. {"1": "A", "2": "C"}
  score: number; // calculated marks using +5/-2
  percentage: number; // calculated percentage
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  previousScore?: number; // admin-supplied past marks
  answersOverride?: Record<string, string>; // admin-supplied override options
  createdAt: any;
}

export interface PreQuizSurveyQuestion {
  id: string;
  question: string;
  options: Record<string, string>;
}

export interface QuizDefinition {
  id: string; // The quiz ID, e.g. 'revelation-tamil'
  title: string; // E.g. 'வெளிப்படுத்தின விசேஷம் – 100 கடினமான வினா விடைகள்'
  durationMinutes: number; // E.g. 120
  questions: {
    questionText: string;
    questionText_ml?: string; // Malayalam translation
    imageUrl?: string; // Image attachment for the question
    options: Record<string, string>; // e.g. { A: 'மோசேக்கு', B: 'யோவானுக்கு', C: ... }
    options_ml?: Record<string, string>; // Malayalam options translation
    correctAnswer: string; // e.g. 'B'
    explanation?: string;
  }[];
  createdAt: any;
  status?: 'active' | 'stopped';
  showSeconds?: boolean;
  showDurationInPortal?: boolean;
  showTimer?: boolean;
  showTimerHrs?: boolean;
  showTimerMins?: boolean;
  showTimerSecs?: boolean;
  hasNoTimeLimit?: boolean;
  studentOverrides?: Record<string, { hasNoTimeLimit: boolean; durationMinutes?: number; canAccessAfterStop?: boolean; language?: 'default' | 'ml' }>;
  isOffline?: boolean;
  resultsReleased?: boolean;
  hasPreQuizSurvey?: boolean;
  preQuizSurveyQuestions?: PreQuizSurveyQuestion[];
  allowedRegistrationNumbers?: string[];
  isPaused?: boolean;
  pauseMessage?: string;
  hideMarksFromStudents?: boolean;
}

export interface QuizBannerSettings {
  enabled: boolean;
  titleEn: string;
  titleTa: string;
  whatsappNumber?: string;
  whatsappEnabled?: boolean;
  whatsappMessage?: string;
}

export interface QuizAttempt {
  id: string; // e.g. "revelation-tamil_student-reg"
  quizId: string;
  registrationNumber: string;
  studentName?: string;
  startTime: number; // Client timestamp or Date.now() when started
  remainingSeconds: number; // We update this every 10 seconds or when moving to next question
  answers: Record<number, string>; // Maps question index to selected answer option ('A', 'B', 'C', 'D')
  isCompleted: boolean;
  score?: number; // Calculated only when completed
  manualScoreOverride?: number; // Optional admin-entered score override
  totalMarks?: number;
  lastUpdatedAt: any; // Firestore server timestamp or local Date.now()
  surveyAnswers?: Record<string, string>; // Question ID -> option key
  surveyCompleted?: boolean;
  answerKeys?: Record<number, string>; // Transient post-submission answer keys from server
  explanations?: Record<number, string>; // Transient post-submission explanations from server
}

export interface HelplineRequest {
  id: string; // unique ID
  enteredName: string;
  enteredPhone: string;
  enteredEmail?: string;
  group: 'A' | 'B';
  matchedId?: number | null;
  matchedName?: string | null;
  otpCode?: string;
  isVerified: boolean;
  createdAt: any;
}

export interface OfflineTestSet {
  id: string;
  testType?: 'mcq' | 'written' | 'pregraded_written';
  title: string;
  maxScoreOverride?: number;
  sheetUrl?: string;
  questions: {
    qNum?: number;
    text: string;
    options?: {
      A: string;
      B: string;
      C: string;
      D: string;
    };
    correctAnswer: string;
    explanation?: string;
  }[];
  createdAt: any;
}

export interface OfflineStudentResult {
  id: string; // e.g., "testSetId_regNumber"
  testSetId: string;
  registrationNumber: string;
  name: string;
  internals: Record<string, number>;
  internalsMax?: Record<string, number>;
  answers: Record<string, string>;
  correctAnswers?: Record<string, string>;
  answerStatuses?: Record<string, string>; // "1": "A", "2": "B", ...
  offlineScore: number;
  totalScore: number;
  createdAt?: any;
  titleOverride?: string;
  maxScoreOverride?: number;
}

export interface ConsolidatedGrade {
  id: string; // e.g. reg number or auto-generated
  name: string;
  registrationNumber: string;
  quiz1Mark?: number; // legacy
  quiz2Mark?: number; // legacy
  offlineExamMark?: number; // legacy
  group?: 'A' | 'B' | string;
  createdAt?: any;
  // New dynamic properties for CSV upload
  offlineQuizId?: string;
  internals?: Record<string, number>; // e.g. { "Internal 1": 50, "Internal 2": 49 }
  internalsMax?: Record<string, number>;
  offlineAnswers?: Record<string, string>;
  correctAnswers?: Record<string, string>;
  answerStatuses?: Record<string, string>; // e.g. { "Q1": "A", "Q2": "B" }
  offlineScore?: number;
  totalScore?: number;
}

export function isCorrectAnswer(studentAns: any, correctAnswerStr: any): boolean {
  if (studentAns === undefined || studentAns === null || correctAnswerStr === undefined || correctAnswerStr === null) {
    return false;
  }
  
  const studentClean = String(studentAns).trim().toUpperCase();
  const correctClean = String(correctAnswerStr).trim().toUpperCase();
  
  if (studentClean === correctClean) return true;
  if (studentClean === 'BLANK' || studentClean === 'N' || studentClean === '' || studentClean === '—') return false;
  
  // Split correct answers by standard separators: slash /, comma ,, semicolon ;, vertical bar |, dash -, "OR", or whitespace
  const accepted = correctClean
    .split(/[\s,;\-/|]+|or/gi)
    .map(s => s.trim())
    .filter(s => s.length > 0);
    
  if (accepted.includes(studentClean)) return true;
  
  // Also check character-by-character if they wrote multi-letters like "AB" or "ABC" (without separators)
  // but only if correctClean contains only valid options (A, B, C, D)
  if (/^[A-D]+$/.test(correctClean) && correctClean.length > 1) {
    return correctClean.split('').includes(studentClean);
  }
  
  return false;
}




export function isCorrectWrittenAnswer(studentAns: any, correctAnswerStr: any): boolean {
  if (studentAns === undefined || studentAns === null || correctAnswerStr === undefined || correctAnswerStr === null) {
    return false;
  }
  
  const studentClean = String(studentAns).trim().replace(/\s+/g, ' ').toLowerCase();
  const correctRaw = String(correctAnswerStr).trim();
  
  if (studentClean === 'blank' || studentClean === 'n' || studentClean === '' || studentClean === '—' || studentClean.startsWith('—')) return false;
  
  const accepted = correctRaw
    .split('|')
    .map(s => s.trim().replace(/\s+/g, ' ').toLowerCase())
    .filter(s => s.length > 0);
    
  return accepted.includes(studentClean);
}
