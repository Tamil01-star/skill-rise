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

export interface CustomVocabWord {
  id: string;
  word: string;
  meaning: string;
  synonym: string;
  antonym: string;
  example: string;
  createdAt: string;
}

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

export interface SpeakingReport {
  id: string;
  topic: string;
  mode: 'studio' | 'public-speaking' | 'daily';
  durationTargetMinutes: number;
  actualSeconds: number;
  transcript: string;
  wpm: number;
  fillerCount: number;
  grammarScore: number;
  vocabularyScore: number;
  fluencyScore: number;
  pronunciationScore: number;
  overallScore: number;
  suggestions: string[];
  createdAt: string;
}

export interface InterviewReport {
  id: string;
  type: 'HR' | 'Technical' | 'Self-Intro' | 'Placement' | 'Random';
  questionsAsked: string[];
  relevanceScore: number;
  clarityScore: number;
  grammarScore: number;
  structureScore: number;
  overallScore: number;
  feedback: string;
  createdAt: string;
}

export interface DebateReport {
  id: string;
  topic: string;
  userStance: 'Supporting' | 'Opposing';
  roundsCompleted: number;
  reasoningScore: number;
  clarityScore: number;
  relevanceScore: number;
  vocabularyScore: number;
  overallScore: number;
  summary: string;
  createdAt: string;
}

export interface GdReport {
  id: string;
  topic: string;
  qualityScore: number;
  relevanceScore: number;
  reasoningScore: number;
  overallScore: number;
  suggestions: string[];
  createdAt: string;
}

export interface QuizAttempt {
  id: string;
  category: 'grammar' | 'vocabulary' | 'listening';
  topic: string;
  correct: number;
  total: number;
  scorePercent: number;
  createdAt: string;
}

export interface ConversationTurn {
  id: string;
  role: 'user' | 'ai';
  text: string;
  grammarCorrection?: string;
  betterSentence?: string;
  recommendedVocab?: string[];
  timestamp: string;
}

export interface ConversationSession {
  id: string;
  scenario: string;
  personality: string;
  difficulty: string;
  turns: ConversationTurn[];
  createdAt: string;
}

export interface DailyChallengeProgress {
  date: string;
  completedIds: string[];
}

export interface GamificationState {
  xp: number;
  badges: string[];
  dailyChallenge: DailyChallengeProgress;
  weeklyTargetSessions: number;
  activityLog: {
    id: string;
    label: string;
    xpEarned: number;
    module: string;
    createdAt: string;
  }[];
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
  customVocab: CustomVocabWord[];
  journal: JournalEntry[];
  speakingReports: SpeakingReport[];
  interviewReports: InterviewReport[];
  debateReports: DebateReport[];
  gdReports: GdReport[];
  quizAttempts: QuizAttempt[];
  conversationHistory: ConversationSession[];
  gamification: GamificationState;
  settings: AppSettings;
  streak: StreakInfo;
  totalPracticeSeconds: number;
  speakingSessionsCompleted: number;
}

export type PageId =
  | 'dashboard'
  | 'training'
  | 'roadmap'
  | 'ai-coach'
  | 'speaking'
  | 'ai-conversation'
  | 'mock-interview'
  | 'gd-simulator'
  | 'public-speaking'
  | 'debate-battle'
  | 'body-language'
  | 'speech-creator'
  | 'vocabulary'
  | 'grammar-lab'
  | 'listening-lab'
  | 'soft-skills'
  | 'analytics'
  | 'journal'
  | 'settings';
