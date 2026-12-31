﻿/// <reference types="vite/client" />
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import PocketBase, { LocalAuthStore, RecordModel } from 'pocketbase';
import {
  Announcement,
  ConsolidatedGrade,
  HelplineRequest,
  OfflineStudentResult,
  OfflineTestSet,
  Post,
  QuizAttempt,
  QuizBannerSettings,
  QuizDefinition,
  QuizResult,
  Resource,
  TomorrowExamResult,
} from './types';

export type BackendMode = 'firebase' | 'pocketbase';

export const DEFAULT_POCKETBASE_URL = 'https://truenas-scale.tail2ce6fa.ts.net:8443';

const rawBackendMode = String(import.meta.env.VITE_BACKEND_MODE || 'pocketbase').trim().toLowerCase();
export const BACKEND_MODE: BackendMode = rawBackendMode === 'firebase' ? 'firebase' : 'pocketbase';

const rawPocketBaseUrl = String(import.meta.env.VITE_POCKETBASE_URL || '').trim();

export function parseValidHttpUrl(url: string): string | null {
  const trimmed = (url || '').trim();
  if (!trimmed || trimmed.includes('YOUR-POCKETBASE-URL')) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export const POCKETBASE_URL: string = parseValidHttpUrl(rawPocketBaseUrl) || DEFAULT_POCKETBASE_URL;

/**
 * Returns true whenever PocketBase mode is active (default mode).
 */
export function isPocketBaseEnabled(): boolean {
  return BACKEND_MODE === 'pocketbase' && Boolean(activePocketBaseUrl);
}

const PB_ADMIN_STORAGE_KEY = 'ebbs_pb_admin_auth';

let activePocketBaseUrl: string = POCKETBASE_URL;
let pbInstance: PocketBase | null = null;
let useDevProxyFallback = false;

const QUIZ_BANNER_CACHE_TTL_MS = 15_000;
let quizBannerCache: { value: Partial<QuizBannerSettings> | null; expiresAt: number } | null = null;
let quizBannerInFlight: Promise<Partial<QuizBannerSettings> | null> | null = null;

function clearQuizBannerCache(): void {
  quizBannerCache = null;
  quizBannerInFlight = null;
}

function sanitizeGetHeaders(init?: RequestInit): RequestInit | undefined {
  if (!init) return init;
  const method = String(init.method || 'GET').toUpperCase();
  if ((method === 'GET' || method === 'HEAD') && !init.body && init.headers) {
    const cleaned = new Headers(init.headers);
    cleaned.delete('Content-Type');
    return { ...init, headers: cleaned };
  }
  return init;
}

function toDevProxyUrl(url: string): string | null {
  if (!import.meta.env.DEV) return null;
  if (activePocketBaseUrl !== POCKETBASE_URL) return null;
  if (url.startsWith(POCKETBASE_URL)) {
    return `/pb-api${url.slice(POCKETBASE_URL.length)}`;
  }
  return null;
}

const POCKETBASE_REQUEST_TIMEOUT_MS = 30_000;
const POCKETBASE_OUTAGE_COOLDOWN_MS = 30_000;
let pocketBaseOutageUntil = 0;

export function isPocketBaseInOutageCooldown(): boolean {
  return Date.now() < pocketBaseOutageUntil;
}

export function markPocketBaseOutage(): void {
  pocketBaseOutageUntil = Date.now() + POCKETBASE_OUTAGE_COOLDOWN_MS;
}

export function clearPocketBaseOutage(): void {
  pocketBaseOutageUntil = 0;
}

/**
 * Returns true when an error indicates the PocketBase server is unreachable,
 * timed out, or returning a 5xx gateway/server error (safe to fail over to Firebase).
 * Returns false for 4xx client/auth/validation errors.
 */
export function isPocketBaseOutageError(err: any): boolean {
  if (!err) return false;
  const status = typeof err.status === 'number' ? err.status : null;
  if (status !== null) {
    if (status >= 500) return true;
    if (status >= 400 && status < 500) return false;
    if (status === 0) return true;
  }
  const name = String(err.name || '');
  if (name === 'TimeoutError' || name === 'TypeError') return true;
  if (err.isAbort) return true;
  const msg = String(err.message || err || '').toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('network request failed') ||
    msg.includes('timed out') ||
    msg.includes('timeout') ||
    msg.includes('econnrefused') ||
    msg.includes('bad gateway') ||
    msg.includes('service unavailable') ||
    msg.includes('gateway timeout') ||
    msg.includes('(502)') ||
    msg.includes('(503)') ||
    msg.includes('(504)')
  );
}

function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (init?.signal) {
    return fetch(input, init);
  }
  const controller = new AbortController();
  let didTimeout = false;
  const timer = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, POCKETBASE_REQUEST_TIMEOUT_MS);
  return fetch(input, { ...init, signal: controller.signal })
    .catch((err: any) => {
      if (didTimeout) {
        const timeoutErr = new Error(
          `PocketBase request timed out after ${POCKETBASE_REQUEST_TIMEOUT_MS / 1000}s. Check that TrueNAS and Tailscale are reachable.`
        );
        timeoutErr.name = 'TimeoutError';
        throw timeoutErr;
      }
      throw err;
    })
    .finally(() => {
      clearTimeout(timer);
    });
}

/**
 * Fetch wrapper for PocketBase requests:
 * - Strips Content-Type from bodyless GET/HEAD requests to avoid unnecessary CORS preflights.
 * - Enforces an 8s timeout so a downed TrueNAS server fails over quickly instead of hanging.
 * - In local/AI Studio dev mode, falls back to the same-origin `/pb-api` Vite proxy if
 *   direct browser access to `:8443` fails at the network layer (e.g., Tailscale MagicDNS
 *   triggering Chrome Private Network Access or office firewall blocking port 8443).
 */
async function pocketBaseFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  const cleanInit = sanitizeGetHeaders(init);
  const proxyUrl = toDevProxyUrl(url);

  if (useDevProxyFallback && proxyUrl) {
    const res = await fetchWithTimeout(proxyUrl, cleanInit);
    if (res.status < 500) clearPocketBaseOutage();
    else markPocketBaseOutage();
    return res;
  }

  try {
    const res = await fetchWithTimeout(input, cleanInit);
    if (res.status < 500) clearPocketBaseOutage();
    else markPocketBaseOutage();
    return res;
  } catch (err: any) {
    if (proxyUrl) {
      try {
        const res = await fetchWithTimeout(proxyUrl, cleanInit);
        if (res.status < 500) {
          useDevProxyFallback = true;
          clearPocketBaseOutage();
        } else {
          markPocketBaseOutage();
        }
        return res;
      } catch (proxyErr) {
        throw proxyErr;
      }
    }
    throw err;
  }
}

export function getActivePocketBaseUrl(): string {
  return activePocketBaseUrl;
}

type PocketBaseAdminAuthListener = (authenticated: boolean, email: string | null) => void;
const adminAuthListeners = new Set<PocketBaseAdminAuthListener>();

function notifyPocketBaseAdminAuthChange(): void {
  const authed = isPocketBaseAdminAuthenticated();
  const email = getPocketBaseAdminEmail();
  adminAuthListeners.forEach((listener) => {
    try {
      listener(authed, email);
    } catch {}
  });
}

export function subscribePocketBaseAdminAuth(listener: PocketBaseAdminAuthListener): () => void {
  adminAuthListeners.add(listener);
  return () => {
    adminAuthListeners.delete(listener);
  };
}

export function setActivePocketBaseUrl(nextUrl: string): string {
  const parsed = parseValidHttpUrl(nextUrl);
  if (!parsed) {
    throw new Error('PocketBase server URL must be a valid http:// or https:// URL.');
  }
  if (parsed !== activePocketBaseUrl) {
    activePocketBaseUrl = parsed;
    pbInstance = null;
    useDevProxyFallback = false;
    clearPocketBaseStudentLookupCache();
    clearQuizBannerCache();
    notifyPocketBaseAdminAuthChange();
  }
  return activePocketBaseUrl;
}

/**
 * Returns the shared PocketBase SDK instance (configured from VITE_POCKETBASE_URL
 * or defaulting to DEFAULT_POCKETBASE_URL).
 * Never stores or hardcodes superuser credentials in client code.
 */
const ADMIN_REFRESH_INTERVAL_MS = 30 * 60 * 1000;
let lastAdminRefreshAt = 0;
let adminRefreshInFlight: Promise<boolean> | null = null;
let focusRefreshAttached = false;

/**
 * Silently refreshes an active PocketBase superuser token so the admin session
 * slides forward on every visit instead of expiring after 24 hours.
 */
export async function refreshPocketBaseAdminSession(force = false): Promise<boolean> {
  const client = pbInstance;
  if (!client || !client.authStore.isValid) return false;
  const now = Date.now();
  if (!force && now - lastAdminRefreshAt < ADMIN_REFRESH_INTERVAL_MS) {
    return true;
  }
  if (adminRefreshInFlight) {
    return adminRefreshInFlight;
  }
  adminRefreshInFlight = client
    .collection('_superusers')
    .authRefresh()
    .then(() => {
      lastAdminRefreshAt = Date.now();
      notifyPocketBaseAdminAuthChange();
      return true;
    })
    .catch((err: any) => {
      if (err?.status === 401 || err?.status === 403) {
        client.authStore.clear();
        notifyPocketBaseAdminAuthChange();
      }
      return false;
    })
    .finally(() => {
      adminRefreshInFlight = null;
    });
  return adminRefreshInFlight;
}

export function getPocketBaseClient(): PocketBase | null {
  if (!activePocketBaseUrl) {
    return null;
  }
  if (!pbInstance) {
    pbInstance = new PocketBase(activePocketBaseUrl, new LocalAuthStore(PB_ADMIN_STORAGE_KEY));
    pbInstance.autoCancellation(false);
    pbInstance.authStore.onChange(() => {
      notifyPocketBaseAdminAuthChange();
    });
    pbInstance.beforeSend = (url, options) => {
      const method = String(options.method || 'GET').toUpperCase();
      if ((method === 'GET' || method === 'HEAD') && !options.body && options.headers) {
        const nextHeaders = { ...(options.headers as Record<string, string>) };
        delete nextHeaders['Content-Type'];
        delete nextHeaders['content-type'];
        options.headers = nextHeaders;
      }
      options.fetch = pocketBaseFetch as typeof fetch;
      return { url, options };
    };
    if (pbInstance.authStore.isValid) {
      void refreshPocketBaseAdminSession();
    }
    if (typeof window !== 'undefined' && !focusRefreshAttached) {
      focusRefreshAttached = true;
      window.addEventListener('focus', () => {
        if (pbInstance?.authStore.isValid) {
          void refreshPocketBaseAdminSession();
        }
      });
    }
  }
  return pbInstance;
}

/**
 * Formats PocketBase ClientResponseError / network errors into a clear string
 * including HTTP status code, message, and per-field validation details.
 */
export function formatPocketBaseError(err: any): string {
  if (!err) return 'Unknown PocketBase error';
  const status = typeof err.status === 'number' && err.status > 0 ? `HTTP ${err.status}` : '';
  const responseObj = err.response && typeof err.response === 'object' ? err.response : err.data;
  const serverMessage =
    (typeof responseObj?.message === 'string' && responseObj.message.trim()) ||
    (typeof err.message === 'string' && err.message.trim()) ||
    String(err);

  const fieldData =
    responseObj?.data && typeof responseObj.data === 'object' && !Array.isArray(responseObj.data)
      ? (responseObj.data as Record<string, any>)
      : null;

  const fieldParts: string[] = [];
  if (fieldData) {
    for (const [field, detail] of Object.entries(fieldData)) {
      if (detail && typeof detail === 'object') {
        const msg = detail.message || detail.code || JSON.stringify(detail);
        fieldParts.push(`${field}: ${msg}`);
      } else if (detail !== undefined && detail !== null) {
        fieldParts.push(`${field}: ${String(detail)}`);
      }
    }
  }

  const prefix = status ? `[${status}] ` : '';
  const suffix = fieldParts.length > 0 ? ` (${fieldParts.join('; ')})` : '';
  return `${prefix}${serverMessage}${suffix}`;
}

/**
 * Authenticates an admin superuser directly against PocketBase (`_superusers`).
 * Token is kept strictly in JS memory for the active tab session.
 */
export async function loginPocketBaseAdmin(
  email: string,
  password: string,
  serverUrl?: string
): Promise<{ email: string; serverUrl: string }> {
  if (serverUrl && serverUrl.trim()) {
    setActivePocketBaseUrl(serverUrl);
  }
  const client = getPocketBaseClient();
  if (!client) {
    throw new Error('PocketBase URL is not configured.');
  }
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    throw new Error('Email and password are required.');
  }
  try {
    const authData = await client.collection('_superusers').authWithPassword(cleanEmail, password);
    lastAdminRefreshAt = Date.now();
    notifyPocketBaseAdminAuthChange();
    return {
      email: String(authData?.record?.email || cleanEmail),
      serverUrl: activePocketBaseUrl,
    };
  } catch (err) {
    throw new Error(formatPocketBaseError(err));
  }
}

export function logoutPocketBaseAdmin(): void {
  const client = getPocketBaseClient();
  if (client) {
    client.authStore.clear();
  }
  notifyPocketBaseAdminAuthChange();
}

export function isPocketBaseAdminAuthenticated(): boolean {
  const client = getPocketBaseClient();
  return Boolean(client && client.authStore.isValid);
}

export function getPocketBaseAdminEmail(): string | null {
  const client = getPocketBaseClient();
  if (!client || !client.authStore.isValid) return null;
  const record = client.authStore.record as Record<string, any> | null;
  return record && typeof record.email === 'string' ? record.email : null;
}

function requireAdminClient(actionLabel: string): PocketBase {
  const client = getPocketBaseClient();
  if (!client || !client.authStore.isValid) {
    throw new Error(`PocketBase admin session is required to ${actionLabel}.`);
  }
  return client;
}

const VALID_ANNOUNCEMENT_TYPES = new Set<Announcement['type']>(['info', 'test_date', 'holiday', 'urgent']);
const VALID_RESOURCE_TYPES = new Set<Resource['type']>(['youtube', 'local_image', 'local_video', 'document']);

function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function toTimestampMs(value: any): number {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  const parsed = Date.parse(String(value));
  return Number.isNaN(parsed) ? 0 : parsed;
}

function sortByNewest<T>(items: T[], getDate: (item: T) => any): T[] {
  return [...items].sort((a, b) => toTimestampMs(getDate(b)) - toTimestampMs(getDate(a)));
}

function extractRecordJson(record: RecordModel): Record<string, any> {
  if (record.data && typeof record.data === 'object' && !Array.isArray(record.data)) {
    return record.data as Record<string, any>;
  }
  if (typeof record.data === 'string' && record.data.trim()) {
    try {
      const parsed = JSON.parse(record.data);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      return {};
    }
  }
  return {};
}

async function findRecordIdByLegacyOrPbId(
  client: PocketBase,
  collectionName: string,
  idOrLegacyId: string
): Promise<string | null> {
  try {
    const filter = client.filter('legacyId = {:id} || id = {:id}', { id: idOrLegacyId });
    const found = await client.collection(collectionName).getFirstListItem(filter);
    return found?.id || null;
  } catch {
    return null;
  }
}

async function upsertByLegacyId(
  client: PocketBase,
  collectionName: string,
  legacyId: string,
  payload: Record<string, any>
): Promise<void> {
  const existingPbId = await findRecordIdByLegacyOrPbId(client, collectionName, legacyId);
  if (existingPbId) {
    await client.collection(collectionName).update(existingPbId, payload);
  } else {
    await client.collection(collectionName).create(payload);
  }
}

async function deleteByLegacyId(
  client: PocketBase,
  collectionName: string,
  idOrLegacyId: string
): Promise<void> {
  const existingPbId = await findRecordIdByLegacyOrPbId(client, collectionName, idOrLegacyId);
  if (existingPbId) {
    await client.collection(collectionName).delete(existingPbId);
  }
}

function mapPocketBaseAnnouncement(record: RecordModel): Announcement {
  const rawType = typeof record.type === 'string' ? record.type.trim().toLowerCase() : 'info';
  const type: Announcement['type'] = VALID_ANNOUNCEMENT_TYPES.has(rawType as Announcement['type'])
    ? (rawType as Announcement['type'])
    : 'info';

  const bodyText =
    typeof record.content === 'string' && record.content.length > 0
      ? record.content
      : typeof record.message === 'string'
        ? record.message
        : '';

  return {
    id: (typeof record.legacyId === 'string' && record.legacyId) || record.id,
    title: typeof record.title === 'string' ? record.title : '',
    content: bodyText,
    type,
    eventDate: typeof record.eventDate === 'string' && record.eventDate ? record.eventDate : undefined,
    createdAt:
      (typeof record.createdAt === 'string' && record.createdAt) ||
      (typeof record.created === 'string' && record.created) ||
      new Date().toISOString(),
  };
}

function mapPocketBasePost(record: RecordModel): Post {
  const tagsRaw = record.tags;
  const tags: string[] = Array.isArray(tagsRaw)
    ? tagsRaw.map((t) => String(t))
    : typeof tagsRaw === 'string' && tagsRaw.trim()
      ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean)
      : [];

  const created =
    (typeof record.createdAt === 'string' && record.createdAt) ||
    (typeof record.created === 'string' && record.created) ||
    new Date().toISOString();

  const updated =
    (typeof record.updatedAt === 'string' && record.updatedAt) ||
    (typeof record.updated === 'string' && record.updated) ||
    created;

  return {
    id: (typeof record.legacyId === 'string' && record.legacyId) || record.id,
    title: typeof record.title === 'string' ? record.title : '',
    bibleBook: typeof record.bibleBook === 'string' ? record.bibleBook : 'Genesis',
    bibleChapter: Number(record.bibleChapter) || 1,
    content: typeof record.content === 'string' ? record.content : '',
    contentTamil: typeof record.contentTamil === 'string' && record.contentTamil ? record.contentTamil : undefined,
    outlineKids: typeof record.outlineKids === 'string' && record.outlineKids ? record.outlineKids : undefined,
    outlineKidsTamil:
      typeof record.outlineKidsTamil === 'string' && record.outlineKidsTamil ? record.outlineKidsTamil : undefined,
    tags,
    authorId: typeof record.authorId === 'string' ? record.authorId : '',
    createdAt: created,
    updatedAt: updated,
  };
}

function mapPocketBaseResource(record: RecordModel): Resource | null {
  const rawUrl = typeof record.url === 'string' ? record.url.trim() : '';
  if (!isSafeExternalUrl(rawUrl)) {
    return null;
  }

  const rawType = typeof record.type === 'string' ? record.type.trim().toLowerCase() : 'youtube';
  const type: Resource['type'] = VALID_RESOURCE_TYPES.has(rawType as Resource['type'])
    ? (rawType as Resource['type'])
    : 'youtube';

  return {
    id: (typeof record.legacyId === 'string' && record.legacyId) || record.id,
    title: typeof record.title === 'string' ? record.title : '',
    type,
    url: rawUrl,
    description: typeof record.description === 'string' ? record.description : '',
    createdAt:
      (typeof record.createdAt === 'string' && record.createdAt) ||
      (typeof record.created === 'string' && record.created) ||
      new Date().toISOString(),
  };
}

function mapPocketBaseQuizDefinition(record: RecordModel): QuizDefinition {
  const data = extractRecordJson(record);
  return {
    ...data,
    id: (typeof record.legacyId === 'string' && record.legacyId) || data.id || record.id,
    title: (typeof record.title === 'string' && record.title) || data.title || '',
    durationMinutes:
      typeof data.durationMinutes === 'number' ? data.durationMinutes : Number(record.durationMinutes) || 0,
    questions: Array.isArray(data.questions) ? data.questions : [],
    status: (record.status as QuizDefinition['status']) || data.status || 'active',
    isOffline: typeof data.isOffline === 'boolean' ? data.isOffline : Boolean(record.isOffline),
    resultsReleased:
      typeof data.resultsReleased === 'boolean' ? data.resultsReleased : Boolean(record.resultsReleased),
    isPaused: typeof data.isPaused === 'boolean' ? data.isPaused : Boolean(record.isPaused),
    hideMarksFromStudents:
      typeof data.hideMarksFromStudents === 'boolean'
        ? data.hideMarksFromStudents
        : Boolean(record.hideMarksFromStudents),
    createdAt: data.createdAt || record.created || new Date().toISOString(),
  } as QuizDefinition;
}

function mapPocketBaseOfflineTestSet(record: RecordModel): OfflineTestSet {
  const data = extractRecordJson(record);
  return {
    ...data,
    id: (typeof record.legacyId === 'string' && record.legacyId) || data.id || record.id,
    title: (typeof record.title === 'string' && record.title) || data.title || '',
    testType: (record.testType as OfflineTestSet['testType']) || data.testType || 'mcq',
    questions: Array.isArray(data.questions) ? data.questions : [],
    createdAt: data.createdAt || record.created || new Date().toISOString(),
  } as OfflineTestSet;
}

function mapPocketBaseOfflineStudentResult(record: RecordModel): OfflineStudentResult {
  const data = extractRecordJson(record);
  return {
    ...data,
    id: (typeof record.legacyId === 'string' && record.legacyId) || data.id || record.id,
    testSetId: (typeof record.testSetId === 'string' && record.testSetId) || data.testSetId || '',
    registrationNumber:
      (typeof record.registrationNumber === 'string' && record.registrationNumber) ||
      data.registrationNumber ||
      '',
    name: (typeof record.name === 'string' && record.name) || data.name || '',
    internals: data.internals && typeof data.internals === 'object' ? data.internals : {},
    answers: data.answers && typeof data.answers === 'object' ? data.answers : {},
    offlineScore: typeof data.offlineScore === 'number' ? data.offlineScore : Number(record.offlineScore) || 0,
    totalScore: typeof data.totalScore === 'number' ? data.totalScore : Number(record.totalScore) || 0,
    createdAt: data.createdAt || record.created || new Date().toISOString(),
  } as OfflineStudentResult;
}

function mapPocketBaseQuizAttempt(record: RecordModel): QuizAttempt {
  const data = extractRecordJson(record);
  return {
    ...data,
    id: (typeof record.legacyId === 'string' && record.legacyId) || data.id || record.id,
    quizId: (typeof record.quizId === 'string' && record.quizId) || data.quizId || '',
    registrationNumber:
      (typeof record.registrationNumber === 'string' && record.registrationNumber) ||
      data.registrationNumber ||
      '',
    studentName: (typeof record.studentName === 'string' && record.studentName) || data.studentName || '',
    startTime: Number(data.startTime) || 0,
    remainingSeconds: Number(data.remainingSeconds) || 0,
    answers: data.answers && typeof data.answers === 'object' ? data.answers : {},
    isCompleted: typeof data.isCompleted === 'boolean' ? data.isCompleted : Boolean(record.isCompleted),
    score: typeof data.score === 'number' ? data.score : Number(record.score) || 0,
    totalMarks: typeof data.totalMarks === 'number' ? data.totalMarks : Number(record.totalMarks) || 0,
    lastUpdatedAt: data.lastUpdatedAt || record.updated || new Date().toISOString(),
  } as QuizAttempt;
}

function mapPocketBaseQuizResult(record: RecordModel): QuizResult {
  const data = extractRecordJson(record);
  return {
    ...data,
    id: (typeof record.legacyId === 'string' && record.legacyId) || data.id || record.id,
    registrationNumber:
      (typeof record.registrationNumber === 'string' && record.registrationNumber) ||
      data.registrationNumber ||
      '',
    studentName: (typeof record.studentName === 'string' && record.studentName) || data.studentName || '',
    quizTitle: (typeof record.quizTitle === 'string' && record.quizTitle) || data.quizTitle || '',
    score: typeof data.score === 'number' ? data.score : Number(record.score) || 0,
    totalMarks: typeof data.totalMarks === 'number' ? data.totalMarks : Number(record.totalMarks) || 0,
    remarks: typeof data.remarks === 'string' ? data.remarks : '',
    answers: Array.isArray(data.answers) ? data.answers : [],
    createdAt: data.createdAt || record.created || new Date().toISOString(),
  } as QuizResult;
}

function mapPocketBaseTomorrowExamResult(record: RecordModel): TomorrowExamResult {
  const data = extractRecordJson(record);
  return {
    ...data,
    id: (typeof record.legacyId === 'string' && record.legacyId) || data.id || record.id,
    registrationNumber:
      (typeof record.registrationNumber === 'string' && record.registrationNumber) ||
      data.registrationNumber ||
      '',
    studentName: (typeof record.studentName === 'string' && record.studentName) || data.studentName || '',
    answers: data.answers && typeof data.answers === 'object' ? data.answers : {},
    score: typeof data.score === 'number' ? data.score : Number(record.score) || 0,
    percentage: typeof data.percentage === 'number' ? data.percentage : Number(record.percentage) || 0,
    correctCount: Number(data.correctCount) || 0,
    incorrectCount: Number(data.incorrectCount) || 0,
    unattemptedCount: Number(data.unattemptedCount) || 0,
    createdAt: data.createdAt || record.created || new Date().toISOString(),
  } as TomorrowExamResult;
}

function mapPocketBaseConsolidatedGrade(record: RecordModel): ConsolidatedGrade {
  const data = extractRecordJson(record);
  return {
    ...data,
    id: (typeof record.legacyId === 'string' && record.legacyId) || data.id || record.id,
    registrationNumber:
      (typeof record.registrationNumber === 'string' && record.registrationNumber) ||
      data.registrationNumber ||
      '',
    name: (typeof record.name === 'string' && record.name) || data.name || '',
    totalScore: typeof data.totalScore === 'number' ? data.totalScore : Number(record.totalScore) || 0,
    createdAt: data.createdAt || record.created || new Date().toISOString(),
  } as ConsolidatedGrade;
}

function mapPocketBaseHelplineRequest(record: RecordModel): HelplineRequest {
  const data = extractRecordJson(record);
  return {
    ...data,
    id: (typeof record.legacyId === 'string' && record.legacyId) || data.id || record.id,
    enteredName: (typeof record.enteredName === 'string' && record.enteredName) || data.enteredName || '',
    enteredPhone: (typeof record.enteredPhone === 'string' && record.enteredPhone) || data.enteredPhone || '',
    group: record.group === 'B' || data.group === 'B' ? 'B' : 'A',
    isVerified: typeof data.isVerified === 'boolean' ? data.isVerified : Boolean(record.isVerified),
    createdAt: data.createdAt || record.created || new Date().toISOString(),
  } as HelplineRequest;
}

// ===========================================================================
// GROUP A READERS & WRITERS (Public Announcements & Exam Settings)
// Note: No `sort: '-created'` / `sort: '-updated'` parameters are passed to
// PocketBase so v0.23+ collections without explicit autodate fields never fail.
// ===========================================================================

export async function getPocketBaseAnnouncements(): Promise<Announcement[]> {
  const client = getPocketBaseClient();
  if (!client) {
    throw new Error('PocketBase client is not configured.');
  }

  const records = await client.collection('announcements').getFullList();
  return sortByNewest(records.map(mapPocketBaseAnnouncement), (item) => item.createdAt);
}

export async function getPocketBasePosts(): Promise<Post[]> {
  const client = getPocketBaseClient();
  if (!client) {
    throw new Error('PocketBase client is not configured.');
  }

  const records = await client.collection('posts').getFullList();
  return sortByNewest(records.map(mapPocketBasePost), (item) => item.createdAt);
}

export async function getPocketBaseResources(): Promise<Resource[]> {
  const client = getPocketBaseClient();
  if (!client) {
    throw new Error('PocketBase client is not configured.');
  }

  const records = await client.collection('resources').getFullList();
  const mapped = records
    .map(mapPocketBaseResource)
    .filter((item): item is Resource => item !== null);
  return sortByNewest(mapped, (item) => item.createdAt);
}

export async function getPocketBaseQuizBannerSettings(): Promise<Partial<QuizBannerSettings> | null> {
  if (quizBannerCache && quizBannerCache.expiresAt > Date.now()) {
    return quizBannerCache.value;
  }
  if (quizBannerInFlight) {
    return quizBannerInFlight;
  }

  const client = getPocketBaseClient();
  if (!client) {
    throw new Error('PocketBase client is not configured.');
  }

  quizBannerInFlight = (async () => {
    const list = await client.collection('exam_settings').getList(1, 1, {
      filter: 'key="quiz_banner"',
      skipTotal: true,
    });
    const record = list?.items?.[0] || null;
    if (!record) {
      quizBannerCache = { value: null, expiresAt: Date.now() + QUIZ_BANNER_CACHE_TTL_MS };
      return null;
    }

    const payload = extractRecordJson(record);
    const source = Object.keys(payload).length > 0 ? payload : (record as Record<string, any>);

    const result: Partial<QuizBannerSettings> = {};
    if (typeof source.enabled === 'boolean') result.enabled = source.enabled;
    if (typeof source.titleEn === 'string') result.titleEn = source.titleEn;
    if (typeof source.titleTa === 'string') result.titleTa = source.titleTa;
    if (typeof source.whatsappEnabled === 'boolean') result.whatsappEnabled = source.whatsappEnabled;
    if (typeof source.whatsappNumber === 'string') result.whatsappNumber = source.whatsappNumber;
    if (typeof source.whatsappMessage === 'string') result.whatsappMessage = source.whatsappMessage;

    const finalVal = Object.keys(result).length > 0 ? result : null;
    quizBannerCache = { value: finalVal, expiresAt: Date.now() + QUIZ_BANNER_CACHE_TTL_MS };
    return finalVal;
  })().finally(() => {
    quizBannerInFlight = null;
  });

  return quizBannerInFlight;
}

export async function savePocketBasePost(post: Post): Promise<void> {
  const client = requireAdminClient('save posts');
  const payload = {
    legacyId: post.id,
    title: post.title,
    bibleBook: post.bibleBook,
    bibleChapter: Number(post.bibleChapter) || 1,
    content: post.content,
    contentTamil: post.contentTamil || '',
    outlineKids: post.outlineKids || '',
    outlineKidsTamil: post.outlineKidsTamil || '',
    tags: Array.isArray(post.tags) ? post.tags : [],
    authorId: post.authorId || '',
  };
  await upsertByLegacyId(client, 'posts', post.id, payload);
}

export async function deletePocketBasePost(id: string): Promise<void> {
  const client = requireAdminClient('delete posts');
  await deleteByLegacyId(client, 'posts', id);
}

export async function savePocketBaseResource(resource: Resource): Promise<void> {
  const client = requireAdminClient('save resources');
  if (!isSafeExternalUrl(resource.url)) {
    throw new Error('Resource URL must use http://, https://, or a safe relative path.');
  }
  const payload = {
    legacyId: resource.id,
    title: resource.title,
    type: resource.type,
    url: resource.url.trim(),
    description: resource.description || '',
  };
  await upsertByLegacyId(client, 'resources', resource.id, payload);
}

export async function deletePocketBaseResource(id: string): Promise<void> {
  const client = requireAdminClient('delete resources');
  await deleteByLegacyId(client, 'resources', id);
}

export async function savePocketBaseAnnouncement(announcement: Announcement): Promise<void> {
  const client = requireAdminClient('save announcements');
  const payload = {
    legacyId: announcement.id,
    title: announcement.title,
    message: announcement.content,
    content: announcement.content,
    type: announcement.type || 'info',
    eventDate: announcement.eventDate || '',
  };
  await upsertByLegacyId(client, 'announcements', announcement.id, payload);
}

export async function deletePocketBaseAnnouncement(id: string): Promise<void> {
  const client = requireAdminClient('delete announcements');
  await deleteByLegacyId(client, 'announcements', id);
}

export async function savePocketBaseQuizBannerSettings(settings: QuizBannerSettings): Promise<void> {
  const client = requireAdminClient('save exam settings');

  let existingId: string | null = null;
  try {
    const existing = await client.collection('exam_settings').getFirstListItem('key="quiz_banner"');
    existingId = existing?.id || null;
  } catch {
    existingId = null;
  }

  const payload = {
    key: 'quiz_banner',
    data: settings,
  };

  if (existingId) {
    await client.collection('exam_settings').update(existingId, payload);
  } else {
    await client.collection('exam_settings').create(payload);
  }
  clearQuizBannerCache();
}

export async function syncPostsToPocketBase(posts: Post[]): Promise<{ synced: number; failed: number }> {
  let synced = 0;
  let failed = 0;
  for (const post of posts) {
    try {
      await savePocketBasePost(post);
      synced++;
    } catch (err) {
      console.warn(`Failed syncing post "${post.title}" to PocketBase:`, err);
      failed++;
    }
  }
  return { synced, failed };
}

// ===========================================================================
// SECURE STUDENT PORTAL HOOK CALLERS (pb_hooks/student_portal.pb.js)
// Used when browsing as a student / non-superuser against locked collections.
// ===========================================================================

export interface StudentPortalResultsPayload {
  registrationNumber: string;
  offlineStudentResults: OfflineStudentResult[];
  offlineTestSets: OfflineTestSet[];
  quizAttempts: QuizAttempt[];
  quizResult: QuizResult | null;
  tomorrowExamResult: TomorrowExamResult | null;
  consolidatedGrades: ConsolidatedGrade[];
}

interface StudentLookupCacheEntry {
  data: StudentPortalResultsPayload;
  expiresAt: number;
}

const STUDENT_LOOKUP_CACHE_TTL_MS = 15_000;
const studentLookupCache = new Map<string, StudentLookupCacheEntry>();
let lastScopedOfflineTestSets: OfflineTestSet[] = [];

export function clearPocketBaseStudentLookupCache(): void {
  studentLookupCache.clear();
  lastScopedOfflineTestSets = [];
}

export function getCachedPocketBaseStudentOfflineTestSets(): OfflineTestSet[] {
  return lastScopedOfflineTestSets;
}

async function callPocketBaseHook<T>(
  path: string,
  options: { method: 'GET' | 'POST'; body?: Record<string, any> }
): Promise<T> {
  if (!activePocketBaseUrl) {
    throw new Error('PocketBase URL is not configured.');
  }
  const res = await pocketBaseFetch(`${activePocketBaseUrl}${path}`, {
    method: options.method,
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errJson = await res.json();
      if (errJson?.error) detail = String(errJson.error);
      else if (errJson?.message) detail = String(errJson.message);
    } catch {}
    const err = new Error(`PocketBase hook ${path} failed (${res.status}): ${detail}`);
    (err as any).status = res.status;
    throw err;
  }
  return (await res.json()) as T;
}

export async function fetchPocketBasePublicQuizzes(): Promise<QuizDefinition[]> {
  const res = await callPocketBaseHook<{ quizzes?: QuizDefinition[] }>('/api/elbethel/public-quizzes', {
    method: 'GET',
  });
  const list = Array.isArray(res.quizzes) ? res.quizzes : [];
  return sortByNewest(list, (item) => item.createdAt);
}

export async function fetchPocketBasePublicQuiz(legacyId: string): Promise<QuizDefinition | null> {
  const cleanId = legacyId.trim();
  if (!cleanId) return null;
  try {
    const res = await callPocketBaseHook<{ quiz?: QuizDefinition }>(
      `/api/elbethel/public-quiz/${encodeURIComponent(cleanId)}`,
      { method: 'GET' }
    );
    return res.quiz || null;
  } catch (err: any) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function fetchPocketBaseStudentResults(regNum: string): Promise<StudentPortalResultsPayload> {
  const cleanReg = regNum.trim();
  const cacheKey = cleanReg.toUpperCase();
  const cached = studentLookupCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    lastScopedOfflineTestSets = cached.data.offlineTestSets || [];
    return cached.data;
  }

  const data = await callPocketBaseHook<StudentPortalResultsPayload>('/api/elbethel/student-results', {
    method: 'POST',
    body: { registrationNumber: cleanReg },
  });

  const normalized: StudentPortalResultsPayload = {
    registrationNumber: data.registrationNumber || cleanReg,
    offlineStudentResults: sortByNewest(
      Array.isArray(data.offlineStudentResults) ? data.offlineStudentResults : [],
      (r) => r.createdAt
    ),
    offlineTestSets: sortByNewest(
      Array.isArray(data.offlineTestSets) ? data.offlineTestSets : [],
      (s) => s.createdAt
    ),
    quizAttempts: sortByNewest(
      Array.isArray(data.quizAttempts) ? data.quizAttempts : [],
      (a) => a.lastUpdatedAt
    ),
    quizResult: data.quizResult || null,
    tomorrowExamResult: data.tomorrowExamResult || null,
    consolidatedGrades: sortByNewest(
      Array.isArray(data.consolidatedGrades) ? data.consolidatedGrades : [],
      (g) => g.createdAt
    ),
  };

  studentLookupCache.set(cacheKey, {
    data: normalized,
    expiresAt: Date.now() + STUDENT_LOOKUP_CACHE_TTL_MS,
  });
  lastScopedOfflineTestSets = normalized.offlineTestSets;
  return normalized;
}

export async function fetchPocketBaseQuizAttemptViaHook(attemptId: string): Promise<QuizAttempt | null> {
  const res = await callPocketBaseHook<{
    attempt?: QuizAttempt | null;
    answerKeys?: Record<number, string>;
    explanations?: Record<number, string>;
  }>('/api/elbethel/quiz-attempt', {
    method: 'POST',
    body: { action: 'get', attemptId: attemptId.trim() },
  });
  if (!res.attempt) return null;
  const enriched: QuizAttempt = { ...res.attempt };
  if (res.answerKeys && typeof res.answerKeys === 'object') {
    enriched.answerKeys = res.answerKeys;
  }
  if (res.explanations && typeof res.explanations === 'object') {
    enriched.explanations = res.explanations;
  }
  return enriched;
}

export async function savePocketBaseQuizAttemptViaHook(attempt: QuizAttempt): Promise<QuizAttempt> {
  const { answerKeys: _ak, explanations: _ex, ...attemptToSend } = attempt;
  const res = await callPocketBaseHook<{
    attempt: QuizAttempt;
    answerKeys?: Record<number, string>;
    explanations?: Record<number, string>;
  }>('/api/elbethel/quiz-attempt', {
    method: 'POST',
    body: { action: 'save', attempt: attemptToSend },
  });
  if (attempt.registrationNumber) {
    studentLookupCache.delete(attempt.registrationNumber.trim().toUpperCase());
  }
  const base = res.attempt || attempt;
  const enriched: QuizAttempt = { ...base };
  if (res.answerKeys && typeof res.answerKeys === 'object') {
    enriched.answerKeys = res.answerKeys;
  }
  if (res.explanations && typeof res.explanations === 'object') {
    enriched.explanations = res.explanations;
  }
  return enriched;
}

export async function submitPocketBaseHelplineViaHook(requestData: HelplineRequest): Promise<void> {
  await callPocketBaseHook<{ ok: boolean }>('/api/elbethel/helpline', {
    method: 'POST',
    body: {
      id: requestData.id,
      enteredName: requestData.enteredName,
      enteredPhone: requestData.enteredPhone,
      enteredEmail: requestData.enteredEmail,
      group: requestData.group,
      matchedId: requestData.matchedId ?? null,
      matchedName: requestData.matchedName ?? null,
      isVerified: Boolean(requestData.isVerified),
    },
  });
}

// ===========================================================================
// ADMIN DIRECT SDK CRUD FOR LOCKED GROUP B & GROUP C COLLECTIONS
// Only invoked when isPocketBaseAdminAuthenticated() is true.
// ===========================================================================

// --- exam_secrets (tomorrow_answer_key) ---

export async function getPocketBaseTomorrowAnswerKey(): Promise<Record<string, string> | null> {
  const client = requireAdminClient('read exam secrets');
  try {
    const rec = await client.collection('exam_secrets').getFirstListItem('key="tomorrow_answer_key"');
    const data = extractRecordJson(rec);
    if (data.keyMap && typeof data.keyMap === 'object') {
      return data.keyMap as Record<string, string>;
    }
    return Object.keys(data).length > 0 ? (data as Record<string, string>) : null;
  } catch (err: any) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function savePocketBaseTomorrowAnswerKey(keyMap: Record<string, string>): Promise<void> {
  const client = requireAdminClient('save exam secrets');
  let existingId: string | null = null;
  try {
    const existing = await client.collection('exam_secrets').getFirstListItem('key="tomorrow_answer_key"');
    existingId = existing?.id || null;
  } catch {
    existingId = null;
  }
  const payload = {
    key: 'tomorrow_answer_key',
    data: { keyMap },
  };
  if (existingId) {
    await client.collection('exam_secrets').update(existingId, payload);
  } else {
    await client.collection('exam_secrets').create(payload);
  }
}

// --- quiz_definitions ---

export async function getPocketBaseAdminQuizDefinitions(): Promise<QuizDefinition[]> {
  const client = requireAdminClient('list quiz definitions');
  const records = await client.collection('quiz_definitions').getFullList();
  return sortByNewest(records.map(mapPocketBaseQuizDefinition), (item) => item.createdAt);
}

export async function getPocketBaseAdminQuizDefinition(id: string): Promise<QuizDefinition | null> {
  const client = requireAdminClient('read quiz definition');
  try {
    const filter = client.filter('legacyId = {:id} || id = {:id}', { id: id.trim() });
    const rec = await client.collection('quiz_definitions').getFirstListItem(filter);
    return mapPocketBaseQuizDefinition(rec);
  } catch (err: any) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function savePocketBaseQuizDefinition(quiz: QuizDefinition): Promise<void> {
  const client = requireAdminClient('save quiz definition');
  const legacyId = String(quiz.id || '').trim();
  if (!legacyId) {
    throw new Error('Quiz definition is missing a valid id.');
  }
  const cleanQuiz = JSON.parse(JSON.stringify(quiz));
  const payload = {
    legacyId,
    title: quiz.title || legacyId,
    durationMinutes: Number(quiz.durationMinutes) || 0,
    status: quiz.status || 'active',
    isOffline: Boolean(quiz.isOffline),
    resultsReleased: Boolean(quiz.resultsReleased),
    isPaused: Boolean(quiz.isPaused),
    hideMarksFromStudents: Boolean(quiz.hideMarksFromStudents),
    data: cleanQuiz,
  };
  await upsertByLegacyId(client, 'quiz_definitions', legacyId, payload);
}

export async function deletePocketBaseQuizDefinition(id: string): Promise<void> {
  const client = requireAdminClient('delete quiz definition');
  await deleteByLegacyId(client, 'quiz_definitions', id);
}

// --- offline_test_sets ---

export async function getPocketBaseAdminOfflineTestSets(): Promise<OfflineTestSet[]> {
  const client = requireAdminClient('list offline test sets');
  const records = await client.collection('offline_test_sets').getFullList();
  return sortByNewest(records.map(mapPocketBaseOfflineTestSet), (item) => item.createdAt);
}

export async function savePocketBaseOfflineTestSet(testSet: OfflineTestSet): Promise<void> {
  const client = requireAdminClient('save offline test set');
  const legacyId = String(testSet.id || '').trim();
  if (!legacyId) {
    throw new Error('Offline test set is missing a valid id.');
  }
  const cleanSet = JSON.parse(JSON.stringify(testSet));
  const payload = {
    legacyId,
    title: testSet.title || legacyId,
    testType: testSet.testType || 'mcq',
    data: cleanSet,
  };
  await upsertByLegacyId(client, 'offline_test_sets', legacyId, payload);
}

export async function deletePocketBaseOfflineTestSet(id: string): Promise<void> {
  const client = requireAdminClient('delete offline test set');
  await deleteByLegacyId(client, 'offline_test_sets', id);
}

// --- offline_student_results ---

export async function getPocketBaseAdminOfflineStudentResults(testSetId?: string): Promise<OfflineStudentResult[]> {
  const client = requireAdminClient('list offline student results');
  const options: Record<string, any> = {};
  if (testSetId) {
    options.filter = client.filter('testSetId = {:tsId}', { tsId: testSetId });
  }
  const records = await client.collection('offline_student_results').getFullList(options);
  return sortByNewest(records.map(mapPocketBaseOfflineStudentResult), (item) => item.createdAt);
}

export async function getPocketBaseAdminOfflineStudentResultsByStudent(regNum: string): Promise<OfflineStudentResult[]> {
  const client = requireAdminClient('read offline student results');
  const clean = regNum.trim();
  const filter = client.filter(
    'registrationNumber = {:reg} || registrationNumber = {:regUpper} || registrationNumber = {:regLower}',
    { reg: clean, regUpper: clean.toUpperCase(), regLower: clean.toLowerCase() }
  );
  const records = await client.collection('offline_student_results').getFullList({ filter });
  return sortByNewest(records.map(mapPocketBaseOfflineStudentResult), (item) => item.createdAt);
}

export async function savePocketBaseOfflineStudentResult(result: OfflineStudentResult): Promise<void> {
  const client = requireAdminClient('save offline student result');
  const legacyId = String(result.id || '').trim();
  if (!legacyId) {
    throw new Error('Offline student result is missing a valid id.');
  }
  const cleanResult = JSON.parse(JSON.stringify(result));
  const payload = {
    legacyId,
    testSetId: String(result.testSetId || 'unknown_test').trim(),
    registrationNumber: String(result.registrationNumber || legacyId).trim(),
    name: result.name || '',
    offlineScore: Number(result.offlineScore) || 0,
    totalScore: Number(result.totalScore) || 0,
    data: cleanResult,
  };
  await upsertByLegacyId(client, 'offline_student_results', legacyId, payload);
  if (result.registrationNumber) {
    studentLookupCache.delete(result.registrationNumber.trim().toUpperCase());
  }
}

export async function updatePocketBaseOfflineStudentResult(id: string, patch: Record<string, any>): Promise<void> {
  const client = requireAdminClient('update offline student result');
  const filter = client.filter('legacyId = {:id} || id = {:id}', { id });
  const existing = await client.collection('offline_student_results').getFirstListItem(filter);
  const current = mapPocketBaseOfflineStudentResult(existing);
  const normalizedPatch: Record<string, any> = {};
  for (const [k, v] of Object.entries(patch || {})) {
    normalizedPatch[k] = v instanceof Date ? v.toISOString() : v;
  }
  const merged: OfflineStudentResult = { ...current, ...normalizedPatch };
  await savePocketBaseOfflineStudentResult(merged);
}

export async function deletePocketBaseOfflineStudentResult(id: string): Promise<void> {
  const client = requireAdminClient('delete offline student result');
  await deleteByLegacyId(client, 'offline_student_results', id);
  studentLookupCache.clear();
}

// --- quiz_attempts ---

export async function getPocketBaseAdminQuizAttempts(quizId?: string): Promise<QuizAttempt[]> {
  const client = requireAdminClient('list quiz attempts');
  const options: Record<string, any> = {};
  const cleanQuizId = quizId ? quizId.trim() : '';
  if (cleanQuizId) {
    options.filter = client.filter('quizId = {:qId} || legacyId ~ {:prefix}', {
      qId: cleanQuizId,
      prefix: `${cleanQuizId}_`,
    });
  }
  const records = await client.collection('quiz_attempts').getFullList(options);
  const mapped = records.map(mapPocketBaseQuizAttempt);
  const filtered = cleanQuizId
    ? mapped.filter((a) => a.quizId === cleanQuizId || String(a.id || '').startsWith(`${cleanQuizId}_`))
    : mapped;
  return sortByNewest(filtered, (item) => item.lastUpdatedAt);
}

export async function getPocketBaseAdminQuizAttempt(id: string): Promise<QuizAttempt | null> {
  const client = requireAdminClient('read quiz attempt');
  try {
    const filter = client.filter('legacyId = {:id} || id = {:id}', { id: id.trim() });
    const rec = await client.collection('quiz_attempts').getFirstListItem(filter);
    return mapPocketBaseQuizAttempt(rec);
  } catch (err: any) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function getPocketBaseAdminQuizAttemptsByStudent(regNum: string): Promise<QuizAttempt[]> {
  const client = requireAdminClient('read student quiz attempts');
  const clean = regNum.trim();
  const filter = client.filter(
    'registrationNumber = {:reg} || registrationNumber = {:regUpper} || registrationNumber = {:regLower}',
    { reg: clean, regUpper: clean.toUpperCase(), regLower: clean.toLowerCase() }
  );
  const records = await client.collection('quiz_attempts').getFullList({ filter });
  return sortByNewest(records.map(mapPocketBaseQuizAttempt), (item) => item.lastUpdatedAt);
}

function countNonEmptyAnswers(answers?: Record<number, string> | Record<string, string>): number {
  if (!answers || typeof answers !== 'object') return 0;
  return Object.values(answers).filter((v) => v !== undefined && v !== null && String(v).trim() !== '' && String(v).trim().toUpperCase() !== 'BLANK').length;
}

export async function savePocketBaseAdminQuizAttempt(
  attempt: QuizAttempt,
  options?: { allowOverwriteCompleted?: boolean }
): Promise<QuizAttempt> {
  const client = requireAdminClient('save quiz attempt');
  const legacyId = String(attempt.id || '').trim();
  if (!legacyId) {
    throw new Error('Quiz attempt is missing a valid id.');
  }

  // Defensive guard: never overwrite an already-completed attempt (or an in-progress attempt with saved answers)
  // with an uncompleted or blank attempt unless the admin explicitly requested an unlock.
  if (!attempt.isCompleted && !options?.allowOverwriteCompleted) {
    try {
      const existing = await getPocketBaseAdminQuizAttempt(legacyId);
      if (existing) {
        if (existing.isCompleted) {
          console.warn(`[PocketBase] Blocked overwriting completed attempt "${legacyId}" with an uncompleted attempt.`);
          return existing;
        }
        const incomingAnswerCount = countNonEmptyAnswers(attempt.answers);
        const existingAnswerCount = countNonEmptyAnswers(existing.answers);
        if (incomingAnswerCount === 0 && existingAnswerCount > 0) {
          console.warn(`[PocketBase] Blocked overwriting in-progress attempt "${legacyId}" (${existingAnswerCount} answers) with a blank attempt.`);
          return existing;
        }
      }
    } catch {
      // Ignore lookup error and proceed to save
    }
  }

  const { answerKeys: _ak, explanations: _ex, ...attemptWithoutTransient } = attempt;
  const cleanAttempt = JSON.parse(JSON.stringify(attemptWithoutTransient));
  const payload = {
    legacyId,
    quizId: String(attempt.quizId || 'unknown_quiz').trim(),
    registrationNumber: String(attempt.registrationNumber || legacyId).trim(),
    studentName: attempt.studentName || '',
    isCompleted: Boolean(attempt.isCompleted),
    score: Number(attempt.score) || 0,
    totalMarks: Number(attempt.totalMarks) || 0,
    data: cleanAttempt,
  };
  await upsertByLegacyId(client, 'quiz_attempts', legacyId, payload);
  if (attempt.registrationNumber) {
    studentLookupCache.delete(attempt.registrationNumber.trim().toUpperCase());
  }
  return attempt;
}

export async function updatePocketBaseAdminQuizAttempt(id: string, patch: Record<string, any>): Promise<void> {
  const client = requireAdminClient('update quiz attempt');
  const existing = await getPocketBaseAdminQuizAttempt(id);
  if (!existing) {
    throw new Error(`Quiz attempt "${id}" not found in PocketBase.`);
  }
  const normalizedPatch: Record<string, any> = {};
  for (const [k, v] of Object.entries(patch || {})) {
    normalizedPatch[k] = v instanceof Date ? v.toISOString() : v;
  }
  const merged = { ...existing, ...normalizedPatch } as QuizAttempt;
  await savePocketBaseAdminQuizAttempt(merged, {
    allowOverwriteCompleted: normalizedPatch.isCompleted === false,
  });
}

export async function deletePocketBaseAdminQuizAttempt(id: string): Promise<void> {
  const client = requireAdminClient('delete quiz attempt');
  await deleteByLegacyId(client, 'quiz_attempts', id);
  studentLookupCache.clear();
}

// --- quiz_results ---

export async function getPocketBaseAdminQuizResults(): Promise<QuizResult[]> {
  const client = requireAdminClient('list quiz results');
  const records = await client.collection('quiz_results').getFullList();
  return sortByNewest(records.map(mapPocketBaseQuizResult), (item) => item.createdAt);
}

export async function getPocketBaseAdminQuizResultByReg(regNum: string): Promise<QuizResult | null> {
  const client = requireAdminClient('read quiz result');
  const clean = regNum.trim();
  try {
    const filter = client.filter(
      'legacyId = {:reg} || registrationNumber = {:reg} || registrationNumber = {:regUpper}',
      { reg: clean, regUpper: clean.toUpperCase() }
    );
    const rec = await client.collection('quiz_results').getFirstListItem(filter);
    return mapPocketBaseQuizResult(rec);
  } catch (err: any) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function savePocketBaseQuizResult(result: QuizResult): Promise<void> {
  const client = requireAdminClient('save quiz result');
  const legacyId = String(result.id || result.registrationNumber || '').trim();
  if (!legacyId) {
    throw new Error('Quiz result is missing a valid id or registrationNumber.');
  }
  const cleanResult = JSON.parse(JSON.stringify({ ...result, id: legacyId }));
  const payload = {
    legacyId,
    registrationNumber: String(result.registrationNumber || legacyId).trim(),
    studentName: result.studentName || '',
    quizTitle: result.quizTitle || '',
    score: Number(result.score) || 0,
    totalMarks: Number(result.totalMarks) || 0,
    data: cleanResult,
  };
  await upsertByLegacyId(client, 'quiz_results', legacyId, payload);
}

export async function deletePocketBaseQuizResult(id: string): Promise<void> {
  const client = requireAdminClient('delete quiz result');
  await deleteByLegacyId(client, 'quiz_results', id);
}

// --- tomorrow_exam_results ---

export async function getPocketBaseAdminTomorrowExamResults(): Promise<TomorrowExamResult[]> {
  const client = requireAdminClient('list tomorrow exam results');
  const records = await client.collection('tomorrow_exam_results').getFullList();
  return sortByNewest(records.map(mapPocketBaseTomorrowExamResult), (item) => item.createdAt);
}

export async function getPocketBaseAdminTomorrowExamResultByReg(regNum: string): Promise<TomorrowExamResult | null> {
  const client = requireAdminClient('read tomorrow exam result');
  const clean = regNum.trim();
  try {
    const filter = client.filter(
      'legacyId = {:reg} || registrationNumber = {:reg} || registrationNumber = {:regUpper}',
      { reg: clean, regUpper: clean.toUpperCase() }
    );
    const rec = await client.collection('tomorrow_exam_results').getFirstListItem(filter);
    return mapPocketBaseTomorrowExamResult(rec);
  } catch (err: any) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function savePocketBaseTomorrowExamResult(result: TomorrowExamResult): Promise<void> {
  const client = requireAdminClient('save tomorrow exam result');
  const legacyId = String(result.id || result.registrationNumber || '').trim();
  if (!legacyId) {
    throw new Error('Tomorrow exam result is missing a valid id or registrationNumber.');
  }
  const cleanResult = JSON.parse(JSON.stringify({ ...result, id: legacyId }));
  const payload = {
    legacyId,
    registrationNumber: String(result.registrationNumber || legacyId).trim(),
    studentName: result.studentName || '',
    score: Number(result.score) || 0,
    percentage: Number(result.percentage) || 0,
    data: cleanResult,
  };
  await upsertByLegacyId(client, 'tomorrow_exam_results', legacyId, payload);
}

export async function deletePocketBaseTomorrowExamResult(regNum: string): Promise<void> {
  const client = requireAdminClient('delete tomorrow exam result');
  await deleteByLegacyId(client, 'tomorrow_exam_results', regNum.trim());
}

// --- consolidated_grades ---

export async function getPocketBaseAdminConsolidatedGrades(): Promise<ConsolidatedGrade[]> {
  const client = requireAdminClient('list consolidated grades');
  const records = await client.collection('consolidated_grades').getFullList();
  return sortByNewest(records.map(mapPocketBaseConsolidatedGrade), (item) => item.createdAt);
}

export async function getPocketBaseAdminConsolidatedGradesByStudent(regNum: string): Promise<ConsolidatedGrade[]> {
  const client = requireAdminClient('read student consolidated grades');
  const clean = regNum.trim();
  const filter = client.filter(
    'registrationNumber = {:reg} || registrationNumber = {:regUpper} || registrationNumber = {:regLower}',
    { reg: clean, regUpper: clean.toUpperCase(), regLower: clean.toLowerCase() }
  );
  const records = await client.collection('consolidated_grades').getFullList({ filter });
  return sortByNewest(records.map(mapPocketBaseConsolidatedGrade), (item) => item.createdAt);
}

export async function savePocketBaseConsolidatedGrade(grade: ConsolidatedGrade): Promise<void> {
  const client = requireAdminClient('save consolidated grade');
  const legacyId = String(grade.id || grade.registrationNumber || '').trim();
  if (!legacyId) {
    throw new Error('Consolidated grade is missing a valid id.');
  }
  const cleanGrade = JSON.parse(JSON.stringify({ ...grade, id: legacyId }));
  const payload = {
    legacyId,
    registrationNumber: String(grade.registrationNumber || legacyId).trim(),
    name: grade.name || '',
    totalScore: Number(grade.totalScore) || 0,
    data: cleanGrade,
  };
  await upsertByLegacyId(client, 'consolidated_grades', legacyId, payload);
}

export async function deletePocketBaseConsolidatedGrade(id: string): Promise<void> {
  const client = requireAdminClient('delete consolidated grade');
  await deleteByLegacyId(client, 'consolidated_grades', id);
}

// --- helpline_requests ---

export async function getPocketBaseAdminHelplineRequests(): Promise<HelplineRequest[]> {
  const client = requireAdminClient('list helpline requests');
  const records = await client.collection('helpline_requests').getFullList();
  return sortByNewest(records.map(mapPocketBaseHelplineRequest), (item) => item.createdAt);
}

export async function savePocketBaseAdminHelplineRequest(requestData: HelplineRequest): Promise<void> {
  const client = requireAdminClient('save helpline request');
  const legacyId = String(requestData.id || `hlp_${Date.now()}`).trim();
  const cleanReq = JSON.parse(JSON.stringify({ ...requestData, id: legacyId }));
  const payload = {
    legacyId,
    enteredName: String(requestData.enteredName || 'Unknown').trim(),
    enteredPhone: requestData.enteredPhone || '',
    group: requestData.group === 'B' ? 'B' : 'A',
    isVerified: Boolean(requestData.isVerified),
    data: cleanReq,
  };
  await upsertByLegacyId(client, 'helpline_requests', legacyId, payload);
}

// ===========================================================================
// ONE-CLICK ADMIN MIGRATION: EXAMS & STUDENT GRADES -> POCKETBASE
// (Explicitly skips posts and resources; emits live per-collection progress
// and exact HTTP / field-validation error details for every failed upsert)
// ===========================================================================

export interface ExamGradeSyncInput {
  exam_settings?: Record<string, any>[];
  quiz_definitions?: QuizDefinition[];
  offline_test_sets?: OfflineTestSet[];
  offline_student_results?: OfflineStudentResult[];
  quiz_attempts?: QuizAttempt[];
  quiz_results?: QuizResult[];
  quizResults?: QuizResult[];
  tomorrow_exam_results?: TomorrowExamResult[];
  tomorrowExamResults?: TomorrowExamResult[];
  tomorrowAnswerKey?: Record<string, string>;
  consolidated_grades?: ConsolidatedGrade[];
  helpline_requests?: HelplineRequest[];
}

export interface RecordSyncError {
  recordId: string;
  message: string;
}

export interface CollectionSyncCount {
  total: number;
  synced: number;
  failed: number;
  status: 'pending' | 'syncing' | 'done' | 'error' | 'skipped';
  lastError?: string;
  errors: RecordSyncError[];
}

export interface ExamGradeSyncReport {
  totalRecords: number;
  totalSynced: number;
  totalFailed: number;
  activeCollection: string | null;
  perCollection: Record<string, CollectionSyncCount>;
}

export async function syncExamsAndGradesToPocketBase(
  input: ExamGradeSyncInput,
  onProgress?: (report: ExamGradeSyncReport) => void
): Promise<ExamGradeSyncReport> {
  requireAdminClient('push exams and student grades to PocketBase');

  const settingsDocs = Array.isArray(input.exam_settings) ? input.exam_settings : [];
  const bannerDoc = settingsDocs.find((d) => d && (d.id === 'quiz_banner' || d.key === 'quiz_banner'));
  const bannerItems: QuizBannerSettings[] = bannerDoc
    ? [
        (() => {
          const b = (bannerDoc.data && typeof bannerDoc.data === 'object' ? bannerDoc.data : bannerDoc) as QuizBannerSettings;
          return {
            enabled: Boolean(b.enabled ?? true),
            titleEn: b.titleEn || 'Online Quiz',
            titleTa: b.titleTa || 'ஆன்லைன் தேர்வு',
            whatsappEnabled: Boolean(b.whatsappEnabled ?? true),
            whatsappNumber: b.whatsappNumber || '',
            whatsappMessage: b.whatsappMessage || '',
          };
        })(),
      ]
    : [];

  const keyFromSettings = settingsDocs.find(
    (d) => d && (d.id === 'tomorrow_answer_key' || d.key === 'tomorrow_answer_key')
  );
  const answerKey =
    (input.tomorrowAnswerKey && Object.keys(input.tomorrowAnswerKey).length > 0
      ? input.tomorrowAnswerKey
      : keyFromSettings?.keyMap && typeof keyFromSettings.keyMap === 'object'
        ? keyFromSettings.keyMap
        : null) as Record<string, string> | null;
  const secretItems = answerKey && Object.keys(answerKey).length > 0 ? [answerKey] : [];

  const quizDefs = Array.isArray(input.quiz_definitions) ? input.quiz_definitions : [];
  const offlineSets = Array.isArray(input.offline_test_sets) ? input.offline_test_sets : [];
  const offlineResults = Array.isArray(input.offline_student_results) ? input.offline_student_results : [];
  const quizAttempts = Array.isArray(input.quiz_attempts) ? input.quiz_attempts : [];
  const quizResultsList = Array.isArray(input.quiz_results)
    ? input.quiz_results
    : Array.isArray(input.quizResults)
      ? input.quizResults
      : [];
  const tomorrowList = Array.isArray(input.tomorrow_exam_results)
    ? input.tomorrow_exam_results
    : Array.isArray(input.tomorrowExamResults)
      ? input.tomorrowExamResults
      : [];
  const consolidatedList = Array.isArray(input.consolidated_grades) ? input.consolidated_grades : [];
  const helplineList = Array.isArray(input.helpline_requests) ? input.helpline_requests : [];

  const plan: Array<{
    name: string;
    items: any[];
    getId: (item: any, idx: number) => string;
    writer: (item: any) => Promise<void>;
  }> = [
    {
      name: 'exam_settings',
      items: bannerItems,
      getId: () => 'quiz_banner',
      writer: savePocketBaseQuizBannerSettings,
    },
    {
      name: 'exam_secrets',
      items: secretItems,
      getId: () => 'tomorrow_answer_key',
      writer: savePocketBaseTomorrowAnswerKey,
    },
    {
      name: 'quiz_definitions',
      items: quizDefs,
      getId: (item, i) => String(item?.id || `quiz_${i + 1}`),
      writer: savePocketBaseQuizDefinition,
    },
    {
      name: 'offline_test_sets',
      items: offlineSets,
      getId: (item, i) => String(item?.id || `testset_${i + 1}`),
      writer: savePocketBaseOfflineTestSet,
    },
    {
      name: 'offline_student_results',
      items: offlineResults,
      getId: (item, i) => String(item?.id || item?.registrationNumber || `offline_res_${i + 1}`),
      writer: savePocketBaseOfflineStudentResult,
    },
    {
      name: 'quiz_attempts',
      items: quizAttempts,
      getId: (item, i) => String(item?.id || `${item?.quizId || 'quiz'}_${item?.registrationNumber || i + 1}`),
      writer: async (item) => {
        await savePocketBaseAdminQuizAttempt(item);
      },
    },
    {
      name: 'quiz_results',
      items: quizResultsList,
      getId: (item, i) => String(item?.id || item?.registrationNumber || `quiz_res_${i + 1}`),
      writer: savePocketBaseQuizResult,
    },
    {
      name: 'tomorrow_exam_results',
      items: tomorrowList,
      getId: (item, i) => String(item?.id || item?.registrationNumber || `tomorrow_${i + 1}`),
      writer: savePocketBaseTomorrowExamResult,
    },
    {
      name: 'consolidated_grades',
      items: consolidatedList,
      getId: (item, i) => String(item?.id || item?.registrationNumber || `grade_${i + 1}`),
      writer: savePocketBaseConsolidatedGrade,
    },
    {
      name: 'helpline_requests',
      items: helplineList,
      getId: (item, i) => String(item?.id || `hlp_${i + 1}`),
      writer: savePocketBaseAdminHelplineRequest,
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
        const formatted = formatPocketBaseError(err);
        stats.failed++;
        stats.lastError = formatted;
        if (stats.errors.length < 15) {
          stats.errors.push({ recordId, message: formatted });
        }
      }
      if ((i + 1) % 5 === 0 || i === step.items.length - 1) {
        onProgress?.(buildSnapshot(step.name));
      }
    }

    stats.status = stats.failed > 0 ? 'error' : 'done';
    onProgress?.(buildSnapshot(step.name));
  }

  studentLookupCache.clear();
  const finalReport = buildSnapshot(null);
  onProgress?.(finalReport);
  return finalReport;
}

export interface PocketBaseExamGradeSnapshot {
  quizBanner: Partial<QuizBannerSettings> | null;
  tomorrowAnswerKey: Record<string, string> | null;
  quiz_definitions: QuizDefinition[];
  offline_test_sets: OfflineTestSet[];
  offline_student_results: OfflineStudentResult[];
  quiz_attempts: QuizAttempt[];
  quiz_results: QuizResult[];
  tomorrow_exam_results: TomorrowExamResult[];
  consolidated_grades: ConsolidatedGrade[];
  helpline_requests: HelplineRequest[];
  readErrors: Record<string, string>;
}

/**
 * Exports all 10 exam & student grade collections from PocketBase (Admin session required)
 * so they can be mirrored into Firebase Firestore as an up-to-date failover backup.
 */
export async function exportExamsAndGradesFromPocketBase(): Promise<PocketBaseExamGradeSnapshot> {
  requireAdminClient('export exams and student grades from PocketBase');
  const readErrors: Record<string, string> = {};

  const safeRead = async <T>(name: string, reader: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await reader();
    } catch (err: any) {
      readErrors[name] = formatPocketBaseError(err);
      return fallback;
    }
  };

  const [
    quizBanner,
    tomorrowAnswerKey,
    quiz_definitions,
    offline_test_sets,
    offline_student_results,
    quiz_attempts,
    quiz_results,
    tomorrow_exam_results,
    consolidated_grades,
    helpline_requests,
  ] = await Promise.all([
    safeRead('exam_settings', getPocketBaseQuizBannerSettings, null),
    safeRead('exam_secrets', getPocketBaseTomorrowAnswerKey, null),
    safeRead('quiz_definitions', getPocketBaseAdminQuizDefinitions, []),
    safeRead('offline_test_sets', getPocketBaseAdminOfflineTestSets, []),
    safeRead('offline_student_results', () => getPocketBaseAdminOfflineStudentResults(), []),
    safeRead('quiz_attempts', () => getPocketBaseAdminQuizAttempts(), []),
    safeRead('quiz_results', getPocketBaseAdminQuizResults, []),
    safeRead('tomorrow_exam_results', getPocketBaseAdminTomorrowExamResults, []),
    safeRead('consolidated_grades', getPocketBaseAdminConsolidatedGrades, []),
    safeRead('helpline_requests', getPocketBaseAdminHelplineRequests, []),
  ]);

  return {
    quizBanner,
    tomorrowAnswerKey,
    quiz_definitions,
    offline_test_sets,
    offline_student_results,
    quiz_attempts,
    quiz_results,
    tomorrow_exam_results,
    consolidated_grades,
    helpline_requests,
    readErrors,
  };
}

export interface StudentExamPaper {
  id: string;
  testSetId: string;
  examTitle: string;
  registrationNumber: string;
  studentName: string;
  folderName: string;
  pageUrls: string[];
}

/**
 * Fetches uploaded scanned exam papers for a given student registration number
 * from the PocketBase `exam_papers` collection.
 */
export async function getPocketBaseStudentExamPapers(
  registrationNumber: string
): Promise<StudentExamPaper[]> {
  const cleanReg = String(registrationNumber || '').trim();
  if (!cleanReg || !isPocketBaseEnabled() || isPocketBaseInOutageCooldown()) {
    return [];
  }
  const baseUrl = getActivePocketBaseUrl();
  if (!baseUrl) return [];
  const safeReg = cleanReg.replace(/'/g, "\\'");
  const filter = encodeURIComponent(`registrationNumber='${safeReg}'`);
  const url = `${baseUrl}/api/collections/exam_papers/records?filter=${filter}&perPage=100`;
  try {
    const res = await pocketBaseFetch(url, { method: 'GET' });
    if (!res.ok) return [];
    const data = await res.json();
    const items = Array.isArray(data?.items) ? data.items : [];
    return items.map((rec: any) => {
      const files: string[] = Array.isArray(rec.pages)
        ? rec.pages
        : rec.pages
        ? [String(rec.pages)]
        : [];
      const colId = rec.collectionId || 'exam_papers';
      return {
        id: String(rec.id || ''),
        testSetId: String(rec.testSetId || ''),
        examTitle: String(rec.examTitle || ''),
        registrationNumber: String(rec.registrationNumber || cleanReg),
        studentName: String(rec.studentName || ''),
        folderName: String(rec.folderName || ''),
        pageUrls: files.map(
          (f) => `${baseUrl}/api/files/${encodeURIComponent(colId)}/${encodeURIComponent(rec.id)}/${encodeURIComponent(f)}`
        ),
      };
    });
  } catch {
    return [];
  }
}

