import { STAGES } from '../../constants/stages';
import type {
  DayCurriculum,
  ListeningActivity,
  SoftSkillsChallenge,
  SpeakingHints,
  SpeechContentStructure,
  VocabWord,
} from '../../types/curriculum';

export interface RawDayInput {
  dayNumber: number;
  title: string;
  speakingObjective: string;
  vocabulary: [
    Omit<VocabWord, 'id'>,
    Omit<VocabWord, 'id'>,
    Omit<VocabWord, 'id'>,
    Omit<VocabWord, 'id'>,
    Omit<VocabWord, 'id'>
  ];
  listening: ListeningActivity;
  speakingDescription: string;
  speakingHints: SpeakingHints;
  sampleSpeech: string;
  speechContentPrompt: string;
  speechStructure: SpeechContentStructure;
  softSkills: SoftSkillsChallenge;
  selfEvaluationQuestions: string[];
}

export function buildDay(input: RawDayInput): DayCurriculum {
  const stageInfo =
    STAGES.find(
      (s) => input.dayNumber >= s.startDay && input.dayNumber <= s.endDay
    ) ?? STAGES[0];

  const vocabulary = input.vocabulary.map((v, idx) => ({
    ...v,
    id: `d${input.dayNumber}-v${idx + 1}`,
  })) as DayCurriculum['vocabulary'];

  return {
    dayNumber: input.dayNumber,
    stage: stageInfo.stage,
    stageTitle: stageInfo.title,
    level: stageInfo.level,
    title: input.title,
    speakingObjective: input.speakingObjective,
    speakingDurationMinutes: 15,
    vocabulary,
    listening: input.listening,
    speaking: {
      topic: input.title,
      description: input.speakingDescription,
      difficulty: stageInfo.level,
      durationMinutes: 15,
      objective: input.speakingObjective,
      hints: input.speakingHints,
      sampleSpeech: input.sampleSpeech,
    },
    speechContent: {
      prompt: input.speechContentPrompt,
      suggestedStructure: input.speechStructure,
      sampleSpeech: input.sampleSpeech,
    },
    softSkills: input.softSkills,
    selfEvaluationQuestions: input.selfEvaluationQuestions,
  };
}
