import type { StageInfo } from '../types/curriculum';
import type { ActivityConfig } from '../types/progress';

export const STAGES: StageInfo[] = [
  {
    stage: 1,
    title: 'Stage 1: Engineering Foundations',
    level: 'Beginner',
    focus: 'Technical self-introductions, standups, bug reports & code clarity.',
    startDay: 1,
    endDay: 10,
  },
  {
    stage: 2,
    title: 'Stage 2: Daily Engineering Flow',
    level: 'Beginner+',
    focus: 'Code review etiquette, status updates & explaining technical work simply.',
    startDay: 11,
    endDay: 20,
  },
  {
    stage: 3,
    title: 'Stage 3: Architecture & Storytelling',
    level: 'Easy',
    focus: 'System walkthroughs, data flows, demos & technical storytelling.',
    startDay: 21,
    endDay: 30,
  },
  {
    stage: 4,
    title: 'Stage 4: Technical Trade-Offs & Defense',
    level: 'Easy+',
    focus: 'Defending design choices, trade-off analysis & RFC proposals.',
    startDay: 31,
    endDay: 40,
  },
  {
    stage: 5,
    title: 'Stage 5: Engineering Demos & Discussions',
    level: 'Intermediate',
    focus: 'Architecture reviews, live demos, Q&A & technical group discussions.',
    startDay: 41,
    endDay: 50,
  },
  {
    stage: 6,
    title: 'Stage 6: Engineering Leadership',
    level: 'Intermediate+',
    focus: 'Sprint planning, blameless postmortems, mentoring & tech debt alignment.',
    startDay: 51,
    endDay: 60,
  },
  {
    stage: 7,
    title: 'Stage 7: Executive & Stakeholder Fluency',
    level: 'Upper Intermediate',
    focus: 'BLUF briefings, metrics storytelling, cross-functional syncs & pitches.',
    startDay: 61,
    endDay: 70,
  },
  {
    stage: 8,
    title: 'Stage 8: Tech Interviews & Escalations',
    level: 'Advanced',
    focus: 'System design think-aloud, engineering STAR, outages & offer negotiation.',
    startDay: 71,
    endDay: 80,
  },
  {
    stage: 9,
    title: 'Stage 9: Principal Debate & Strategy',
    level: 'Advanced+',
    focus: 'RFC disputes, enterprise negotiation, crisis updates & AI ethics.',
    startDay: 81,
    endDay: 90,
  },
  {
    stage: 10,
    title: 'Stage 10: Principal & CTO Mastery',
    level: 'Expert Challenge',
    focus: 'Board-level briefings, keynote engineering talks & capstone defense.',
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
