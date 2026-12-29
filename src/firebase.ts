/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { 
  initializeFirestore,
  getFirestore, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  query, 
  orderBy, 
  limit, 
  getDocFromServer,
  getDocsFromServer,
  Timestamp,
  where,
  serverTimestamp
} from 'firebase/firestore';
import { Post, Resource, QuizResult, Announcement, UserProfile, TomorrowExamResult, QuizDefinition, QuizAttempt, QuizBannerSettings, HelplineRequest, ConsolidatedGrade, OfflineTestSet, OfflineStudentResult } from './types';
import { TORAH_SEED_POSTS } from './data/torahNotes';
import { STUDENTS_A, STUDENTS_B, AK_A, AK_B } from './data/quizData';
import { REVELATION_QUIZ } from './data/revelationQuiz';
import {
  isPocketBaseEnabled,
  isPocketBaseAdminAuthenticated,
  isPocketBaseOutageError,
  isPocketBaseInOutageCooldown,
  markPocketBaseOutage,
  exportExamsAndGradesFromPocketBase,
  ExamGradeSyncReport,
  CollectionSyncCount,
  getPocketBaseAnnouncements,
  getPocketBasePosts,
  getPocketBaseResources,
  getPocketBaseQuizBannerSettings,
  savePocketBasePost,
  deletePocketBasePost,
  savePocketBaseResource,
  deletePocketBaseResource,
  savePocketBaseAnnouncement,
  deletePocketBaseAnnouncement,
  savePocketBaseQuizBannerSettings,
  fetchPocketBasePublicQuizzes,
  fetchPocketBasePublicQuiz,
  fetchPocketBaseStudentResults,
  getCachedPocketBaseStudentOfflineTestSets,
  fetchPocketBaseQuizAttemptViaHook,
  savePocketBaseQuizAttemptViaHook,
  submitPocketBaseHelplineViaHook,
  getPocketBaseTomorrowAnswerKey,
  savePocketBaseTomorrowAnswerKey,
  getPocketBaseAdminQuizDefinitions,
  getPocketBaseAdminQuizDefinition,
  savePocketBaseQuizDefinition,
  deletePocketBaseQuizDefinition,
  getPocketBaseAdminOfflineTestSets,
  savePocketBaseOfflineTestSet,
  deletePocketBaseOfflineTestSet,
  getPocketBaseAdminOfflineStudentResults,
  getPocketBaseAdminOfflineStudentResultsByStudent,
  savePocketBaseOfflineStudentResult,
  updatePocketBaseOfflineStudentResult,
  deletePocketBaseOfflineStudentResult,
  getPocketBaseAdminQuizAttempts,
  getPocketBaseAdminQuizAttempt,
  getPocketBaseAdminQuizAttemptsByStudent,
  savePocketBaseAdminQuizAttempt,
  updatePocketBaseAdminQuizAttempt,
  deletePocketBaseAdminQuizAttempt,
  getPocketBaseAdminQuizResults,
  getPocketBaseAdminQuizResultByReg,
  savePocketBaseQuizResult,
  deletePocketBaseQuizResult,
  getPocketBaseAdminTomorrowExamResults,
  getPocketBaseAdminTomorrowExamResultByReg,
  savePocketBaseTomorrowExamResult,
  deletePocketBaseTomorrowExamResult,
  getPocketBaseAdminConsolidatedGrades,
  getPocketBaseAdminConsolidatedGradesByStudent,
  savePocketBaseConsolidatedGrade,
  deletePocketBaseConsolidatedGrade,
  getPocketBaseAdminHelplineRequests,
  savePocketBaseAdminHelplineRequest,
} from './pocketbase';

function shouldTryPocketBase(): boolean {
  return isPocketBaseEnabled() && !isPocketBaseInOutageCooldown();
}

function shouldFailoverToFirebase(actionLabel: string, err: any): boolean {
  if (isPocketBaseOutageError(err)) {
    markPocketBaseOutage();
    console.warn(`PocketBase unreachable during ${actionLabel}; failing over to Firebase backup.`, err);
    return true;
  }
  return false;
}

function canMirrorToFirestore(): boolean {
  if (!db) return false;
  if (typeof localStorage !== 'undefined' && localStorage.getItem('bible_study_force_simulation') === 'true') {
    return false;
  }
  return true;
}

function mirrorToFirestoreBestEffort(label: string, writer: () => Promise<void>): void {
  if (!canMirrorToFirestore()) return;
  void writer().catch((err) => {
    console.warn(`Background Firebase backup mirror skipped (${label}):`, err?.message || err);
  });
}

function mirrorToPocketBaseBestEffort(label: string, writer: () => Promise<void>): void {
  if (!isPocketBaseEnabled() || !isPocketBaseAdminAuthenticated() || isPocketBaseInOutageCooldown()) return;
  void writer().catch((err) => {
    console.warn(`Background PocketBase mirror skipped (${label}):`, err?.message || err);
  });
}

// Operation Types defined by specs
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let firebaseApp: any = null;
let db: any = null;
let auth: any = null;
let useSimulation = true;
let connectionValidated = false;
let connectionPromise: Promise<boolean> | null = null;

function isConnectionError(error: any): boolean {
  if (!error) return false;
  const code = typeof error.code === 'string' ? error.code.toLowerCase() : '';
  const msg = error.message ? String(error.message) : String(error);
  const lowerMsg = msg.toLowerCase();
  return (
    code.includes('resource-exhausted') ||
    code.includes('unavailable') ||
    lowerMsg.includes('quota') ||
    lowerMsg.includes('resource_exhausted') ||
    lowerMsg.includes('resource-exhausted') ||
    lowerMsg.includes('429') ||
    lowerMsg.includes('offline') ||
    lowerMsg.includes('unavailable') ||
    lowerMsg.includes('could not reach') ||
    lowerMsg.includes('network') ||
    lowerMsg.includes('failed to connect') ||
    lowerMsg.includes('connection failed') ||
    lowerMsg.includes('fail times') ||
    lowerMsg.includes('connection-failed')
  );
}

const READ_CACHE_TTL_MS = 5 * 60 * 1000;
const firestoreReadCache = new Map<string, { data: any; expiresAt: number }>();

function getCachedRead<T>(key: string): T | null {
  const entry = firestoreReadCache.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return entry.data as T;
  }
  return null;
}

function setCachedRead<T>(key: string, data: T): void {
  firestoreReadCache.set(key, { data, expiresAt: Date.now() + READ_CACHE_TTL_MS });
}

function invalidateReadCache(key: string): void {
  firestoreReadCache.delete(key);
}

export async function ensureConnection(): Promise<boolean> {
  if (useSimulation) return false;
  if (connectionValidated) return true;
  if (!connectionPromise) {
    connectionPromise = (async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
        connectionValidated = true;
        console.log("Firestore connection validated successfully.");
        return true;
      } catch (err) {
        console.warn("Firestore connection check failed or quota exceeded. Falling back to local simulator.");
        useSimulation = true;
        return false;
      }
    })();
  }
  return connectionPromise;
}

// Attemp to load firebase-applet-config.json safely
const configFiles = (import.meta as any).glob('../firebase-applet-config.json', { eager: true });
const hasConfig = Object.keys(configFiles).length > 0;

let firebaseConfig: any = null;

if (hasConfig) {
  try {
    const configModule: any = Object.values(configFiles)[0];
    firebaseConfig = configModule.default || configModule;
  } catch (err) {
    console.warn("Failed to read firebase-applet-config.json:", err);
  }
}

// Detect environment variables (for Vercel or manual configuration)
const env = (import.meta as any).env || {};
const envApiKey = env.VITE_FIREBASE_API_KEY;
const envProjectId = env.VITE_FIREBASE_PROJECT_ID;
const envAppId = env.VITE_FIREBASE_APP_ID;

// Environmental variables override the hardcoded applet configuration file if provided
// ONLY merge if firebase-applet-config is empty or missing a projectId
if (envApiKey && envProjectId && envAppId && (!firebaseConfig || !firebaseConfig.projectId)) {
  firebaseConfig = {
    ...firebaseConfig,
    apiKey: envApiKey,
    projectId: envProjectId,
    appId: envAppId,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || `${envProjectId}.firebaseapp.com`,
    firestoreDatabaseId: env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || undefined,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || `${envProjectId}.firebasestorage.app`,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || undefined,
  };
  console.log("Firebase config loaded from environment variables successfully.");
} else if (firebaseConfig?.projectId) {
  console.log("Firebase config loaded from firebase-applet-config.json successfully.");
}

if (firebaseConfig && firebaseConfig.apiKey) {
  try {
    const finalDbId = firebaseConfig.firestoreDatabaseId || undefined;
    console.log("Initializing Firestore for project:", firebaseConfig.projectId, "with Database ID:", finalDbId || '(default)');
    firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = initializeFirestore(firebaseApp, {}, finalDbId);
    auth = getAuth(firebaseApp);
    
    // Allow forcing simulation mode to bypass sandbox/iframe Google Auth blocks
    if (localStorage.getItem('bible_study_force_simulation') === 'true') {
      useSimulation = true;
      console.log("Operating in Forced Simulation Mode by administrator preference.");
    } else {
      useSimulation = false;
      console.log("Firebase initialized successfully in Cloud Mode with DB ID:", firebaseConfig.firestoreDatabaseId || "(default)");
    }
  } catch (err) {
    console.warn("Failed to initialize Firebase SDK, falling back to Local Simulator Mode.", err);
    useSimulation = true;
  }
} else {
  console.log("No firebase-applet-config.json or matching environment variables found. Operating in Local Simulator Mode.");
}

// Global state for Simulated Auth
export interface SimulatedUserState {
  uid: string;
  email: string;
  name: string;
  role: 'student' | 'admin';
}

const SIMULATED_USER_KEY = 'bible_study_simulated_user';
const STORAGE_PREFIX = 'bible_study_local_';

// Initial dummy database for simulator (beautiful seed data)
const SEED_POSTS: Post[] = TORAH_SEED_POSTS;

const SEED_RESOURCES: Resource[] = [
  {
    id: 'res-5',
    title: 'Teaching Video: Part 2',
    description: 'Bible Study Teaching Video Part 2',
    url: 'https://www.youtube.com/embed/nnjjIt4XVcw',
    createdAt: '2026-05-26T11:40:56.564Z',
    type: 'youtube'
  },
  {
    id: 'res-4',
    type: 'youtube',
    url: 'https://www.youtube.com/embed/k8o4iHI0oLg',
    createdAt: '2026-05-26T11:40:56.564Z',
    title: 'Teaching Video: Part 1',
    description: 'Bible Study Teaching Video Part 1'
  }
];

const ENDTIME_SECRETS_LIVE_RESOURCES: Resource[] = [
  { id: 'live-JSjH4J5fEvo', title: 'Study on the book of 1 Samuel | Bro. Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/JSjH4J5fEvo', createdAt: '2026-12-28T10:00:00.000Z', type: 'youtube' },
  { id: 'live-R8kbM_6qOcc', title: 'Study on the book of 1 Samuel | Bro. Arul Judah John (Part 2)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/R8kbM_6qOcc', createdAt: '2026-12-27T10:00:00.000Z', type: 'youtube' },
  { id: 'live-pG2Pt7ph_j4', title: 'Study on the book of 1 Samuel | Bro. Arul Judah John (Part 3)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/pG2Pt7ph_j4', createdAt: '2026-12-26T10:00:00.000Z', type: 'youtube' },
  { id: 'live-F11daKhMhp4', title: 'Study on the book of 1 Samuel | Bro. Arul Judah John (Part 4)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/F11daKhMhp4', createdAt: '2026-12-25T10:00:00.000Z', type: 'youtube' },
  { id: 'live-0HzTXexh42E', title: 'Study on the book of 1 Samuel | Bro. Arul Judah John (Part 5)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/0HzTXexh42E', createdAt: '2026-12-24T10:00:00.000Z', type: 'youtube' },
  { id: 'live-ipHl2IFMkzc', title: 'Study on the book of Ezekiel | Bro. Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/ipHl2IFMkzc', createdAt: '2026-12-23T10:00:00.000Z', type: 'youtube' },
  { id: 'live-1Cd5Qc6MQ4I', title: 'Study on the book of 1 Samuel | Bro. Arul Judah John (Part 6)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/1Cd5Qc6MQ4I', createdAt: '2026-12-22T10:00:00.000Z', type: 'youtube' },
  { id: 'live-ITlkQ9czl8M', title: 'Book of Ezekiel | Bro Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/ITlkQ9czl8M', createdAt: '2026-12-21T10:00:00.000Z', type: 'youtube' },
  { id: 'live-BzwWGvUBKDI', title: '1 Samuel | Bro Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/BzwWGvUBKDI', createdAt: '2026-12-20T10:00:00.000Z', type: 'youtube' },
  { id: 'live-UcSz3urrwDc', title: 'Book of Ezekiel | Bro Arul Judah John (Part 2)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/UcSz3urrwDc', createdAt: '2026-12-19T10:00:00.000Z', type: 'youtube' },
  { id: 'live-VwpabmQWIGc', title: '1 Samuel | Bro Arul Judah John (Part 7)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/VwpabmQWIGc', createdAt: '2026-12-18T10:00:00.000Z', type: 'youtube' },
  { id: 'live-3GQpJlteWjY', title: 'Book of Ezekiel | Bro Arul Judah John (Part 3)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/3GQpJlteWjY', createdAt: '2026-12-17T10:00:00.000Z', type: 'youtube' },
  { id: 'live-NpgJkBtpZ4Q', title: '1 Samuel | Bro Arul Judah John (Part 8)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/NpgJkBtpZ4Q', createdAt: '2026-12-16T10:00:00.000Z', type: 'youtube' },
  { id: 'live-urUtryuj9Po', title: '1 Samuel | Bro Arul Judah John (Part 9)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/urUtryuj9Po', createdAt: '2026-12-15T10:00:00.000Z', type: 'youtube' },
  { id: 'live-Sl66mKggiCM', title: 'The Book of Judges | Bro Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/Sl66mKggiCM', createdAt: '2026-12-14T10:00:00.000Z', type: 'youtube' },
  { id: 'live-svWVkNNK7wA', title: 'The Book of Judges | Bro Arul Judah John (Part 2)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/svWVkNNK7wA', createdAt: '2026-12-13T10:00:00.000Z', type: 'youtube' },
  { id: 'live-c83QtOfWFBk', title: 'The Book of Judges | Bro Arul Judah John (Part 3)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/c83QtOfWFBk', createdAt: '2026-12-12T10:00:00.000Z', type: 'youtube' },
  { id: 'live-HnfQ2kNL6Gg', title: 'The Book of Judges | Bro Arul Judah John (Part 4)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/HnfQ2kNL6Gg', createdAt: '2026-12-11T10:00:00.000Z', type: 'youtube' },
  { id: 'live-06-lSozMGXo', title: 'The book of Revelation | Bro Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/06-lSozMGXo', createdAt: '2026-12-10T10:00:00.000Z', type: 'youtube' },
  { id: 'live-mkbfF3-XbUE', title: 'The book of Judges | Bro Arul Judah John (Part 5)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/mkbfF3-XbUE', createdAt: '2026-12-09T10:00:00.000Z', type: 'youtube' },
  { id: 'live-8639PmHgKmg', title: 'The book of Judges | Bro Arul Judah John (Part 6)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/8639PmHgKmg', createdAt: '2026-12-08T10:00:00.000Z', type: 'youtube' },
  { id: 'live-WjgUPvuyz38', title: 'The book of Judges | Bro Arul Judah John (Part 7)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/WjgUPvuyz38', createdAt: '2026-12-07T10:00:00.000Z', type: 'youtube' },
  { id: 'live-sHsSZQN5Wmw', title: 'The Book of Joshua | Bro Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/sHsSZQN5Wmw', createdAt: '2026-12-06T10:00:00.000Z', type: 'youtube' },
  { id: 'live-Lyxjlm6TR4o', title: 'The Book of Joshua | Bro Arul Judah John (Part 2)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/Lyxjlm6TR4o', createdAt: '2026-12-05T10:00:00.000Z', type: 'youtube' },
  { id: 'live-MpnMk94JpVA', title: 'The Book of Joshua | Bro Arul Judah John (Part 3)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/MpnMk94JpVA', createdAt: '2026-12-04T10:00:00.000Z', type: 'youtube' },
  { id: 'live-Bw1-EE1hpoI', title: 'The Book of Joshua | Bro Arul Judah John (Part 4)', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/Bw1-EE1hpoI', createdAt: '2026-12-03T10:00:00.000Z', type: 'youtube' },
  { id: 'live-fJVO2lz3Pqo', title: 'Book of Joshua | Bro Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/fJVO2lz3Pqo', createdAt: '2026-12-02T10:00:00.000Z', type: 'youtube' },
  { id: 'live-1hmn7FVFHP8', title: 'The Book of Joshua | Ep-05 | Bro Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/1hmn7FVFHP8', createdAt: '2026-12-01T10:00:00.000Z', type: 'youtube' },
  { id: 'live-r0OvjunmA1A', title: 'The Book of Joshua | Ep-04 | Bro Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/r0OvjunmA1A', createdAt: '2026-11-30T10:00:00.000Z', type: 'youtube' },
  { id: 'live-w_WARZVHJzQ', title: 'The Book of Joshua | Ep-03 | Bro Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/w_WARZVHJzQ', createdAt: '2026-11-29T10:00:00.000Z', type: 'youtube' },
  { id: 'live-Kv83PTXPLuk', title: 'The Book of Joshua | Ep-02 | Bro Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/Kv83PTXPLuk', createdAt: '2026-11-28T10:00:00.000Z', type: 'youtube' },
  { id: 'live-8KMud0rHXfw', title: 'The Book of Joshua | Ep-01 | Bro Arul Judah John', description: 'End Time Secrets Live Bible Study', url: 'https://www.youtube.com/embed/8KMud0rHXfw', createdAt: '2026-11-27T10:00:00.000Z', type: 'youtube' }
];

function extractYoutubeVideoId(rawUrl: string): string {
  const match = String(rawUrl || '').match(/(?:youtu\.be\/|\/embed\/|[?&]v=)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : String(rawUrl || '').trim();
}

function mergeWithCuratedLiveResources(items: Resource[]): Resource[] {
  const seenIds = new Set(items.map((r) => extractYoutubeVideoId(r.url)));
  const extras = ENDTIME_SECRETS_LIVE_RESOURCES.filter((r) => !seenIds.has(extractYoutubeVideoId(r.url)));
  return [...items, ...extras];
}

// Construct complete organic student records database for Firebase seeding (Groups A & B)
const SEED_RESULTS: QuizResult[] = [];

function calcScoreSpecial(answers: string[], key: string[]) {
  return answers.reduce((acc: number, ans: string, i: number) => acc + (ans === key[i] ? 1 : 0), 0);
}

Object.values(STUDENTS_A).forEach((s: any) => {
  const scoreVal = calcScoreSpecial(s.answers, AK_A);
  SEED_RESULTS.push({
    id: `A_${s.id}`,
    registrationNumber: String(s.id),
    studentName: s.name,
    quizTitle: 'May 2026 Quiz',
    score: scoreVal,
    totalMarks: 100,
    remarks: 'A',
    answers: s.answers,
    answersOverride: {},
    createdAt: '2026-05-26T12:00:00.000Z'
  });
});

Object.values(STUDENTS_B).forEach((s: any) => {
  const scoreVal = calcScoreSpecial(s.answers, AK_B);
  SEED_RESULTS.push({
    id: `B_${s.id}`,
    registrationNumber: String(s.id),
    studentName: s.name,
    quizTitle: 'May 2026 Quiz',
    score: scoreVal,
    totalMarks: 100,
    remarks: 'B',
    answers: s.answers,
    answersOverride: {},
    createdAt: '2026-05-26T12:00:00.000Z'
  });
});

const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    title: 'Torah Exam for Adults',
    eventDate: '2026-06-13T08:30:00.000Z',
    createdAt: '2026-05-26T17:14:44.661Z',
    type: 'test_date',
    content: 'All students enrolled in the Biblical Foundations pathway must complete the Pentateuch comprehensive quiz. Ensure your registration serial is valid before starting.',
    id: 'ann-1779815684661'
  },
  {
    title: 'Torah Exam for Kids',
    eventDate: '2026-06-12T11:00:00.000Z',
    type: 'test_date',
    createdAt: '2026-05-23T12:00:00.000Z',
    content: 'All students enrolled in the Biblical Foundations pathway must complete the Pentateuch comprehensive quiz. Ensure your registration serial is valid before starting.',
    id: 'ann-2'
  }
];

// Helper to interact with Local Storage
function getSimData<T>(key: string, seed: T[]): T[] {
  const local = localStorage.getItem(STORAGE_PREFIX + key);
  if (!local) {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(seed));
    return seed;
  }
  const parsed = JSON.parse(local);
  if (Array.isArray(parsed) && seed.length > 0 && (seed[0] as any).id !== undefined) {
    let changed = false;
    const seedMap = new Map(seed.map((item: any) => [item.id, item]));
    
    // Update existing items in localStorage with their latest seed counterparts
    const updated = parsed.map((item: any) => {
      const seedItem = seedMap.get(item.id);
      if (seedItem) {
        const merged = { ...item, ...seedItem };
        if (JSON.stringify(merged) !== JSON.stringify(item)) {
          changed = true;
        }
        return merged;
      }
      return item;
    });

    // Add brand new seed items that aren't in localStorage yet
    const existingIds = new Set(parsed.map((item: any) => item.id));
    seed.forEach((seedItem: any) => {
      if (!existingIds.has(seedItem.id)) {
        updated.push(seedItem);
        changed = true;
      }
    });

    if (changed) {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(updated));
    }
    return updated as T[];
  }
  return parsed as T[];
}

function saveSimData<T>(key: string, data: T[]): void {
  localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(data));
}

// Handler for Firestore Permission / Runtime Errors
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const currentAuthUser = auth ? auth.currentUser : null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentAuthUser?.uid,
      email: currentAuthUser?.email,
      emailVerified: currentAuthUser?.emailVerified,
      isAnonymous: currentAuthUser?.isAnonymous,
      tenantId: currentAuthUser?.tenantId,
      providerInfo: currentAuthUser?.providerData?.map((p: any) => ({
        providerId: p.providerId,
        email: p.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error Exception raised: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test Firebase connection as required by rules
export async function testConnection() {
  return ensureConnection();
}

// Run basic check
testConnection();

export const isSimulated = () => useSimulation;

// --- AUTH SERVICES ---
type AuthListener = (user: SimulatedUserState | null) => void;
const authListeners: Set<AuthListener> = new Set();

let simulatedUser: SimulatedUserState | null = null;
const storedUser = localStorage.getItem(SIMULATED_USER_KEY);
if (storedUser) {
  try {
    simulatedUser = JSON.parse(storedUser);
  } catch (e) {
    localStorage.removeItem(SIMULATED_USER_KEY);
  }
}

export function subscribeToAuth(callback: AuthListener) {
  authListeners.add(callback);
  
  // If there's an active simulated user stored in LocalStorage, prioritize that (bypasses Google Auth iframe restrictions)
  if (simulatedUser) {
    callback(simulatedUser);
  }

  let unsubscribeReal = () => {};
  if (!useSimulation && auth) {
    unsubscribeReal = onAuthStateChanged(auth, async (user: User | null) => {
      // Only set user if there is no active local simulated user
      if (!simulatedUser) {
        if (user) {
          const isAdminUser = user.email === 'aruljudah17@gmail.com';
          callback({
            uid: user.uid,
            email: user.email || '',
            name: user.displayName || 'Authorized Scholar',
            role: isAdminUser ? 'admin' : 'student'
          });
        } else {
          callback(null);
        }
      }
    });
  } else if (!simulatedUser) {
    callback(null);
  }

  return () => {
    authListeners.delete(callback);
    unsubscribeReal();
  };
}

export async function loginWithGoogle(): Promise<SimulatedUserState | null> {
  if (!useSimulation && auth) {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    if (result.user) {
      const isAdminUser = result.user.email === 'aruljudah17@gmail.com';
      return {
        uid: result.user.uid,
        email: result.user.email || '',
        name: result.user.displayName || 'Authorized Scholar',
        role: isAdminUser ? 'admin' : 'student'
      };
    }
    return null;
  } else {
    // Local simulation login. We default to the requested admin user aruljudah17@gmail.com
    // or let the student create a profile. Let's design a quick simulation login helper.
    const user: SimulatedUserState = {
      uid: 'simulated-admin-1',
      email: 'aruljudah17@gmail.com',
      name: 'J Arul Judah (Admin)',
      role: 'admin'
    };
    simulatedUser = user;
    localStorage.setItem(SIMULATED_USER_KEY, JSON.stringify(simulatedUser));
    authListeners.forEach(listener => listener(simulatedUser));
    return user;
  }
}

export async function logoutUser() {
  simulatedUser = null;
  localStorage.removeItem(SIMULATED_USER_KEY);
  // Also clear the force-simulation flag on logout so they can choose again
  localStorage.removeItem('bible_study_force_simulation');
  authListeners.forEach(listener => listener(null));
  
  if (!useSimulation && auth) {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("Firebase signOut error:", e);
    }
  }
}

// Helper to switch user roles in Simulation Mode for rich testing
export function setSimulatedUser(user: SimulatedUserState | null) {
  simulatedUser = user;
  if (user) {
    localStorage.setItem(SIMULATED_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(SIMULATED_USER_KEY);
  }
  authListeners.forEach(listener => listener(simulatedUser));
}

// --- DATABASE DATA WRAPPERS ---

// 1. POSTS (Commentary notes)
export async function getPosts(): Promise<Post[]> {
  if (isPocketBaseEnabled()) {
    try {
      const pbPosts = await getPocketBasePosts();
      if (pbPosts.length > 0) {
        return pbPosts;
      }
    } catch (pbError) {
      console.warn('PocketBase posts fetch failed, falling back to existing backend:', pbError);
    }
  }

  await ensureConnection();
  if (!useSimulation && db) {
    const cached = getCachedRead<Post[]>('posts');
    if (cached) return cached;
    const path = 'posts';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
      const snapshot = await getDocs(q);
      const list: Post[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
          updatedAt: d.updatedAt?.toDate?.() ? d.updatedAt.toDate().toISOString() : d.updatedAt,
        } as Post);
      });
      if (list.length === 0) {
        console.log("Seeding empty posts in Firestore...");
        const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
        for (const post of SEED_POSTS) {
          if (isAdminUser) {
            try {
              await savePost(post);
            } catch (err) {
              console.warn("Could not seed individual post (expected for non-admins):", err);
            }
          }
        }
        return SEED_POSTS;
      }
      setCachedRead('posts', list);
      return list;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getPosts();
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    // Safe automatic local storage migration for simulated posts
    const raw = localStorage.getItem(STORAGE_PREFIX + 'posts');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.some((p: any) => p.id === 'post-1' || p.id === 'post-2' || (p.id === 'genesis-exegesis' && p.content.length < 5000)) || !parsed.some((p: any) => p.bibleBook === 'Isaiah')) {
          localStorage.removeItem(STORAGE_PREFIX + 'posts');
        }
      } catch (e) {
        localStorage.removeItem(STORAGE_PREFIX + 'posts');
      }
    }
    return getSimData<Post>('posts', SEED_POSTS);
  }
}

export async function savePost(post: Post): Promise<void> {
  invalidateReadCache('posts');
  if (isPocketBaseEnabled() && isPocketBaseAdminAuthenticated()) {
    try {
      await savePocketBasePost(post);
      mirrorToFirestoreBestEffort(`posts/${post.id}`, async () => {
        const rightNow = new Date();
        const createdAtDate = post.createdAt ? new Date(post.createdAt) : rightNow;
        await setDoc(doc(db!, 'posts', post.id), {
          ...post,
          createdAt: Timestamp.fromDate(createdAtDate),
          updatedAt: Timestamp.fromDate(rightNow),
        });
      });
      return;
    } catch (pbError) {
      console.warn('PocketBase savePost failed, falling back to existing backend:', pbError);
    }
  }
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `posts/${post.id}`;
    try {
      const rightNow = new Date();
      const createdAtDate = post.createdAt ? new Date(post.createdAt) : rightNow;
      const payload = {
        ...post,
        createdAt: Timestamp.fromDate(createdAtDate),
        updatedAt: Timestamp.fromDate(rightNow)
      };
      await setDoc(doc(db, 'posts', post.id), payload);
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return savePost(post);
      }
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<Post>('posts', SEED_POSTS);
    const existingIndex = list.findIndex(p => p.id === post.id);
    const rightNow = new Date().toISOString();
    if (existingIndex >= 0) {
      list[existingIndex] = {
        ...post,
        updatedAt: rightNow
      };
    } else {
      list.push({
        ...post,
        createdAt: rightNow,
        updatedAt: rightNow
      });
    }
    saveSimData<Post>('posts', list);
  }
}

export async function removePost(id: string): Promise<void> {
  invalidateReadCache('posts');
  if (isPocketBaseEnabled() && isPocketBaseAdminAuthenticated()) {
    try {
      await deletePocketBasePost(id);
      mirrorToFirestoreBestEffort(`delete posts/${id}`, async () => {
        await deleteDoc(doc(db!, 'posts', id));
      });
      return;
    } catch (pbError) {
      console.warn('PocketBase removePost failed, falling back to existing backend:', pbError);
    }
  }
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `posts/${id}`;
    try {
      await deleteDoc(doc(db, 'posts', id));
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return removePost(id);
      }
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<Post>('posts', SEED_POSTS);
    const filtered = list.filter(p => p.id !== id);
    saveSimData<Post>('posts', filtered);
  }
}

// 2. RESOURCES (Media library lessons)
export async function getResources(): Promise<Resource[]> {
  if (isPocketBaseEnabled()) {
    try {
      const pbResources = await getPocketBaseResources();
      if (pbResources.length > 0) {
        return mergeWithCuratedLiveResources(pbResources);
      }
    } catch (pbError) {
      console.warn('PocketBase resources fetch failed, falling back to existing backend:', pbError);
    }
  }

  await ensureConnection();
  if (!useSimulation && db) {
    const cached = getCachedRead<Resource[]>('resources');
    if (cached) return mergeWithCuratedLiveResources(cached);
    const path = 'resources';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
      const snapshot = await getDocs(q);
      const list: Resource[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
        } as Resource);
      });
      if (list.length === 0) {
        console.log("Seeding empty resources in Firestore...");
        const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
        for (const res of SEED_RESOURCES) {
          if (isAdminUser) {
            try {
              await saveResource(res);
            } catch (err) {
              console.warn("Could not seed individual resource (expected for non-admins):", err);
            }
          }
        }
        return mergeWithCuratedLiveResources(SEED_RESOURCES);
      }
      setCachedRead('resources', list);
      return mergeWithCuratedLiveResources(list);
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return mergeWithCuratedLiveResources(getSimData<Resource>('resources', SEED_RESOURCES));
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return mergeWithCuratedLiveResources([]);
    }
  } else {
    return mergeWithCuratedLiveResources(getSimData<Resource>('resources', SEED_RESOURCES));
  }
}

export async function saveResource(resource: Resource): Promise<void> {
  invalidateReadCache('resources');
  if (isPocketBaseEnabled() && isPocketBaseAdminAuthenticated()) {
    try {
      await savePocketBaseResource(resource);
      mirrorToFirestoreBestEffort(`resources/${resource.id}`, async () => {
        const createdAtDate = resource.createdAt ? new Date(resource.createdAt) : new Date();
        await setDoc(doc(db!, 'resources', resource.id), {
          ...resource,
          createdAt: Timestamp.fromDate(createdAtDate),
        });
      });
      return;
    } catch (pbError) {
      console.warn('PocketBase saveResource failed, falling back to existing backend:', pbError);
    }
  }
  if (!useSimulation && db) {
    const path = `resources/${resource.id}`;
    try {
      const createdAtDate = resource.createdAt ? new Date(resource.createdAt) : new Date();
      const payload = {
        ...resource,
        createdAt: Timestamp.fromDate(createdAtDate)
      };
      await setDoc(doc(db, 'resources', resource.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<Resource>('resources', SEED_RESOURCES);
    const existingIndex = list.findIndex(r => r.id === resource.id);
    if (existingIndex >= 0) {
      list[existingIndex] = {
        ...resource,
        createdAt: list[existingIndex].createdAt
      };
    } else {
      list.push({
        ...resource,
        createdAt: new Date().toISOString()
      });
    }
    saveSimData<Resource>('resources', list);
  }
}

export async function removeResource(id: string): Promise<void> {
  invalidateReadCache('resources');
  if (isPocketBaseEnabled() && isPocketBaseAdminAuthenticated()) {
    try {
      await deletePocketBaseResource(id);
      mirrorToFirestoreBestEffort(`delete resources/${id}`, async () => {
        await deleteDoc(doc(db!, 'resources', id));
      });
      return;
    } catch (pbError) {
      console.warn('PocketBase removeResource failed, falling back to existing backend:', pbError);
    }
  }
  if (!useSimulation && db) {
    const path = `resources/${id}`;
    try {
      await deleteDoc(doc(db, 'resources', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<Resource>('resources', SEED_RESOURCES);
    const filtered = list.filter(r => r.id !== id);
    saveSimData<Resource>('resources', filtered);
  }
}

// 3. ANNOUNCEMENTS (Bulletin updates)
export async function getAnnouncements(): Promise<Announcement[]> {
  if (isPocketBaseEnabled()) {
    try {
      const pbAnnouncements = await getPocketBaseAnnouncements();
      if (pbAnnouncements.length > 0) {
        return pbAnnouncements;
      }
    } catch (pbError) {
      console.warn('PocketBase announcements fetch failed, falling back to existing backend:', pbError);
    }
  }

  await ensureConnection();
  if (!useSimulation && db) {
    const cached = getCachedRead<Announcement[]>('announcements');
    if (cached) return cached;
    const path = 'announcements';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
      const snapshot = await getDocs(q);
      const list: Announcement[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
          eventDate: d.eventDate?.toDate?.() ? d.eventDate.toDate().toISOString() : d.eventDate,
        } as Announcement);
      });
      if (list.length === 0) {
        console.log("Seeding empty announcements in Firestore...");
        const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
        for (const ann of SEED_ANNOUNCEMENTS) {
          if (isAdminUser) {
            try {
              await saveAnnouncement(ann);
            } catch (err) {
              console.warn("Could not seed individual announcement (expected for non-admins):", err);
            }
          }
        }
        return SEED_ANNOUNCEMENTS;
      }
      setCachedRead('announcements', list);
      return list;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getSimData<Announcement>('announcements', SEED_ANNOUNCEMENTS);
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<Announcement>('announcements', SEED_ANNOUNCEMENTS);
  }
}

export async function saveAnnouncement(announcement: Announcement): Promise<void> {
  invalidateReadCache('announcements');
  if (isPocketBaseEnabled() && isPocketBaseAdminAuthenticated()) {
    try {
      await savePocketBaseAnnouncement(announcement);
      mirrorToFirestoreBestEffort(`announcements/${announcement.id}`, async () => {
        const createdAtDate = announcement.createdAt ? new Date(announcement.createdAt) : new Date();
        await setDoc(doc(db!, 'announcements', announcement.id), {
          ...announcement,
          createdAt: Timestamp.fromDate(createdAtDate),
          eventDate: announcement.eventDate ? Timestamp.fromDate(new Date(announcement.eventDate)) : null,
        });
      });
      return;
    } catch (pbError) {
      console.warn('PocketBase saveAnnouncement failed, falling back to existing backend:', pbError);
    }
  }
  if (!useSimulation && db) {
    const path = `announcements/${announcement.id}`;
    try {
      const createdAtDate = announcement.createdAt ? new Date(announcement.createdAt) : new Date();
      const payload = {
        ...announcement,
        createdAt: Timestamp.fromDate(createdAtDate),
        eventDate: announcement.eventDate ? Timestamp.fromDate(new Date(announcement.eventDate)) : null
      };
      await setDoc(doc(db, 'announcements', announcement.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<Announcement>('announcements', SEED_ANNOUNCEMENTS);
    const existingIndex = list.findIndex(a => a.id === announcement.id);
    const eventTime = announcement.eventDate ? new Date(announcement.eventDate).toISOString() : undefined;
    if (existingIndex >= 0) {
      list[existingIndex] = {
        ...announcement,
        createdAt: list[existingIndex].createdAt || new Date().toISOString(),
        eventDate: eventTime
      };
    } else {
      list.push({
        ...announcement,
        createdAt: new Date().toISOString(),
        eventDate: eventTime
      });
    }
    saveSimData<Announcement>('announcements', list);
  }
}

export async function removeAnnouncement(id: string): Promise<void> {
  invalidateReadCache('announcements');
  if (isPocketBaseEnabled() && isPocketBaseAdminAuthenticated()) {
    try {
      await deletePocketBaseAnnouncement(id);
      mirrorToFirestoreBestEffort(`delete announcements/${id}`, async () => {
        await deleteDoc(doc(db!, 'announcements', id));
      });
      return;
    } catch (pbError) {
      console.warn('PocketBase removeAnnouncement failed, falling back to existing backend:', pbError);
    }
  }
  if (!useSimulation && db) {
    const path = `announcements/${id}`;
    try {
      await deleteDoc(doc(db, 'announcements', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<Announcement>('announcements', SEED_ANNOUNCEMENTS);
    const filtered = list.filter(a => a.id !== id);
    saveSimData<Announcement>('announcements', filtered);
  }
}

// 4. QUIZ RESULTS (Student lookups)
// This is securely single-lookup ONLY (`get`) based on registration serial
export async function getQuizResultByReg(regNum: string): Promise<QuizResult | null> {
  const sanitized = regNum.trim();
  if (shouldTryPocketBase()) {
    try {
      if (isPocketBaseAdminAuthenticated()) {
        return await getPocketBaseAdminQuizResultByReg(sanitized);
      }
      const portal = await fetchPocketBaseStudentResults(sanitized);
      return portal.quizResult || null;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('getQuizResultByReg', pbError)) {
        console.error('PocketBase getQuizResultByReg failed:', pbError);
        return null;
      }
    }
  }
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `quiz_results/${sanitized}`;
    try {
      const docRef = doc(db, 'quiz_results', sanitized);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const d = snapshot.data();
        return {
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
        } as QuizResult;
      }
      return null;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        const list = getSimData<QuizResult>('quiz_results', SEED_RESULTS);
        return list.find(r => r.registrationNumber.toUpperCase() === sanitized.toUpperCase()) || null;
      }
      handleFirestoreError(e, OperationType.GET, path);
      return null;
    }
  } else {
    const list = getSimData<QuizResult>('quiz_results', SEED_RESULTS);
    const match = list.find(r => r.registrationNumber.toUpperCase() === sanitized.toUpperCase());
    return match || null;
  }
}

// Admins listing all quiz scores (Pillar 8 restricts this to admins)
export async function getAllQuizResults(): Promise<QuizResult[]> {
  if (shouldTryPocketBase()) {
    if (!isPocketBaseAdminAuthenticated()) {
      console.warn('PocketBase Superuser session is required to list all quiz_results.');
      return [];
    }
    try {
      return await getPocketBaseAdminQuizResults();
    } catch (pbError) {
      if (!shouldFailoverToFirebase('getAllQuizResults', pbError)) {
        throw pbError;
      }
    }
  }
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'quiz_results';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      let list: QuizResult[] = [];
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
        } as QuizResult);
      });

      // Synchronize Group A & B seed numbers from latest raw dataset
      const validSeedIds = new Set(SEED_RESULTS.map(r => r.id));
      const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
      
      // Delete old seed numbers from Firestore if they were discarded
      for (const item of list) {
        if ((item.id.startsWith('A_') || item.id.startsWith('B_')) && !validSeedIds.has(item.id)) {
          if (isAdminUser) {
            try {
              await deleteDoc(doc(db, path, item.id));
              console.log("Deleted old record:", item.id);
            } catch (err) {}
          }
        }
      }

      // Filter list memory
      list = list.filter(r => (!r.id.startsWith('A_') && !r.id.startsWith('B_')) || validSeedIds.has(r.id));

      const existingIds = new Set(list.map(r => r.id));

      // Append new seed records to Firestore if missing (handles both kids & adults)
      for (const seed of SEED_RESULTS) {
        if (!existingIds.has(seed.id)) {
           list.push(seed);
           if (isAdminUser) {
             try {
               await saveQuizResult(seed);
               console.log("Seeding missing record to Firestore:", seed.id);
             } catch (err) {}
           }
        }
      }

      if (list.length === 0) {
        console.log("Seeding empty quiz results in Firestore...");
        for (const res of SEED_RESULTS) {
          list.push(res);
          if (isAdminUser) {
            try {
              await saveQuizResult(res);
            } catch (err) {
              console.warn("Could not seed individual quiz result (expected for non-admins):", err);
            }
          }
        }
        return list;
      }
      return list;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getSimData<QuizResult>('quiz_results', SEED_RESULTS);
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<QuizResult>('quiz_results', SEED_RESULTS);
  }
}

export async function saveQuizResult(result: QuizResult): Promise<void> {
  const sanitizedId = result.id ? result.id.trim() : result.registrationNumber.trim();
  if (shouldTryPocketBase()) {
    try {
      await savePocketBaseQuizResult({ ...result, id: sanitizedId });
      mirrorToFirestoreBestEffort(`quiz_results/${sanitizedId}`, async () => {
        const createdAtDate = result.createdAt ? new Date(result.createdAt) : new Date();
        await setDoc(doc(db!, 'quiz_results', sanitizedId), {
          ...result,
          id: sanitizedId,
          createdAt: Timestamp.fromDate(createdAtDate),
        });
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('saveQuizResult', pbError)) throw pbError;
    }
  }
  if (!useSimulation && db) {
    const path = `quiz_results/${sanitizedId}`;
    try {
      const createdAtDate = result.createdAt ? new Date(result.createdAt) : new Date();
      const payload = {
        ...result,
        id: sanitizedId,
        createdAt: Timestamp.fromDate(createdAtDate)
      };
      await setDoc(doc(db, 'quiz_results', sanitizedId), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<QuizResult>('quiz_results', SEED_RESULTS);
    const existingIndex = list.findIndex(r => r.id === sanitizedId);
    const newResult = {
      ...result,
      id: sanitizedId,
      createdAt: result.createdAt || new Date().toISOString()
    };
    if (existingIndex >= 0) {
      list[existingIndex] = newResult;
    } else {
      list.push(newResult);
    }
    saveSimData<QuizResult>('quiz_results', list);
  }
}

export async function removeQuizResult(regNum: string): Promise<void> {
  const sanitized = regNum.trim();
  if (shouldTryPocketBase()) {
    try {
      await deletePocketBaseQuizResult(sanitized);
      mirrorToFirestoreBestEffort(`delete quiz_results/${sanitized}`, async () => {
        await deleteDoc(doc(db!, 'quiz_results', sanitized));
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('removeQuizResult', pbError)) throw pbError;
    }
  }
  if (!useSimulation && db) {
    const path = `quiz_results/${sanitized}`;
    try {
      await deleteDoc(doc(db, 'quiz_results', sanitized));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<QuizResult>('quiz_results', SEED_RESULTS);
    const filtered = list.filter(r => r.registrationNumber.toUpperCase() !== sanitized.toUpperCase());
    saveSimData<QuizResult>('quiz_results', filtered);
  }
}

const SEED_TOMORROW_ANSWER_KEY: Record<string, string> = {
  "1": "C",
  "2": "B",
  "3": "B",
  "4": "C",
  "5": "A",
  "6": "B",
  "7": "C",
  "8": "D",
  "9": "C",
  "10": "C",
  "11": "B",
  "12": "C",
  "13": "B",
  "14": "C",
  "15": "B",
  "16": "C",
  "17": "C",
  "18": "B",
  "19": "C",
  "20": "B",
  "21": "C",
  "22": "C",
  "23": "C",
  "24": "C",
  "25": "B",
  "26": "D",
  "27": "C",
  "28": "C",
  "29": "D",
  "30": "A",
  "31": "A",
  "32": "B",
  "33": "C",
  "34": "B",
  "35": "A",
  "36": "C",
  "37": "C",
  "38": "B",
  "39": "C",
  "40": "B",
  "41": "B",
  "42": "C",
  "43": "D",
  "44": "B",
  "45": "C",
  "46": "C",
  "47": "B",
  "48": "A",
  "49": "C",
  "50": "D",
  "51": "C",
  "52": "B",
  "53": "C",
  "54": "C",
  "55": "C",
  "56": "B",
  "57": "D",
  "58": "A",
  "59": "B",
  "60": "B",
  "61": "B",
  "62": "C",
  "63": "C",
  "64": "C",
  "65": "B",
  "66": "B",
  "67": "D",
  "68": "A",
  "69": "B",
  "70": "D",
  "71": "B",
  "72": "A",
  "73": "D",
  "74": "B",
  "75": "A",
  "76": "C",
  "77": "D",
  "78": "C",
  "79": "B",
  "80": "C",
  "81": "B",
  "82": "B",
  "83": "C",
  "84": "A",
  "85": "C",
  "86": "B",
  "87": "C",
  "88": "B",
  "89": "D",
  "90": "B",
  "91": "B",
  "92": "C",
  "93": "C",
  "94": "C",
  "95": "B",
  "96": "D",
  "97": "C",
  "98": "B",
  "99": "B",
  "100": "C"
};

const SEED_TOMORROW_EXAM_RESULTS: TomorrowExamResult[] = [
  {
    "id": "708516",
    "registrationNumber": "708516",
    "studentName": "Mr. Jabez Devaprasanna",
    "answers": {
      "1": "C",
      "2": "B",
      "3": "B",
      "4": "C",
      "5": "A",
      "6": "B",
      "7": "C",
      "8": "D",
      "9": "C",
      "10": "C",
      "11": "B",
      "12": "B",
      "13": "B",
      "14": "C",
      "15": "B",
      "16": "C",
      "17": "B",
      "18": "B",
      "19": "C",
      "20": "A",
      "21": "C",
      "22": "C",
      "23": "B",
      "24": "C",
      "25": "B",
      "26": "C",
      "27": "C",
      "28": "C",
      "29": "D",
      "30": "A",
      "31": "A",
      "32": "B",
      "33": "C",
      "34": "B",
      "35": "A",
      "36": "C",
      "37": "C",
      "38": "B",
      "39": "C",
      "40": "B",
      "41": "B",
      "42": "C",
      "43": "D",
      "44": "B",
      "45": "C",
      "46": "A",
      "47": "B",
      "48": "B",
      "49": "D",
      "50": "D",
      "51": "C",
      "52": "C",
      "53": "C",
      "54": "C",
      "55": "C",
      "56": "D",
      "57": "C",
      "58": "A",
      "59": "B",
      "60": "B",
      "61": "A",
      "62": "C",
      "63": "C",
      "64": "C",
      "65": "B",
      "66": "B",
      "67": "D",
      "68": "A",
      "69": "D",
      "70": "D",
      "71": "A",
      "72": "B",
      "73": "D",
      "74": "B",
      "75": "A",
      "76": "C",
      "77": "D",
      "78": "B",
      "79": "B",
      "80": "D",
      "81": "B",
      "82": "B",
      "83": "C",
      "84": "C",
      "85": "B",
      "86": "B",
      "87": "C",
      "88": "B",
      "89": "D",
      "90": "B",
      "91": "B",
      "92": "D",
      "93": "C",
      "94": "C",
      "95": "A",
      "96": "D",
      "97": "C",
      "98": "A",
      "99": "B",
      "100": "C"
    },
    "score": 346,
    "percentage": 69.2,
    "correctCount": 78,
    "incorrectCount": 22,
    "unattemptedCount": 0,
    "previousScore": 74,
    "createdAt": "2026-06-12T12:00:00.000Z"
  },
  {
    "id": "669336",
    "registrationNumber": "669336",
    "studentName": "Christina Deepa",
    "answers": {
      "1": "C",
      "2": "B",
      "3": "B",
      "4": "C",
      "5": "A",
      "6": "B",
      "7": "A",
      "8": "D",
      "9": "C",
      "10": "D",
      "11": "B",
      "12": "C",
      "13": "A",
      "14": "C",
      "15": "B",
      "16": "C",
      "17": "C",
      "18": "B",
      "19": "C",
      "20": "C",
      "21": "C",
      "22": "C",
      "23": "D",
      "24": "C",
      "25": "B",
      "26": "B",
      "27": "C",
      "28": "B",
      "29": "A",
      "30": "A",
      "31": "A",
      "32": "B",
      "33": "C",
      "34": "D",
      "35": "A",
      "36": "C",
      "37": "C",
      "38": "B",
      "39": "C",
      "40": "B",
      "41": "B",
      "42": "C",
      "43": "D",
      "44": "B",
      "45": "C",
      "46": "C",
      "47": "B",
      "48": "A",
      "49": "C",
      "50": "D",
      "51": "C",
      "52": "B",
      "53": "C",
      "54": "D",
      "55": "C",
      "56": "B",
      "57": "D",
      "58": "A",
      "59": "B",
      "60": "B",
      "61": "A",
      "62": "C",
      "63": "C",
      "64": "C",
      "65": "B",
      "66": "B",
      "67": "D",
      "68": "A",
      "69": "D",
      "70": "D",
      "71": "A",
      "72": "A",
      "73": "D",
      "74": "B",
      "75": "A",
      "76": "A",
      "77": "D",
      "78": "C",
      "79": "D",
      "80": "D",
      "81": "B",
      "82": "B",
      "83": "C",
      "84": "A",
      "85": "C",
      "86": "B",
      "87": "C",
      "88": "B",
      "89": "D",
      "90": "B",
      "91": "B",
      "92": "D",
      "93": "C",
      "94": "C",
      "95": "B",
      "96": "D",
      "97": "C",
      "98": "B",
      "99": "D",
      "100": "C"
    },
    "score": 374,
    "percentage": 74.8,
    "correctCount": 82,
    "incorrectCount": 18,
    "unattemptedCount": 0,
    "previousScore": 74,
    "createdAt": "2026-06-12T12:00:00.000Z"
  },
  {
    "id": "273172",
    "registrationNumber": "273172",
    "studentName": "B. Parthasarathy - John",
    "answers": {
      "1": "D",
      "2": "D",
      "3": "D",
      "4": "C",
      "5": "A",
      "6": "C",
      "7": "C",
      "8": "D",
      "9": "D",
      "10": "C",
      "11": "D",
      "12": "D",
      "13": "C",
      "14": "D",
      "15": "A",
      "16": "B",
      "17": "C",
      "18": "B",
      "19": "D",
      "20": "D",
      "21": "A",
      "22": "B",
      "23": "B",
      "24": "A",
      "25": "B",
      "26": "D",
      "27": "C",
      "28": "B",
      "29": "D",
      "30": "B",
      "31": "C",
      "32": "C",
      "33": "D",
      "34": "D",
      "35": "B",
      "36": "B",
      "37": "C",
      "38": "C",
      "39": "D",
      "40": "B",
      "41": "D",
      "42": "A",
      "43": "C",
      "44": "B",
      "45": "C",
      "46": "C",
      "47": "B",
      "48": "C",
      "49": "C",
      "50": "B",
      "51": "D",
      "52": "A",
      "53": "B",
      "54": "B",
      "55": "A",
      "56": "A",
      "57": "A",
      "58": "D",
      "59": "A",
      "60": "B",
      "61": "A",
      "62": "A",
      "63": "D",
      "64": "B",
      "65": "C",
      "66": "A",
      "67": "B",
      "68": "C",
      "69": "A",
      "70": "D",
      "71": "C",
      "72": "B",
      "73": "B",
      "74": "B",
      "75": "B",
      "76": "B",
      "77": "D",
      "78": "D",
      "79": "D",
      "80": "C",
      "81": "B",
      "82": "A",
      "83": "B",
      "84": "C",
      "85": "B",
      "86": "C",
      "87": "C",
      "88": "D",
      "89": "D",
      "90": "C",
      "91": "A",
      "92": "D",
      "93": "B",
      "94": "D",
      "95": "A",
      "96": "A",
      "97": "D",
      "98": "D",
      "99": "B",
      "100": "D"
    },
    "score": -11,
    "percentage": -2.2,
    "correctCount": 27,
    "incorrectCount": 73,
    "unattemptedCount": 0,
    "previousScore": 31,
    "createdAt": "2026-06-12T12:00:00.000Z"
  },
  {
    "id": "330710",
    "registrationNumber": "330710",
    "studentName": "Mr. Joshua Nathan",
    "answers": {
      "1": "B",
      "2": "B",
      "3": "B",
      "4": "C",
      "5": "B",
      "6": "B",
      "7": "A",
      "8": "C",
      "9": "C",
      "10": "A",
      "11": "A",
      "12": "C",
      "13": "B",
      "14": "D",
      "15": "B",
      "16": "D",
      "17": "B",
      "18": "B",
      "19": "A",
      "20": "C",
      "21": "A",
      "22": "C",
      "23": "B",
      "24": "C",
      "25": "C",
      "26": "D",
      "27": "C",
      "28": "B",
      "29": "B",
      "30": "A",
      "31": "D",
      "32": "B",
      "33": "C",
      "34": "B",
      "35": "A",
      "36": "D",
      "37": "C",
      "38": "B",
      "39": "A",
      "40": "B",
      "41": "D",
      "42": "C",
      "43": "A",
      "44": "B",
      "45": "C",
      "46": "C",
      "47": "B",
      "48": "A",
      "49": "B",
      "50": "D",
      "51": "C",
      "52": "B",
      "53": "D",
      "54": "C",
      "55": "C",
      "56": "D",
      "57": "D",
      "58": "A",
      "59": "C",
      "60": "B",
      "61": "A",
      "62": "B",
      "63": "A",
      "64": "A",
      "65": "A",
      "66": "B",
      "67": "A",
      "68": "B",
      "69": "D",
      "70": "D",
      "71": "C",
      "72": "A",
      "73": "A",
      "74": "D",
      "75": "A",
      "76": "C",
      "77": "D",
      "78": "C",
      "79": "D",
      "80": "C",
      "81": "B",
      "82": "B",
      "83": "C",
      "84": "A",
      "85": "D",
      "86": "B",
      "87": "C",
      "88": "D",
      "89": "D",
      "90": "B",
      "91": "B",
      "92": "B",
      "93": "C",
      "94": "C",
      "95": "C",
      "96": "D",
      "97": "C",
      "98": "C",
      "99": "B",
      "100": "C"
    },
    "score": 206,
    "percentage": 41.2,
    "correctCount": 58,
    "incorrectCount": 42,
    "unattemptedCount": 0,
    "previousScore": 44,
    "createdAt": "2026-06-12T12:00:00.000Z"
  },
  {
    "id": "359093",
    "registrationNumber": "359093",
    "studentName": "W. Antony Matthew(Adults)",
    "answers": {
      "1": "C",
      "2": "B",
      "3": "D",
      "4": "C",
      "5": "B",
      "6": "B",
      "7": "C",
      "8": "D",
      "9": "C",
      "10": "D",
      "11": "B",
      "12": "A",
      "13": "D",
      "14": "B",
      "15": "A",
      "16": "C",
      "17": "B",
      "18": "B",
      "19": "A",
      "20": "A",
      "21": "C",
      "22": "C",
      "23": "D",
      "24": "C",
      "25": "B",
      "26": "D",
      "27": "C",
      "28": "D",
      "29": "C",
      "30": "A",
      "31": "A",
      "32": "A",
      "33": "C",
      "34": "B",
      "35": "C",
      "36": "C",
      "37": "C",
      "38": "B",
      "39": "D",
      "40": "B",
      "41": "B",
      "42": "C",
      "43": "B",
      "44": "B",
      "45": "C",
      "46": "D",
      "47": "B",
      "48": "A",
      "49": "D",
      "50": "B",
      "51": "C",
      "52": "B",
      "53": "D",
      "54": "D",
      "55": "A",
      "56": "A",
      "57": "D",
      "58": "A",
      "59": "B",
      "60": "B",
      "61": "D",
      "62": "C",
      "63": "D",
      "64": "B",
      "65": "B",
      "66": "B",
      "67": "D",
      "68": "B",
      "69": "D",
      "70": "B",
      "71": "A",
      "72": "A",
      "73": "D",
      "74": "C",
      "75": "A",
      "76": "D",
      "77": "C",
      "78": "B",
      "79": "A",
      "80": "A",
      "81": "B",
      "82": "C",
      "83": "C",
      "84": "A",
      "85": "D",
      "86": "D",
      "87": "D",
      "88": "A",
      "89": "D",
      "90": "A",
      "91": "B",
      "92": "D",
      "93": "C",
      "94": "C",
      "95": "D",
      "96": "B",
      "97": "C",
      "98": "B",
      "99": "C",
      "100": "C"
    },
    "score": 171,
    "percentage": 34.2,
    "correctCount": 53,
    "incorrectCount": 47,
    "unattemptedCount": 0,
    "previousScore": 46,
    "createdAt": "2026-06-12T12:00:00.000Z"
  }
];

// --- TOMORROW'S EXAM SERVICES (+5/-2 marking) ---

export async function getTomorrowAnswerKey(): Promise<Record<string, string>> {
  if (shouldTryPocketBase()) {
    if (!isPocketBaseAdminAuthenticated()) {
      return {};
    }
    try {
      const pbKey = await getPocketBaseTomorrowAnswerKey();
      return pbKey || {};
    } catch (pbError) {
      if (!shouldFailoverToFirebase('getTomorrowAnswerKey', pbError)) throw pbError;
    }
  }
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'exam_settings/tomorrow_answer_key';
    try {
      const docRef = doc(db, 'exam_settings', 'tomorrow_answer_key');
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        return snapshot.data().keyMap || SEED_TOMORROW_ANSWER_KEY;
      }
      await setDoc(docRef, { keyMap: SEED_TOMORROW_ANSWER_KEY });
      return SEED_TOMORROW_ANSWER_KEY;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return SEED_TOMORROW_ANSWER_KEY;
      }
      handleFirestoreError(e, OperationType.GET, path);
      return SEED_TOMORROW_ANSWER_KEY;
    }
  } else {
    const local = localStorage.getItem(STORAGE_PREFIX + 'tomorrow_answer_key');
    if (!local) {
      localStorage.setItem(STORAGE_PREFIX + 'tomorrow_answer_key', JSON.stringify(SEED_TOMORROW_ANSWER_KEY));
      return SEED_TOMORROW_ANSWER_KEY;
    }
    return JSON.parse(local);
  }
}

export async function saveTomorrowAnswerKey(keyMap: Record<string, string>): Promise<void> {
  if (shouldTryPocketBase()) {
    try {
      await savePocketBaseTomorrowAnswerKey(keyMap);
      mirrorToFirestoreBestEffort('exam_settings/tomorrow_answer_key', async () => {
        await setDoc(doc(db!, 'exam_settings', 'tomorrow_answer_key'), { keyMap });
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('saveTomorrowAnswerKey', pbError)) throw pbError;
    }
  }
  if (!useSimulation && db) {
    const path = 'exam_settings/tomorrow_answer_key';
    try {
      await setDoc(doc(db, 'exam_settings', 'tomorrow_answer_key'), { keyMap });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    localStorage.setItem(STORAGE_PREFIX + 'tomorrow_answer_key', JSON.stringify(keyMap));
  }
}

export async function getTomorrowExamResults(): Promise<TomorrowExamResult[]> {
  if (shouldTryPocketBase()) {
    if (!isPocketBaseAdminAuthenticated()) {
      console.warn('PocketBase Superuser session is required to list tomorrow_exam_results.');
      return [];
    }
    try {
      return await getPocketBaseAdminTomorrowExamResults();
    } catch (pbError) {
      if (!shouldFailoverToFirebase('getTomorrowExamResults', pbError)) throw pbError;
    }
  }
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'tomorrow_exam_results';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: TomorrowExamResult[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
        } as TomorrowExamResult);
      });
      if (list.length === 0) {
        console.log("Seeding empty tomorrow exam results in Firestore...");
        const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
        for (const res of SEED_TOMORROW_EXAM_RESULTS) {
          if (isAdminUser) {
            try {
              await saveTomorrowExamResult(res);
            } catch (e) {}
          }
        }
        return SEED_TOMORROW_EXAM_RESULTS;
      }
      return list;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getSimData<TomorrowExamResult>('tomorrow_exam_results', SEED_TOMORROW_EXAM_RESULTS);
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<TomorrowExamResult>('tomorrow_exam_results', SEED_TOMORROW_EXAM_RESULTS);
  }
}

export async function getTomorrowExamResultByReg(regNum: string): Promise<TomorrowExamResult | null> {
  const sanitized = regNum.trim();
  if (shouldTryPocketBase()) {
    try {
      if (isPocketBaseAdminAuthenticated()) {
        return await getPocketBaseAdminTomorrowExamResultByReg(sanitized);
      }
      const portal = await fetchPocketBaseStudentResults(sanitized);
      return portal.tomorrowExamResult || null;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('getTomorrowExamResultByReg', pbError)) {
        console.error('PocketBase getTomorrowExamResultByReg failed:', pbError);
        return null;
      }
    }
  }
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `tomorrow_exam_results/${sanitized}`;
    try {
      const docRef = doc(db, 'tomorrow_exam_results', sanitized);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const d = snapshot.data();
        return {
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
        } as TomorrowExamResult;
      }
      return null;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        const list = getSimData<TomorrowExamResult>('tomorrow_exam_results', SEED_TOMORROW_EXAM_RESULTS);
        return list.find(r => r.registrationNumber.toUpperCase() === sanitized.toUpperCase()) || null;
      }
      handleFirestoreError(e, OperationType.GET, path);
      return null;
    }
  } else {
    const list = getSimData<TomorrowExamResult>('tomorrow_exam_results', SEED_TOMORROW_EXAM_RESULTS);
    const match = list.find(r => r.registrationNumber.toUpperCase() === sanitized.toUpperCase());
    return match || null;
  }
}

export async function saveTomorrowExamResult(result: TomorrowExamResult): Promise<void> {
  const sanitizedId = result.id ? result.id.trim() : result.registrationNumber.trim();
  if (shouldTryPocketBase()) {
    try {
      await savePocketBaseTomorrowExamResult({ ...result, id: sanitizedId });
      mirrorToFirestoreBestEffort(`tomorrow_exam_results/${sanitizedId}`, async () => {
        const createdAtDate = result.createdAt ? new Date(result.createdAt) : new Date();
        await setDoc(doc(db!, 'tomorrow_exam_results', sanitizedId), {
          ...result,
          id: sanitizedId,
          createdAt: Timestamp.fromDate(createdAtDate),
        });
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('saveTomorrowExamResult', pbError)) throw pbError;
    }
  }
  if (!useSimulation && db) {
    const path = `tomorrow_exam_results/${sanitizedId}`;
    try {
      const createdAtDate = result.createdAt ? new Date(result.createdAt) : new Date();
      const payload = {
        ...result,
        id: sanitizedId,
        createdAt: Timestamp.fromDate(createdAtDate)
      };
      await setDoc(doc(db, 'tomorrow_exam_results', sanitizedId), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<TomorrowExamResult>('tomorrow_exam_results', SEED_TOMORROW_EXAM_RESULTS);
    const existingIndex = list.findIndex(r => r.id === sanitizedId);
    const newResult = {
      ...result,
      id: sanitizedId,
      createdAt: result.createdAt || new Date().toISOString()
    };
    if (existingIndex >= 0) {
      list[existingIndex] = newResult;
    } else {
      list.push(newResult);
    }
    saveSimData<TomorrowExamResult>('tomorrow_exam_results', list);
  }
}

export async function removeTomorrowExamResult(regNum: string): Promise<void> {
  const sanitized = regNum.trim();
  if (shouldTryPocketBase()) {
    try {
      await deletePocketBaseTomorrowExamResult(sanitized);
      mirrorToFirestoreBestEffort(`delete tomorrow_exam_results/${sanitized}`, async () => {
        await deleteDoc(doc(db!, 'tomorrow_exam_results', sanitized));
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('removeTomorrowExamResult', pbError)) throw pbError;
    }
  }
  if (!useSimulation && db) {
    const path = `tomorrow_exam_results/${sanitized}`;
    try {
      await deleteDoc(doc(db, 'tomorrow_exam_results', sanitized));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<TomorrowExamResult>('tomorrow_exam_results', SEED_TOMORROW_EXAM_RESULTS);
    const filtered = list.filter(r => r.registrationNumber.toUpperCase() !== sanitized.toUpperCase());
    saveSimData<TomorrowExamResult>('tomorrow_exam_results', filtered);
  }
}

export interface BackupData {
  exportedAt?: string;
  source?: 'firestore' | 'local_simulator';
  posts: Post[];
  resources: Resource[];
  announcements: Announcement[];
  exam_settings?: Record<string, any>[];
  quiz_definitions?: QuizDefinition[];
  quiz_attempts?: QuizAttempt[];
  quiz_results?: QuizResult[];
  tomorrow_exam_results?: TomorrowExamResult[];
  offline_test_sets?: OfflineTestSet[];
  offline_student_results?: OfflineStudentResult[];
  consolidated_grades?: ConsolidatedGrade[];
  helpline_requests?: HelplineRequest[];
  // Backward-compatible aliases for existing restore/import UI
  quizResults: QuizResult[];
  tomorrowExamResults?: TomorrowExamResult[];
  tomorrowAnswerKey?: Record<string, string>;
  _errors?: Record<string, string>;
}

function normalizeFirestoreValue(value: any): any {
  if (value === null || value === undefined) return value;
  if (typeof value?.toDate === 'function') {
    try {
      return value.toDate().toISOString();
    } catch {
      return value;
    }
  }
  if (Array.isArray(value)) {
    return value.map(normalizeFirestoreValue);
  }
  if (typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = normalizeFirestoreValue(v);
    }
    return out;
  }
  return value;
}

/**
 * Exports all 12 application collections directly from Firestore (or local simulator
 * if Firestore is disconnected), bypassing PocketBase so the JSON file is always a
 * complete migration snapshot of existing Firebase data.
 */
export async function exportAllData(): Promise<BackupData> {
  const errors: Record<string, string> = {};
  const forceSim =
    typeof localStorage !== 'undefined' &&
    localStorage.getItem('bible_study_force_simulation') === 'true';
  const useLiveFirestore = Boolean(db) && !forceSim;

  const readFirestoreCollection = async <T = any>(colName: string, simFallback: () => T[]): Promise<T[]> => {
    if (useLiveFirestore) {
      try {
        const snapshot = await getDocs(collection(db, colName));
        const items: T[] = [];
        snapshot.forEach((docSnap) => {
          const normalized = normalizeFirestoreValue(docSnap.data());
          items.push({ id: docSnap.id, ...normalized } as T);
        });
        return items;
      } catch (e: any) {
        errors[colName] = e?.message || String(e);
        return [];
      }
    }
    return simFallback();
  };

  const posts = await readFirestoreCollection<Post>('posts', () => getSimData<Post>('posts', SEED_POSTS));
  const announcements = await readFirestoreCollection<Announcement>('announcements', () =>
    getSimData<Announcement>('announcements', SEED_ANNOUNCEMENTS)
  );
  const resources = await readFirestoreCollection<Resource>('resources', () =>
    getSimData<Resource>('resources', SEED_RESOURCES)
  );
  const exam_settings = await readFirestoreCollection<Record<string, any>>('exam_settings', () => {
    const list: Record<string, any>[] = [];
    const localBanner = localStorage.getItem(STORAGE_PREFIX + 'quiz_banner');
    if (localBanner) {
      try {
        list.push({ id: 'quiz_banner', ...JSON.parse(localBanner) });
      } catch {}
    }
    const localKey = localStorage.getItem(STORAGE_PREFIX + 'tomorrow_answer_key');
    if (localKey) {
      try {
        list.push({ id: 'tomorrow_answer_key', keyMap: JSON.parse(localKey) });
      } catch {}
    }
    return list;
  });
  const quiz_definitions = await readFirestoreCollection<QuizDefinition>('quiz_definitions', () =>
    getSimData<QuizDefinition>('quiz_definitions', REVELATION_QUIZ)
  );
  const quiz_attempts = await readFirestoreCollection<QuizAttempt>('quiz_attempts', () =>
    getSimData<QuizAttempt>('quiz_attempts', [])
  );
  const quiz_results = await readFirestoreCollection<QuizResult>('quiz_results', () =>
    getSimData<QuizResult>('quiz_results', SEED_RESULTS)
  );
  const tomorrow_exam_results = await readFirestoreCollection<TomorrowExamResult>('tomorrow_exam_results', () =>
    getSimData<TomorrowExamResult>('tomorrow_exam_results', SEED_TOMORROW_EXAM_RESULTS)
  );
  const offline_test_sets = await readFirestoreCollection<OfflineTestSet>('offline_test_sets', () =>
    getSimData<OfflineTestSet>('offline_test_sets', [])
  );
  const offline_student_results = await readFirestoreCollection<OfflineStudentResult>('offline_student_results', () =>
    getSimData<OfflineStudentResult>('offline_student_results', [])
  );
  const consolidated_grades = await readFirestoreCollection<ConsolidatedGrade>('consolidated_grades', () =>
    getSimData<ConsolidatedGrade>('consolidated_grades', [])
  );
  const helpline_requests = await readFirestoreCollection<HelplineRequest>('helpline_requests', () =>
    getSimData<HelplineRequest>('helpline_requests', [])
  );

  const tomorrowKeyDoc = exam_settings.find((d) => d.id === 'tomorrow_answer_key');
  const tomorrowAnswerKey: Record<string, string> =
    tomorrowKeyDoc && typeof tomorrowKeyDoc.keyMap === 'object' ? tomorrowKeyDoc.keyMap : {};

  return {
    exportedAt: new Date().toISOString(),
    source: useLiveFirestore ? 'firestore' : 'local_simulator',
    posts,
    announcements,
    resources,
    exam_settings,
    quiz_definitions,
    quiz_attempts,
    quiz_results,
    tomorrow_exam_results,
    offline_test_sets,
    offline_student_results,
    consolidated_grades,
    helpline_requests,
    // Backward-compatible aliases
    quizResults: quiz_results,
    tomorrowExamResults: tomorrow_exam_results,
    tomorrowAnswerKey,
    ...(Object.keys(errors).length > 0 ? { _errors: errors } : {}),
  };
}

export async function importAllData(data: BackupData): Promise<{ successCovers: string[] }> {
  const covers: string[] = [];
  if (Array.isArray(data.posts)) {
    for (const post of data.posts) {
      await savePost(post);
    }
    covers.push(`${data.posts.length} commentaries`);
  }
  if (Array.isArray(data.resources)) {
    for (const res of data.resources) {
      await saveResource(res);
    }
    covers.push(`${data.resources.length} resource lessons`);
  }
  if (Array.isArray(data.announcements)) {
    for (const ann of data.announcements) {
      await saveAnnouncement(ann);
    }
    covers.push(`${data.announcements.length} bulletin updates`);
  }
  if (Array.isArray(data.quizResults)) {
    for (const res of data.quizResults) {
      await saveQuizResult(res);
    }
    covers.push(`${data.quizResults.length} student grades`);
  }
  if (Array.isArray(data.tomorrowExamResults)) {
    for (const res of data.tomorrowExamResults) {
      await saveTomorrowExamResult(res);
    }
    covers.push(`${data.tomorrowExamResults.length} tomorrow exam grades`);
  }
  if (data.tomorrowAnswerKey) {
    await saveTomorrowAnswerKey(data.tomorrowAnswerKey);
    covers.push(`tomorrow exam answer key`);
  }
  return { successCovers: covers };
}

// --- QUIZ BANNER SERVICES (Firebase Firestore Primary for Quiz Portal) ---
export async function getQuizBannerSettings(): Promise<QuizBannerSettings> {
  const defaultSettings: QuizBannerSettings = { 
    enabled: true, 
    titleEn: "Online Quiz", 
    titleTa: "ஆன்லைன் தேர்வு",
    whatsappEnabled: true,
    whatsappNumber: "", // Empty by default, allows admin to insert theirs
    whatsappMessage: "Hello! I forgot my registration number. Please help me retrieve it.\nMy Name is: \nMy Email is: "
  };

  await ensureConnection();
  if (!useSimulation && db) {
    const cached = getCachedRead<QuizBannerSettings>('quiz_banner');
    if (cached) return cached;
    const docRef = doc(db, 'exam_settings', 'quiz_banner');
    try {
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const data = snapshot.data();
        const merged = {
          ...defaultSettings,
          ...data
        } as QuizBannerSettings;
        setCachedRead('quiz_banner', merged);
        return merged;
      }
      return defaultSettings;
    } catch (e) {
      return defaultSettings;
    }
  } else {
    const local = localStorage.getItem(STORAGE_PREFIX + 'quiz_banner');
    if (local) {
      try { 
        return {
          ...defaultSettings,
          ...JSON.parse(local)
        } as QuizBannerSettings; 
      } catch (e) {}
    }
    return defaultSettings;
  }
}

export async function saveQuizBannerSettings(settings: QuizBannerSettings): Promise<void> {
  invalidateReadCache('quiz_banner');
  await ensureConnection();
  if (!useSimulation && db) {
    await setDoc(doc(db, 'exam_settings', 'quiz_banner'), settings);
    mirrorToPocketBaseBestEffort('exam_settings/quiz_banner', () => savePocketBaseQuizBannerSettings(settings));
  } else {
    localStorage.setItem(STORAGE_PREFIX + 'quiz_banner', JSON.stringify(settings));
  }
}

// --- QUIZ ENGINE SERVICES (Firebase Firestore Primary for Quiz Portal) ---
export async function getQuizDefinitions(): Promise<QuizDefinition[]> {
  await ensureConnection();
  if (!useSimulation && db) {
    const cached = getCachedRead<QuizDefinition[]>('quiz_definitions');
    if (cached) return cached;
    const path = 'quiz_definitions';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
      const snapshot = await getDocs(q);
      const list: QuizDefinition[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({ ...d, createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt } as QuizDefinition);
      });
      if (list.length === 0) {
        console.log("Seeding empty quiz_definitions in Firestore...");
        const isAdminUser = auth?.currentUser?.email === 'aruljudah17@gmail.com';
        if (isAdminUser && REVELATION_QUIZ.length > 0) {
          try {
            await saveQuizDefinition(REVELATION_QUIZ[0]);
          } catch (e) {}
        }
        return REVELATION_QUIZ;
      }
      setCachedRead('quiz_definitions', list);
      return list;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getSimData<QuizDefinition>('quiz_definitions', REVELATION_QUIZ);
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<QuizDefinition>('quiz_definitions', REVELATION_QUIZ);
  }
}

export async function getQuizDefinition(id: string): Promise<QuizDefinition | null> {
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `quiz_definitions/${id}`;
    try {
      const docRef = doc(db, 'quiz_definitions', id);
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const d = snapshot.data();
        return { ...d, createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt } as QuizDefinition;
      }
      return null;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        const list = getSimData<QuizDefinition>('quiz_definitions', REVELATION_QUIZ);
        return list.find(q => q.id === id) || null;
      }
      handleFirestoreError(e, OperationType.GET, path);
      return null;
    }
  } else {
    const list = getSimData<QuizDefinition>('quiz_definitions', REVELATION_QUIZ);
    return list.find(q => q.id === id) || null;
  }
}

export async function saveQuizDefinition(quiz: QuizDefinition): Promise<void> {
  invalidateReadCache('quiz_definitions');
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `quiz_definitions/${quiz.id}`;
    try {
      const createdAtDate = quiz.createdAt ? new Date(quiz.createdAt) : new Date();
      const cleanQuiz = JSON.parse(JSON.stringify(quiz));
      const payload = { ...cleanQuiz, createdAt: Timestamp.fromDate(createdAtDate) };
      await setDoc(doc(db, 'quiz_definitions', quiz.id), payload);
      mirrorToPocketBaseBestEffort(`quiz_definitions/${quiz.id}`, () => savePocketBaseQuizDefinition(quiz));
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<QuizDefinition>('quiz_definitions', []);
    const existingIndex = list.findIndex(q => q.id === quiz.id);
    const updated = { ...quiz, createdAt: quiz.createdAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<QuizDefinition>('quiz_definitions', list);
  }
}

export async function deleteQuizDefinition(id: string): Promise<void> {
  invalidateReadCache('quiz_definitions');
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `quiz_definitions/${id}`;
    try {
      await deleteDoc(doc(db, 'quiz_definitions', id));
      mirrorToPocketBaseBestEffort(`delete quiz_definitions/${id}`, () => deletePocketBaseQuizDefinition(id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<QuizDefinition>('quiz_definitions', []);
    const filtered = list.filter(q => q.id !== id);
    saveSimData<QuizDefinition>('quiz_definitions', filtered);
  }
}

function countAttemptAnswers(answers?: Record<number, string> | Record<string, string>): number {
  if (!answers || typeof answers !== 'object') return 0;
  return Object.values(answers).filter(
    (v) => v !== undefined && v !== null && String(v).trim() !== '' && String(v).trim().toUpperCase() !== 'BLANK'
  ).length;
}

function isAttemptProtectedAgainstOverwrite(
  existing: QuizAttempt | null | undefined,
  incoming: QuizAttempt,
  allowOverwriteCompleted?: boolean
): boolean {
  if (!existing || allowOverwriteCompleted) return false;
  if (existing.isCompleted && !incoming.isCompleted) return true;
  if (!existing.isCompleted && !incoming.isCompleted) {
    const existingCount = countAttemptAnswers(existing.answers);
    const incomingCount = countAttemptAnswers(incoming.answers);
    if (incomingCount === 0 && existingCount > 0) return true;
  }
  return false;
}

async function readSingleFirestoreQuizAttemptSafe(id: string): Promise<QuizAttempt | null> {
  if (!db) return null;
  if (typeof localStorage !== 'undefined' && localStorage.getItem('bible_study_force_simulation') === 'true') {
    return null;
  }
  try {
    await ensureConnection();
    if (useSimulation || !db) return null;
    const snapshot = await getDoc(doc(db, 'quiz_attempts', id));
    if (!snapshot.exists()) return null;
    const d = snapshot.data();
    return {
      ...d,
      lastUpdatedAt: d.lastUpdatedAt?.toDate?.() ? d.lastUpdatedAt.toDate().toISOString() : d.lastUpdatedAt,
    } as QuizAttempt;
  } catch {
    return null;
  }
}

async function readSinglePocketBaseQuizAttemptSafe(id: string): Promise<QuizAttempt | null> {
  if (!shouldTryPocketBase()) return null;
  try {
    return isPocketBaseAdminAuthenticated()
      ? await getPocketBaseAdminQuizAttempt(id)
      : await fetchPocketBaseQuizAttemptViaHook(id);
  } catch {
    return null;
  }
}

export async function getQuizAttempt(id: string): Promise<QuizAttempt | null> {
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `quiz_attempts/${id}`;
    try {
      const docRef = doc(db, 'quiz_attempts', id);
      const snapshot = await getDoc(docRef);
      let fbAttempt: QuizAttempt | null = null;
      if (snapshot.exists()) {
        const d = snapshot.data();
        fbAttempt = {
          ...d,
          lastUpdatedAt: d.lastUpdatedAt?.toDate?.() ? d.lastUpdatedAt.toDate().toISOString() : d.lastUpdatedAt,
        } as QuizAttempt;
      }

      // Fast path: Firebase already has a completed attempt or answered in-progress attempt (instant, 0 PocketBase calls).
      if (fbAttempt && (fbAttempt.isCompleted || countAttemptAnswers(fbAttempt.answers) > 0)) {
        return fbAttempt;
      }

      // One-time recovery bridge: if Firebase has no record (or only a blank 0-answer record),
      // check PocketBase once so students who already completed an exam on PocketBase (e.g. today) are seamlessly recovered.
      const pbAttempt = await readSinglePocketBaseQuizAttemptSafe(id);
      if (pbAttempt) {
        const pbIsBetter =
          (!fbAttempt && (pbAttempt.isCompleted || countAttemptAnswers(pbAttempt.answers) > 0)) ||
          (fbAttempt !== null && (pbAttempt.isCompleted || countAttemptAnswers(pbAttempt.answers) > countAttemptAnswers(fbAttempt.answers)));
        if (pbIsBetter) {
          const lastUpdatedDate = pbAttempt.lastUpdatedAt ? new Date(pbAttempt.lastUpdatedAt) : new Date();
          const { answerKeys: _ak, explanations: _ex, ...attemptWithoutTransient } = pbAttempt;
          const cleanAttempt = JSON.parse(JSON.stringify(attemptWithoutTransient));
          setDoc(doc(db, 'quiz_attempts', pbAttempt.id), {
            ...cleanAttempt,
            lastUpdatedAt: Timestamp.fromDate(lastUpdatedDate),
          }).catch((err) => console.warn(`[Quiz Recovery] Could not cache PocketBase attempt ${id} in Firestore:`, err));
          return pbAttempt;
        }
      }

      return fbAttempt;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        const list = getSimData<QuizAttempt>('quiz_attempts', []);
        return list.find(a => a.id === id) || null;
      }
      handleFirestoreError(e, OperationType.GET, path);
      return null;
    }
  } else {
    const list = getSimData<QuizAttempt>('quiz_attempts', []);
    return list.find(a => a.id === id) || null;
  }
}

export async function saveQuizAttempt(
  attempt: QuizAttempt,
  options?: { allowOverwriteCompleted?: boolean }
): Promise<QuizAttempt | void> {
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `quiz_attempts/${attempt.id}`;
    try {
      if (!attempt.isCompleted && !options?.allowOverwriteCompleted) {
        const existingSnap = await getDoc(doc(db, 'quiz_attempts', attempt.id));
        if (existingSnap.exists()) {
          const d = existingSnap.data();
          const existingAttempt = {
            ...d,
            lastUpdatedAt: d.lastUpdatedAt?.toDate?.() ? d.lastUpdatedAt.toDate().toISOString() : d.lastUpdatedAt,
          } as QuizAttempt;
          if (isAttemptProtectedAgainstOverwrite(existingAttempt, attempt, options?.allowOverwriteCompleted)) {
            console.warn(`[Firestore] Blocked overwriting completed/answered attempt "${attempt.id}" with an uncompleted attempt.`);
            return existingAttempt;
          }
        }
      }
      const lastUpdatedDate = attempt.lastUpdatedAt ? new Date(attempt.lastUpdatedAt) : new Date();
      const { answerKeys: _ak, explanations: _ex, ...attemptWithoutTransient } = attempt;
      const cleanAttempt = JSON.parse(JSON.stringify(attemptWithoutTransient));
      const payload = { ...cleanAttempt, lastUpdatedAt: Timestamp.fromDate(lastUpdatedDate) };
      await setDoc(doc(db, 'quiz_attempts', attempt.id), payload);
      mirrorToPocketBaseBestEffort(`quiz_attempts/${attempt.id}`, () =>
        savePocketBaseAdminQuizAttempt(attempt, options).then(() => {})
      );
      return attempt;
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<QuizAttempt>('quiz_attempts', []);
    const existingIndex = list.findIndex(a => a.id === attempt.id);
    if (existingIndex >= 0 && isAttemptProtectedAgainstOverwrite(list[existingIndex], attempt, options?.allowOverwriteCompleted)) {
      return list[existingIndex];
    }
    const updated = { ...attempt, lastUpdatedAt: attempt.lastUpdatedAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<QuizAttempt>('quiz_attempts', list);
    return updated;
  }
}

export async function deleteQuizAttempt(id: string): Promise<void> {
  await ensureConnection();
  if (!useSimulation && db) {
    const path = `quiz_attempts/${id}`;
    try {
      await deleteDoc(doc(db, 'quiz_attempts', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    const list = getSimData<QuizAttempt>('quiz_attempts', []);
    const filtered = list.filter(a => a.id !== id);
    saveSimData<QuizAttempt>('quiz_attempts', filtered);
  }
  // Best-effort cleanup in PocketBase if admin is signed in so a reset attempt does not resurface via recovery
  if (isPocketBaseEnabled() && isPocketBaseAdminAuthenticated()) {
    deletePocketBaseAdminQuizAttempt(id).catch(() => {});
  }
}

export async function getAllQuizAttempts(quizId: string): Promise<QuizAttempt[]> {
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'quiz_attempts';
    try {
      const q = query(collection(db, path), where('quizId', '==', quizId), limit(500));
      const snapshot = await getDocs(q);
      const list: QuizAttempt[] = [];
      snapshot.forEach(docSnap => {
        const d = docSnap.data();
        list.push({
          ...d,
          id: d.id || docSnap.id,
          lastUpdatedAt: d.lastUpdatedAt?.toDate?.() ? d.lastUpdatedAt.toDate().toISOString() : d.lastUpdatedAt,
        } as QuizAttempt);
      });
      return list.sort((a, b) => (Date.parse(String(b.lastUpdatedAt || 0)) || 0) - (Date.parse(String(a.lastUpdatedAt || 0)) || 0));
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getSimData<QuizAttempt>('quiz_attempts', []).filter(a => a.quizId === quizId);
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    const list = getSimData<QuizAttempt>('quiz_attempts', []);
    return list.filter(a => a.quizId === quizId);
  }
}

/**
 * Explicitly reads quiz attempts for a single quiz from Firebase Firestore backup.
 */
export async function getFirebaseQuizAttemptsBackup(quizId: string): Promise<QuizAttempt[]> {
  return getAllQuizAttempts(quizId);
}

/**
 * Optionally pulls quiz attempts saved earlier in PocketBase (for admin one-click import into Firebase).
 */
export async function getPocketBaseQuizAttemptsRecovery(quizId: string): Promise<QuizAttempt[]> {
  if (!isPocketBaseEnabled() || !isPocketBaseAdminAuthenticated()) {
    return [];
  }
  return await getPocketBaseAdminQuizAttempts(quizId);
}

export async function saveHelplineRequest(requestData: HelplineRequest): Promise<void> {
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'helpline_requests';
    try {
      const payload = {
        ...requestData,
        createdAt: requestData.createdAt ? Timestamp.fromDate(new Date(requestData.createdAt)) : Timestamp.now()
      };
      await setDoc(doc(db, 'helpline_requests', requestData.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<HelplineRequest>('helpline_requests', []);
    const existingIndex = list.findIndex(r => r.id === requestData.id);
    const updated = { ...requestData, createdAt: requestData.createdAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<HelplineRequest>('helpline_requests', list);
  }
}

export async function getAllHelplineRequests(): Promise<HelplineRequest[]> {
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'helpline_requests';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
      const snapshot = await getDocs(q);
      const list: HelplineRequest[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt
        } as HelplineRequest);
      });
      return list;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getSimData<HelplineRequest>('helpline_requests', []);
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<HelplineRequest>('helpline_requests', []);
  }
}

export async function getConsolidatedGrades(): Promise<ConsolidatedGrade[]> {
  if (shouldTryPocketBase()) {
    if (!isPocketBaseAdminAuthenticated()) {
      console.warn('PocketBase Superuser session is required to list consolidated_grades.');
      return [];
    }
    try {
      return await getPocketBaseAdminConsolidatedGrades();
    } catch (pbError) {
      if (!shouldFailoverToFirebase('getConsolidatedGrades', pbError)) throw pbError;
    }
  }
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'consolidated_grades';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: ConsolidatedGrade[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt
        } as ConsolidatedGrade);
      });
      return list;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getSimData<ConsolidatedGrade>('consolidated_grades', []);
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    const list = getSimData<ConsolidatedGrade>('consolidated_grades', [
      { id: 'DN1001', name: 'Dinesh Nehemiah', registrationNumber: 'DN1001', internals: {}, offlineAnswers: {}, offlineScore: 0, totalScore: 0, group: 'A' }
    ]);
    if (!list.find(g => g.name === 'Dinesh Nehemiah')) {
      list.push({ id: 'DN1001', name: 'Dinesh Nehemiah', registrationNumber: 'DN1001', internals: {}, offlineAnswers: {}, offlineScore: 0, totalScore: 0, group: 'A' });
      saveSimData('consolidated_grades', list);
    }
    return list;
  }
}

export async function saveConsolidatedGrade(grade: ConsolidatedGrade): Promise<void> {
  if (shouldTryPocketBase()) {
    try {
      await savePocketBaseConsolidatedGrade(grade);
      mirrorToFirestoreBestEffort(`consolidated_grades/${grade.id}`, async () => {
        await setDoc(doc(db!, 'consolidated_grades', grade.id), {
          ...grade,
          createdAt: grade.createdAt ? Timestamp.fromDate(new Date(grade.createdAt)) : Timestamp.now(),
        });
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('saveConsolidatedGrade', pbError)) throw pbError;
    }
  }
  if (!useSimulation && db) {
    const path = 'consolidated_grades';
    try {
      const payload = {
        ...grade,
        createdAt: grade.createdAt ? Timestamp.fromDate(new Date(grade.createdAt)) : Timestamp.now()
      };
      await setDoc(doc(db, path, grade.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<ConsolidatedGrade>('consolidated_grades', []);
    const existingIndex = list.findIndex(r => r.id === grade.id);
    const updated = { ...grade, createdAt: grade.createdAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<ConsolidatedGrade>('consolidated_grades', list);
  }
}

export async function removeConsolidatedGrade(id: string): Promise<void> {
  if (shouldTryPocketBase()) {
    try {
      await deletePocketBaseConsolidatedGrade(id);
      mirrorToFirestoreBestEffort(`delete consolidated_grades/${id}`, async () => {
        await deleteDoc(doc(db!, 'consolidated_grades', id));
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('removeConsolidatedGrade', pbError)) throw pbError;
    }
  }
  if (!useSimulation && db) {
    const path = 'consolidated_grades';
    try {
      await deleteDoc(doc(db, path, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    let list = getSimData<ConsolidatedGrade>('consolidated_grades', []);
    list = list.filter(r => r.id !== id);
    saveSimData<ConsolidatedGrade>('consolidated_grades', list);
  }
}

export async function getOfflineTestSets(): Promise<OfflineTestSet[]> {
  if (shouldTryPocketBase()) {
    if (isPocketBaseAdminAuthenticated()) {
      try {
        return await getPocketBaseAdminOfflineTestSets();
      } catch (pbError) {
        if (!shouldFailoverToFirebase('getOfflineTestSets', pbError)) throw pbError;
      }
    } else {
      return getCachedPocketBaseStudentOfflineTestSets();
    }
  }

  await ensureConnection();
  if (!useSimulation && db) {
    const cached = getCachedRead<OfflineTestSet[]>('offline_test_sets');
    if (cached) return cached;
    const path = 'offline_test_sets';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
      const snapshot = await getDocs(q);
      const list: OfflineTestSet[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt
        } as OfflineTestSet);
      });
      setCachedRead('offline_test_sets', list);
      return list;
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getSimData<OfflineTestSet>('offline_test_sets', []);
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<OfflineTestSet>('offline_test_sets', []);
  }
}

export async function saveOfflineTestSet(testSet: OfflineTestSet): Promise<void> {
  invalidateReadCache('offline_test_sets');
  if (shouldTryPocketBase()) {
    try {
      await savePocketBaseOfflineTestSet(testSet);
      mirrorToFirestoreBestEffort(`offline_test_sets/${testSet.id}`, async () => {
        const cleanTestSet = JSON.parse(JSON.stringify(testSet));
        await setDoc(doc(db!, 'offline_test_sets', testSet.id), {
          ...cleanTestSet,
          createdAt: testSet.createdAt || serverTimestamp(),
        });
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('saveOfflineTestSet', pbError)) throw pbError;
    }
  }
  if (!useSimulation && db) {
    const path = 'offline_test_sets';
    try {
      const cleanTestSet = JSON.parse(JSON.stringify(testSet));
      const payload = {
        ...cleanTestSet,
        createdAt: testSet.createdAt || serverTimestamp()
      };
      await setDoc(doc(db, path, testSet.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<OfflineTestSet>('offline_test_sets', []);
    const existingIndex = list.findIndex(r => r.id === testSet.id);
    const updated = { ...testSet, createdAt: testSet.createdAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<OfflineTestSet>('offline_test_sets', list);
  }
}

export async function removeOfflineTestSet(id: string): Promise<void> {
  invalidateReadCache('offline_test_sets');
  if (shouldTryPocketBase()) {
    try {
      await deletePocketBaseOfflineTestSet(id);
      mirrorToFirestoreBestEffort(`delete offline_test_sets/${id}`, async () => {
        await deleteDoc(doc(db!, 'offline_test_sets', id));
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('removeOfflineTestSet', pbError)) throw pbError;
    }
  }
  if (!useSimulation && db) {
    const path = 'offline_test_sets';
    try {
      await deleteDoc(doc(db, path, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    let list = getSimData<OfflineTestSet>('offline_test_sets', []);
    list = list.filter(r => r.id !== id);
    saveSimData<OfflineTestSet>('offline_test_sets', list);
  }
}

export async function getOfflineStudentResults(testSetId?: string): Promise<OfflineStudentResult[]> {
  if (shouldTryPocketBase()) {
    if (!isPocketBaseAdminAuthenticated()) {
      console.warn('PocketBase Superuser session is required to list offline_student_results.');
      return [];
    }
    try {
      return await getPocketBaseAdminOfflineStudentResults(testSetId);
    } catch (pbError) {
      if (!shouldFailoverToFirebase('getOfflineStudentResults', pbError)) throw pbError;
    }
  }
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'offline_student_results';
    try {
      let q = query(collection(db, path), limit(500));
      if (testSetId) {
        q = query(collection(db, path), where('testSetId', '==', testSetId), limit(500));
      }
      const snapshot = await getDocs(q);
      const list: OfflineStudentResult[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt
        } as OfflineStudentResult);
      });
      // sorting client side for easier mock support
      return list.sort((a, b) => {
         const ca = a.createdAt ? new Date(a.createdAt).getTime() : 0;
         const cb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
         return cb - ca;
      });
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        let results = getSimData<OfflineStudentResult>('offline_student_results', []);
        if (testSetId) results = results.filter(r => r.testSetId === testSetId);
        return results;
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    let results = getSimData<OfflineStudentResult>('offline_student_results', []);
    if (testSetId) {
      results = results.filter(r => r.testSetId === testSetId);
    }
    return results;
  }
}

export async function saveOfflineStudentResult(result: OfflineStudentResult): Promise<void> {
  if (shouldTryPocketBase()) {
    try {
      await savePocketBaseOfflineStudentResult(result);
      mirrorToFirestoreBestEffort(`offline_student_results/${result.id}`, async () => {
        const cleanResult = JSON.parse(JSON.stringify(result));
        await setDoc(doc(db!, 'offline_student_results', result.id), {
          ...cleanResult,
          createdAt: result.createdAt || serverTimestamp(),
        });
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('saveOfflineStudentResult', pbError)) throw pbError;
    }
  }
  if (!useSimulation && db) {
    const path = 'offline_student_results';
    try {
      const cleanResult = JSON.parse(JSON.stringify(result));
      const payload = {
        ...cleanResult,
        createdAt: result.createdAt || serverTimestamp()
      };
      await setDoc(doc(db, path, result.id), payload);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  } else {
    const list = getSimData<OfflineStudentResult>('offline_student_results', []);
    const existingIndex = list.findIndex(r => r.id === result.id);
    const updated = { ...result, createdAt: result.createdAt || new Date().toISOString() };
    if (existingIndex >= 0) list[existingIndex] = updated;
    else list.push(updated);
    saveSimData<OfflineStudentResult>('offline_student_results', list);
  }
}

export async function removeOfflineStudentResult(id: string): Promise<void> {
  if (shouldTryPocketBase()) {
    try {
      await deletePocketBaseOfflineStudentResult(id);
      mirrorToFirestoreBestEffort(`delete offline_student_results/${id}`, async () => {
        await deleteDoc(doc(db!, 'offline_student_results', id));
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('removeOfflineStudentResult', pbError)) throw pbError;
    }
  }
  if (!useSimulation && db) {
    const path = 'offline_student_results';
    try {
      await deleteDoc(doc(db, path, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  } else {
    let list = getSimData<OfflineStudentResult>('offline_student_results', []);
    list = list.filter(r => r.id !== id);
    saveSimData<OfflineStudentResult>('offline_student_results', list);
  }
}

export async function getQuizAttemptsByStudent(regNum: string): Promise<QuizAttempt[]> {
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'quiz_attempts';
    try {
      const q = query(collection(db, path), where('registrationNumber', '==', regNum), limit(100));
      const snapshot = await getDocs(q);
      const list: QuizAttempt[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({ ...d, lastUpdatedAt: d.lastUpdatedAt?.toDate?.() ? d.lastUpdatedAt.toDate().toISOString() : d.lastUpdatedAt } as QuizAttempt);
      });
      return list.sort((a, b) => new Date(b.lastUpdatedAt || 0).getTime() - new Date(a.lastUpdatedAt || 0).getTime());
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getSimData<QuizAttempt>('quiz_attempts', []).filter(a => a.registrationNumber === regNum);
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<QuizAttempt>('quiz_attempts', []).filter(a => a.registrationNumber === regNum);
  }
}

export async function getOfflineStudentResultsByStudent(regNum: string): Promise<OfflineStudentResult[]> {
  if (shouldTryPocketBase()) {
    try {
      if (isPocketBaseAdminAuthenticated()) {
        return await getPocketBaseAdminOfflineStudentResultsByStudent(regNum);
      }
      const portal = await fetchPocketBaseStudentResults(regNum);
      return portal.offlineStudentResults;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('getOfflineStudentResultsByStudent', pbError)) {
        console.error('PocketBase getOfflineStudentResultsByStudent failed:', pbError);
        return [];
      }
    }
  }
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'offline_student_results';
    try {
      const q = query(collection(db, path), where('registrationNumber', '==', regNum), limit(100));
      const snapshot = await getDocs(q);
      const list: OfflineStudentResult[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({ ...d, createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt } as OfflineStudentResult);
      });
      return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getSimData<OfflineStudentResult>('offline_student_results', []).filter(r => r.registrationNumber === regNum);
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<OfflineStudentResult>('offline_student_results', []).filter(r => r.registrationNumber === regNum);
  }
}

export async function getConsolidatedGradesByStudent(regNum: string): Promise<ConsolidatedGrade[]> {
  if (shouldTryPocketBase()) {
    try {
      if (isPocketBaseAdminAuthenticated()) {
        return await getPocketBaseAdminConsolidatedGradesByStudent(regNum);
      }
      const portal = await fetchPocketBaseStudentResults(regNum);
      return portal.consolidatedGrades;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('getConsolidatedGradesByStudent', pbError)) {
        console.error('PocketBase getConsolidatedGradesByStudent failed:', pbError);
        return [];
      }
    }
  }
  await ensureConnection();
  if (!useSimulation && db) {
    const path = 'consolidated_grades';
    try {
      const q = query(collection(db, path), where('registrationNumber', '==', regNum), limit(100));
      const snapshot = await getDocs(q);
      const list: ConsolidatedGrade[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({ ...d, createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt } as ConsolidatedGrade);
      });
      return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    } catch (e) {
      if (isConnectionError(e)) {
        useSimulation = true;
        return getSimData<ConsolidatedGrade>('consolidated_grades', []).filter(g => g.registrationNumber === regNum);
      }
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<ConsolidatedGrade>('consolidated_grades', []).filter(g => g.registrationNumber === regNum);
  }
}

export async function updateOfflineStudentResult(id: string, data: any): Promise<void> {
  if (shouldTryPocketBase()) {
    try {
      await updatePocketBaseOfflineStudentResult(id, data);
      mirrorToFirestoreBestEffort(`update offline_student_results/${id}`, async () => {
        await updateDoc(doc(db!, 'offline_student_results', id), data);
      });
      return;
    } catch (pbError) {
      if (!shouldFailoverToFirebase('updateOfflineStudentResult', pbError)) throw pbError;
    }
  }
  if (useSimulation || !db) return;
  const docRef = doc(db, 'offline_student_results', id);
  await updateDoc(docRef, data);
}

export async function updateQuizAttemptRecord(id: string, data: any): Promise<void> {
  await ensureConnection();
  if (useSimulation || !db) return;
  const docRef = doc(db, 'quiz_attempts', id);
  await updateDoc(docRef, data);
  mirrorToPocketBaseBestEffort(`update quiz_attempts/${id}`, () => updatePocketBaseAdminQuizAttempt(id, data));
}

/**
 * One-click backup sync: reads all 10 exam & student grade collections from
 * PocketBase and writes them to Cloud Firestore so Firebase stays up to date
 * as an automatic failover backup if TrueNAS ever goes offline.
 */
export async function syncPocketBaseToFirestoreBackup(
  onProgress?: (report: ExamGradeSyncReport) => void
): Promise<{ report: ExamGradeSyncReport; readErrors: Record<string, string> }> {
  if (!db) {
    throw new Error('Firebase Firestore is not configured.');
  }
  if (typeof localStorage !== 'undefined' && localStorage.getItem('bible_study_force_simulation') === 'true') {
    throw new Error('Switch out of Local Sandbox Simulator to Live Cloud Firestore before syncing backup to Firebase.');
  }

  const snapshot = await exportExamsAndGradesFromPocketBase();

  const plan: Array<{
    name: string;
    items: any[];
    getId: (item: any, idx: number) => string;
    writer: (item: any) => Promise<void>;
  }> = [
    {
      name: 'exam_settings',
      items: snapshot.quizBanner ? [snapshot.quizBanner] : [],
      getId: () => 'quiz_banner',
      writer: async (banner) => {
        await setDoc(doc(db!, 'exam_settings', 'quiz_banner'), JSON.parse(JSON.stringify(banner)));
      },
    },
    {
      name: 'exam_secrets',
      items: snapshot.tomorrowAnswerKey && Object.keys(snapshot.tomorrowAnswerKey).length > 0 ? [snapshot.tomorrowAnswerKey] : [],
      getId: () => 'tomorrow_answer_key',
      writer: async (keyMap) => {
        await setDoc(doc(db!, 'exam_settings', 'tomorrow_answer_key'), { keyMap });
      },
    },
    {
      name: 'quiz_definitions',
      items: snapshot.quiz_definitions,
      getId: (item, i) => String(item?.id || `quiz_${i + 1}`),
      writer: async (quiz: QuizDefinition) => {
        const clean = JSON.parse(JSON.stringify(quiz));
        const createdAtDate = quiz.createdAt ? new Date(quiz.createdAt) : new Date();
        await setDoc(doc(db!, 'quiz_definitions', quiz.id), {
          ...clean,
          createdAt: Timestamp.fromDate(createdAtDate),
        });
      },
    },
    {
      name: 'offline_test_sets',
      items: snapshot.offline_test_sets,
      getId: (item, i) => String(item?.id || `testset_${i + 1}`),
      writer: async (testSet: OfflineTestSet) => {
        const clean = JSON.parse(JSON.stringify(testSet));
        await setDoc(doc(db!, 'offline_test_sets', testSet.id), {
          ...clean,
          createdAt: testSet.createdAt || serverTimestamp(),
        });
      },
    },
    {
      name: 'offline_student_results',
      items: snapshot.offline_student_results,
      getId: (item, i) => String(item?.id || item?.registrationNumber || `offline_res_${i + 1}`),
      writer: async (result: OfflineStudentResult) => {
        const clean = JSON.parse(JSON.stringify(result));
        await setDoc(doc(db!, 'offline_student_results', result.id), {
          ...clean,
          createdAt: result.createdAt || serverTimestamp(),
        });
      },
    },
    {
      name: 'quiz_attempts',
      items: snapshot.quiz_attempts,
      getId: (item, i) => String(item?.id || `${item?.quizId || 'quiz'}_${item?.registrationNumber || i + 1}`),
      writer: async (attempt: QuizAttempt) => {
        if (!attempt.isCompleted) {
          const existingSnap = await getDoc(doc(db!, 'quiz_attempts', attempt.id));
          if (existingSnap.exists()) {
            const existingFb = existingSnap.data() as QuizAttempt;
            if (isAttemptProtectedAgainstOverwrite(existingFb, attempt, false)) {
              return;
            }
          }
        }
        const clean = JSON.parse(JSON.stringify(attempt));
        const lastUpdatedDate = attempt.lastUpdatedAt ? new Date(attempt.lastUpdatedAt) : new Date();
        await setDoc(doc(db!, 'quiz_attempts', attempt.id), {
          ...clean,
          lastUpdatedAt: Timestamp.fromDate(lastUpdatedDate),
        });
      },
    },
    {
      name: 'quiz_results',
      items: snapshot.quiz_results,
      getId: (item, i) => String(item?.id || item?.registrationNumber || `quiz_res_${i + 1}`),
      writer: async (result: QuizResult) => {
        const sanitizedId = (result.id || result.registrationNumber || '').trim();
        const createdAtDate = result.createdAt ? new Date(result.createdAt) : new Date();
        await setDoc(doc(db!, 'quiz_results', sanitizedId), {
          ...JSON.parse(JSON.stringify(result)),
          id: sanitizedId,
          createdAt: Timestamp.fromDate(createdAtDate),
        });
      },
    },
    {
      name: 'tomorrow_exam_results',
      items: snapshot.tomorrow_exam_results,
      getId: (item, i) => String(item?.id || item?.registrationNumber || `tomorrow_${i + 1}`),
      writer: async (result: TomorrowExamResult) => {
        const sanitizedId = (result.id || result.registrationNumber || '').trim();
        const createdAtDate = result.createdAt ? new Date(result.createdAt) : new Date();
        await setDoc(doc(db!, 'tomorrow_exam_results', sanitizedId), {
          ...JSON.parse(JSON.stringify(result)),
          id: sanitizedId,
          createdAt: Timestamp.fromDate(createdAtDate),
        });
      },
    },
    {
      name: 'consolidated_grades',
      items: snapshot.consolidated_grades,
      getId: (item, i) => String(item?.id || item?.registrationNumber || `grade_${i + 1}`),
      writer: async (grade: ConsolidatedGrade) => {
        const createdAtDate = grade.createdAt ? new Date(grade.createdAt) : new Date();
        await setDoc(doc(db!, 'consolidated_grades', grade.id), {
          ...JSON.parse(JSON.stringify(grade)),
          createdAt: Timestamp.fromDate(createdAtDate),
        });
      },
    },
    {
      name: 'helpline_requests',
      items: snapshot.helpline_requests,
      getId: (item, i) => String(item?.id || `hlp_${i + 1}`),
      writer: async (req: HelplineRequest) => {
        const createdAtDate = req.createdAt ? new Date(req.createdAt) : new Date();
        await setDoc(doc(db!, 'helpline_requests', req.id), {
          ...JSON.parse(JSON.stringify(req)),
          createdAt: Timestamp.fromDate(createdAtDate),
        });
      },
    },
  ];

  const perCollection: Record<string, CollectionSyncCount> = {};
  let totalRecords = 0;
  for (const step of plan) {
    totalRecords += step.items.length;
    perCollection[step.name] = {
      total: step.items.length,
      synced: 0,
      failed: 0,
      status: step.items.length === 0 ? 'skipped' : 'pending',
      errors: [],
    };
  }

  const buildSnapshot = (activeCollection: string | null): ExamGradeSyncReport => {
    let totalSynced = 0;
    let totalFailed = 0;
    const cloned: Record<string, CollectionSyncCount> = {};
    for (const [k, v] of Object.entries(perCollection)) {
      totalSynced += v.synced;
      totalFailed += v.failed;
      cloned[k] = { ...v, errors: [...v.errors] };
    }
    return {
      totalRecords,
      totalSynced,
      totalFailed,
      activeCollection,
      perCollection: cloned,
    };
  };

  onProgress?.(buildSnapshot(null));

  for (const step of plan) {
    const stats = perCollection[step.name];
    if (step.items.length === 0) continue;

    stats.status = 'syncing';
    onProgress?.(buildSnapshot(step.name));

    for (let i = 0; i < step.items.length; i++) {
      const item = step.items[i];
      const recordId = step.getId(item, i);
      try {
        await step.writer(item);
        stats.synced++;
      } catch (err: any) {
        const msg = err?.message || String(err);
        stats.failed++;
        stats.lastError = msg;
        if (stats.errors.length < 15) {
          stats.errors.push({ recordId, message: msg });
        }
      }
      if ((i + 1) % 5 === 0 || i === step.items.length - 1) {
        onProgress?.(buildSnapshot(step.name));
      }
    }

    stats.status = stats.failed > 0 ? 'error' : 'done';
    onProgress?.(buildSnapshot(step.name));
  }

  const finalReport = buildSnapshot(null);
  onProgress?.(finalReport);
  return { report: finalReport, readErrors: snapshot.readErrors };
}
