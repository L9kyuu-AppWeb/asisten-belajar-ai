/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  isQuiz?: boolean;
  quizData?: QuizItem[];
}

export interface QuizItem {
  question: string;
  options: string[];
  answerIndex: number; // 0-indexed correct answer
  explanation: string;
  userAnswer?: number; // Chosen by user, null if not answered yet
}

export type TutorPersona = 'friendly' | 'academic' | 'casual';

export interface StudyConfig {
  gradeLevel: 'SD' | 'SMP' | 'SMA' | 'Kuliah / Umum';
  subject: 'Umum' | 'Sains & Matematika' | 'Sejarah & IPS' | 'Bahasa & Sastra' | 'Pemrograman & IT';
  persona: TutorPersona;
}

export interface StudyNote {
  id: string;
  title: string;
  content: string;
  subject: string;
  date: string;
}
