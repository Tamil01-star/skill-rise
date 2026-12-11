export type DifficultyLevel =
  | 'Beginner'
  | 'Beginner+'
  | 'Easy'
  | 'Easy+'
  | 'Intermediate'
  | 'Intermediate+'
  | 'Upper Intermediate'
  | 'Advanced'
  | 'Advanced+'
  | 'Expert Challenge';

export interface StageInfo {
  stage: number;
  title: string;
  level: DifficultyLevel;
  focus: string;
  startDay: number;
  endDay: number;
}

export interface VocabWord {
  id: string;
  word: string;
  meaning: string;
  tamilMeaning: string;
  example: string;
  synonym: string;
  pronunciation: string;
}

export interface ListeningQuestion {
  question: string;
  sampleAnswer: string;
}

export interface ListeningActivity {
  topic: string;
  objective: string;
  sourceName: 'BBC Learning English' | 'VOA Learning English';
  sourceUrl: string;
  resourceGuide: string;
  questions: [ListeningQuestion, ListeningQuestion, ListeningQuestion];
}

export interface SpeakingHints {
  introduction: string;
  keyPoints: [string, string, string, string, string];
  examples: string[];
  usefulVocabulary: string[];
  connectingSentences: string[];
  conclusion: string;
}

export interface SpeakingChallenge {
  topic: string;
  description: string;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  objective: string;
  hints: SpeakingHints;
  sampleSpeech: string;
}

export interface SpeechContentStructure {
  introduction: string;
  mainPoint1: string;
  mainPoint2: string;
  mainPoint3: string;
  example: string;
  conclusion: string;
}

export interface SpeechContentTask {
  prompt: string;
  suggestedStructure: SpeechContentStructure;
  sampleSpeech: string;
}

export type SoftSkillCategory =
  | 'Leadership'
  | 'Teamwork'
  | 'Time Management'
  | 'Decision Making'
  | 'Critical Thinking'
  | 'Problem-Solving'
  | 'Emotional Intelligence'
  | 'Active Listening'
  | 'Adaptability'
  | 'Conflict Resolution'
  | 'Workplace Etiquette'
  | 'Professional Behaviour'
  | 'Responsibility'
  | 'Collaboration'
  | 'Negotiation'
  | 'Presentation Skills';

export interface SoftSkillsChallenge {
  skillCategory: SoftSkillCategory;
  title: string;
  situation: string;
  problemStatement: string;
  userTask: string;
  reflectionQuestions: [string, string, string];
  suggestedApproach: string;
}

export interface DayCurriculum {
  dayNumber: number;
  stage: number;
  stageTitle: string;
  level: DifficultyLevel;
  title: string;
  speakingObjective: string;
  speakingDurationMinutes: number;
  vocabulary: [VocabWord, VocabWord, VocabWord, VocabWord, VocabWord];
  listening: ListeningActivity;
  speaking: SpeakingChallenge;
  speechContent: SpeechContentTask;
  softSkills: SoftSkillsChallenge;
  selfEvaluationQuestions: string[];
}
