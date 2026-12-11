export type ActivityId =
  | 'vocabulary'
  | 'listening'
  | 'speaking'
  | 'speechContent'
  | 'softSkills'
  | 'selfEvaluation';

export interface ActivityConfig {
  id: ActivityId;
  title: string;
  durationMinutes: number;
  description: string;
}

export interface ActivityProgressState {
  elapsedSeconds: number;
  completed: boolean;
  completedAt?: string;
}

export interface SpeechDraft {
  introduction: string;
  mainPoint1: string;
  mainPoint2: string;
  mainPoint3: string;
  example: string;
  conclusion: string;
  updatedAt: string;
}

export interface EvaluationRatings {
  confidence: number;
  fluency: number;
  grammar: number;
  vocabulary: number;
  pronunciation: number;
  clarity: number;
  softSkills: number;
}

export interface SelfEvaluationResult {
  ratings: EvaluationRatings;
  averageScore: number;
  learnedToday: string;
  mistakesMade: string;
  improveTomorrow: string;
  completedAllSix: boolean;
  submittedAt: string;
}

export interface DayProgress {
  dayNumber: number;
  unlocked: boolean;
  completed: boolean;
  completedAt?: string;
  activities: Record<ActivityId, ActivityProgressState>;
  listeningNotes: [string, string, string];
  speechDraft: SpeechDraft;
  softSkillsNotes: [string, string, string];
  selfEvaluation?: SelfEvaluationResult;
  hintsRevealed: {
    speaking: boolean;
    speechContent: boolean;
    softSkills: boolean;
  };
}

export type VocabStatus = 'unseen' | 'learned' | 'revision';

export interface JournalEntry {
  id: string;
  dayNumber: number;
  date: string;
  learningExperience: string;
  biggestChallenge: string;
  newThingsLearned: string;
  personalObservations: string;
  tomorrowTarget: string;
  updatedAt: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  reminderEnabled: boolean;
  reminderTime: string;
  userName: string;
}

export interface StreakInfo {
  current: number;
  longest: number;
  lastCompletedDate?: string;
}

export interface UserProgressState {
  version: number;
  currentDay: number;
  days: Record<number, DayProgress>;
  vocabStatus: Record<string, VocabStatus>;
  journal: JournalEntry[];
  settings: AppSettings;
  streak: StreakInfo;
  totalPracticeSeconds: number;
  speakingSessionsCompleted: number;
}

export type PageId =
  | 'dashboard'
  | 'training'
  | 'roadmap'
  | 'speaking'
  | 'speech-creator'
  | 'vocabulary'
  | 'soft-skills'
  | 'analytics'
  | 'journal'
  | 'settings';
