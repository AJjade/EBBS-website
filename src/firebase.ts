/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { 
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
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
  Timestamp
} from 'firebase/firestore';
import { Post, Resource, QuizResult, Announcement, UserProfile } from './types';
import { TORAH_SEED_POSTS } from './data/torahNotes';
import { STUDENTS_A, STUDENTS_B, AK_A, AK_B } from './data/quizData';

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

// Environmental variables always override the hardcoded applet configuration file if provided
if (envApiKey && envProjectId && envAppId) {
  firebaseConfig = {
    apiKey: envApiKey,
    projectId: envProjectId,
    appId: envAppId,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || `${envProjectId}.firebaseapp.com`,
    firestoreDatabaseId: env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || undefined,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || `${envProjectId}.firebasestorage.app`,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || undefined,
  };
  console.log("Firebase config loaded and prioritized from environment variables successfully.");
}

// Adjust Database ID dynamically for host environment (prevents breaks on Vercel/external hosting)
if (firebaseConfig) {
  if (firebaseConfig.projectId === "el-bethel-bible-study") {
    // The user's specific database is actually named this, not (default)!
    firebaseConfig.firestoreDatabaseId = env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || "ai-studio-483f3256-2fec-4a78-8c13-4df54fa7ba53";
  } else if (!firebaseConfig.projectId.includes("ai-studio")) {
    if (!firebaseConfig.firestoreDatabaseId) {
      firebaseConfig.firestoreDatabaseId = undefined;
    }
  } else if (firebaseConfig.firestoreDatabaseId) {
    const isAIStudioPreview = typeof window !== 'undefined' && window.location && 
      (window.location.hostname.includes('asia-southeast1.run.app') || 
       window.location.hostname.includes('aistudio.google') ||
       window.location.hostname.includes('webcontainer-api.io') ||
       window.location.hostname.includes('stackblitz'));
       
    if (!isAIStudioPreview && !env.VITE_FIREBASE_FIRESTORE_DATABASE_ID) {
      console.log("External production/hosting deployment detected. Automatically routing to the standard (default) database ID.");
      firebaseConfig.firestoreDatabaseId = undefined;
    }
  }
}

if (firebaseConfig && firebaseConfig.apiKey) {
  try {
    firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    }, firebaseConfig.firestoreDatabaseId || undefined);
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
  return JSON.parse(local);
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
  if (useSimulation) return true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration or network.");
    }
  }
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
  if (!useSimulation && db) {
    const path = 'posts';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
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
        for (const post of SEED_POSTS) {
          try {
            await savePost(post);
          } catch (err) {
            console.warn("Could not seed individual post (expected for non-admins):", err);
          }
        }
        return SEED_POSTS;
      }
      return list;
    } catch (e) {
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
  if (!useSimulation && db) {
    const path = `posts/${id}`;
    try {
      await deleteDoc(doc(db, 'posts', id));
    } catch (e) {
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
  if (!useSimulation && db) {
    const path = 'resources';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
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
        for (const res of SEED_RESOURCES) {
          try {
            await saveResource(res);
          } catch (err) {
            console.warn("Could not seed individual resource (expected for non-admins):", err);
          }
        }
        return SEED_RESOURCES;
      }
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<Resource>('resources', SEED_RESOURCES);
  }
}

export async function saveResource(resource: Resource): Promise<void> {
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
  if (!useSimulation && db) {
    const path = 'announcements';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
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
        for (const ann of SEED_ANNOUNCEMENTS) {
          try {
            await saveAnnouncement(ann);
          } catch (err) {
            console.warn("Could not seed individual announcement (expected for non-admins):", err);
          }
        }
        return SEED_ANNOUNCEMENTS;
      }
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<Announcement>('announcements', SEED_ANNOUNCEMENTS);
  }
}

export async function saveAnnouncement(announcement: Announcement): Promise<void> {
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
  if (!useSimulation && db) {
    const path = 'quiz_results';
    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      const list: QuizResult[] = [];
      snapshot.forEach(doc => {
        const d = doc.data();
        list.push({
          ...d,
          createdAt: d.createdAt?.toDate?.() ? d.createdAt.toDate().toISOString() : d.createdAt,
        } as QuizResult);
      });
      if (list.length === 0) {
        console.log("Seeding empty quiz results in Firestore...");
        for (const res of SEED_RESULTS) {
          try {
            await saveQuizResult(res);
          } catch (err) {
            console.warn("Could not seed individual quiz result (expected for non-admins):", err);
          }
        }
        return SEED_RESULTS;
      }
      return list;
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, path);
      return [];
    }
  } else {
    return getSimData<QuizResult>('quiz_results', SEED_RESULTS);
  }
}

export async function saveQuizResult(result: QuizResult): Promise<void> {
  const sanitizedId = result.id ? result.id.trim() : result.registrationNumber.trim();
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

export interface BackupData {
  posts: Post[];
  resources: Resource[];
  announcements: Announcement[];
  quizResults: QuizResult[];
}

export async function exportAllData(): Promise<BackupData> {
  const posts = await getPosts();
  const resources = await getResources();
  const announcements = await getAnnouncements();
  const quizResults = await getAllQuizResults();
  return { posts, resources, announcements, quizResults };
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
  return { successCovers: covers };
}

