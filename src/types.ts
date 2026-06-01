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
  createdAt: any; // Firestore Timestamp or Date ISO string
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
