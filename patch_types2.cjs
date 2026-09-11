const fs = require('fs');

let content = fs.readFileSync('src/types.ts', 'utf8');

content = content.replace(
  "export interface OfflineTestSet {\n  id: string;",
  "export interface OfflineTestSet {\n  id: string;\n  testType?: 'mcq' | 'written' | 'pregraded_written';"
);

content = content.replace(
  "export interface OfflineStudentResult {\n  id: string; // e.g., \"testSetId_regNumber\"\n  testSetId: string;\n  registrationNumber: string;\n  name: string;\n  internals: Record<string, number>;\n  internalsMax?: Record<string, number>;\n  answers: Record<string, string>;",
  "export interface OfflineStudentResult {\n  id: string; // e.g., \"testSetId_regNumber\"\n  testSetId: string;\n  registrationNumber: string;\n  name: string;\n  internals: Record<string, number>;\n  internalsMax?: Record<string, number>;\n  answers: Record<string, string>;\n  correctAnswers?: Record<string, string>;\n  answerStatuses?: Record<string, string>;"
);

content = content.replace(
  "export interface ConsolidatedGrade {\n  id: string; // e.g. reg number or auto-generated\n  name: string;\n  registrationNumber: string;\n  quiz1Mark?: number; // legacy\n  quiz2Mark?: number; // legacy\n  offlineExamMark?: number; // legacy\n  group?: 'A' | 'B' | string;\n  createdAt?: any;\n  // New dynamic properties for CSV upload\n  offlineQuizId?: string;\n  internals?: Record<string, number>; // e.g. { \"Internal 1\": 50, \"Internal 2\": 49 }\n  internalsMax?: Record<string, number>;\n  offlineAnswers?: Record<string, string>;",
  "export interface ConsolidatedGrade {\n  id: string; // e.g. reg number or auto-generated\n  name: string;\n  registrationNumber: string;\n  quiz1Mark?: number; // legacy\n  quiz2Mark?: number; // legacy\n  offlineExamMark?: number; // legacy\n  group?: 'A' | 'B' | string;\n  createdAt?: any;\n  // New dynamic properties for CSV upload\n  offlineQuizId?: string;\n  internals?: Record<string, number>; // e.g. { \"Internal 1\": 50, \"Internal 2\": 49 }\n  internalsMax?: Record<string, number>;\n  offlineAnswers?: Record<string, string>;\n  correctAnswers?: Record<string, string>;\n  answerStatuses?: Record<string, string>;"
);

fs.writeFileSync('src/types.ts', content);
console.log("Types updated.");
