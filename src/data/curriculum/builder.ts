import { STAGES } from '../../constants/stages';
import type {
  DayCurriculum,
  DayVisual,
  ListeningActivity,
  SoftSkillsChallenge,
  SpeakingHints,
  SpeechContentStructure,
  SpeechTemplateId,
  VocabWord,
} from '../../types/curriculum';

export interface RawDayInput {
  dayNumber: number;
  title: string;
  speakingObjective: string;
  visual?: DayVisual;
  recommendedTemplate?: SpeechTemplateId;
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

function buildFallbackVisual(input: RawDayInput): DayVisual {
  const types: DayVisual['type'][] = ['flow', 'pyramid', 'comparison', 'cycle', 'matrix', 'timeline'];
  const type = types[(input.dayNumber - 1) % types.length];
  return {
    type,
    headline: input.title,
    subtitle: input.speakingObjective,
    elements: [
      input.vocabulary[0].word,
      input.vocabulary[1].word,
      input.vocabulary[2].word,
      input.softSkills.skillCategory,
    ],
    takeaway: input.speakingHints.conclusion,
  };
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
    visual: input.visual ?? buildFallbackVisual(input),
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
      recommendedTemplate: input.recommendedTemplate ?? 'standard',
      suggestedStructure: input.speechStructure,
      sampleSpeech: input.sampleSpeech,
    },
    softSkills: input.softSkills,
    selfEvaluationQuestions: input.selfEvaluationQuestions,
  };
}
