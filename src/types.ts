/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CurriculumBlock {
  id: string;
  name: string;
  startDay: number;
  endDay: number;
  description: string;
  topics: string[];
}

export interface Milestone {
  day: number;
  title: string;
  description: string;
}

export interface Curriculum {
  title: string;
  description: string;
  blocks: CurriculumBlock[];
  milestones: Milestone[];
}

export interface InteractiveQuestion {
  id: string;
  question: string;
  type: string; // 'multiple-choice' | 'true-false'
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MiniProject {
  title: string;
  description: string;
  requirements: string[];
  hints: string[];
  startingCode: string;
}

export interface DayTask {
  dayNumber: number;
  title: string;
  topic: string;
  difficulty: string;
  explanation: string; // Markdown text lesson
  checklist: string[];
  interactiveQuestions: InteractiveQuestion[];
  miniProject: MiniProject;
}

export interface EvaluationResult {
  questionsFeedback: {
    correct: boolean;
    feedback: string;
  }[];
  overallScore: number;
  codeReview: {
    approved: boolean;
    strengths: string[];
    improvementAreas: string[];
    revisedCode: string;
    detailedAnalysis: string; // Markdown
  };
  mentorWords: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface LearningProgress {
  currentDay: number;
  totalDays: number;
  completedDays: number[]; // array of completed day indices [1, 2, 5, etc.]
  level: string; // "beginner", "intermediate", "advanced"
  hoursPerDay: number;
  learningFocus: string; // "balanced" | "practical" | "theoretical"
  topics: string[];
  curriculum: Curriculum | null;
  dayTasksCache: { [day: number]: DayTask };
  evaluationsCache: { [day: number]: EvaluationResult }; // cache grading reports
  codeSubmissionsCache: { [day: number]: { code: string; notes: string; selectedAnswers: { [qIdx: number]: number } } };
  remindersEnabled?: boolean;
  phoneNumber?: string;
}

