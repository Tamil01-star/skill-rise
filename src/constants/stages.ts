import type { StageInfo } from '../types/curriculum';
import type { ActivityConfig } from '../types/progress';

export const STAGES: StageInfo[] = [
  {
    stage: 1,
    title: 'Stage 1: Foundations',
    level: 'Beginner',
    focus: 'Basic English speaking and self-introduction.',
    startDay: 1,
    endDay: 10,
  },
  {
    stage: 2,
    title: 'Stage 2: Everyday Flow',
    level: 'Beginner+',
    focus: 'Sentence formation and everyday conversations.',
    startDay: 11,
    endDay: 20,
  },
  {
    stage: 3,
    title: 'Stage 3: Storytelling',
    level: 'Easy',
    focus: 'Describing experiences, people, places and storytelling.',
    startDay: 21,
    endDay: 30,
  },
  {
    stage: 4,
    title: 'Stage 4: Clear Opinions',
    level: 'Easy+',
    focus: 'Expressing opinions and explaining ideas.',
    startDay: 31,
    endDay: 40,
  },
  {
    stage: 5,
    title: 'Stage 5: Public Speaking',
    level: 'Intermediate',
    focus: 'Group discussions and public speaking.',
    startDay: 41,
    endDay: 50,
  },
  {
    stage: 6,
    title: 'Stage 6: Team Leadership',
    level: 'Intermediate+',
    focus: 'Leadership, teamwork and critical thinking.',
    startDay: 51,
    endDay: 60,
  },
  {
    stage: 7,
    title: 'Stage 7: Workplace Readiness',
    level: 'Upper Intermediate',
    focus: 'Professional communication and presentations.',
    startDay: 61,
    endDay: 70,
  },
  {
    stage: 8,
    title: 'Stage 8: Career & Interviews',
    level: 'Advanced',
    focus: 'Interviews, workplace communication and problem-solving.',
    startDay: 71,
    endDay: 80,
  },
  {
    stage: 9,
    title: 'Stage 9: Persuasion & Debate',
    level: 'Advanced+',
    focus: 'Debates, negotiations and professional presentations.',
    startDay: 81,
    endDay: 90,
  },
  {
    stage: 10,
    title: 'Stage 10: Mastery Challenge',
    level: 'Expert Challenge',
    focus: 'Professional communication mastery and real-world situations.',
    startDay: 91,
    endDay: 100,
  },
];

export const DAILY_ACTIVITIES: ActivityConfig[] = [
  {
    id: 'vocabulary',
    title: 'Vocabulary Training',
    durationMinutes: 5,
    description: 'Learn 5 new words with meanings, Tamil support, pronunciation, and examples.',
  },
  {
    id: 'listening',
    title: 'Listening Practice',
    durationMinutes: 10,
    description: 'Listen to a curated educational resource and answer 3 comprehension questions.',
  },
  {
    id: 'speaking',
    title: 'Speaking Challenge',
    durationMinutes: 15,
    description: 'Speak on today’s topic first, record your voice locally, then review hidden hints.',
  },
  {
    id: 'speechContent',
    title: 'Speech Content Creation',
    durationMinutes: 10,
    description: 'Structure your speech into intro, 3 points, real-life example, and conclusion.',
  },
  {
    id: 'softSkills',
    title: 'Soft Skills Challenge',
    durationMinutes: 10,
    description: 'Solve a realistic college, internship, or workplace scenario.',
  },
  {
    id: 'selfEvaluation',
    title: 'Self-Evaluation',
    durationMinutes: 10,
    description: 'Rate your 7 core communication dimensions and reflect on today’s progress.',
  },
];

export const TOTAL_DAILY_MINUTES = 60;
export const TOTAL_DAYS = 100;
