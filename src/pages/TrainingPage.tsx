import React from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { ActivityTimerCard } from '../components/ActivityTimerCard';
import { DayVisualCard } from '../components/DayVisualCard';
import { ListeningSection } from '../components/activities/ListeningSection';
import { SelfEvaluationSection } from '../components/activities/SelfEvaluationSection';
import { SoftSkillsSection } from '../components/activities/SoftSkillsSection';
import { SpeakingSection } from '../components/activities/SpeakingSection';
import { SpeechContentSection } from '../components/activities/SpeechContentSection';
import { VocabularySection } from '../components/activities/VocabularySection';
import { DAILY_ACTIVITIES } from '../constants/stages';
import { useProgress } from '../context/ProgressContext';
import { getDayCurriculum } from '../data/curriculum';

export const TrainingPage: React.FC = () => {
  const { selectedDay, setSelectedDay, getDayProgress } = useProgress();
  const curriculum = getDayCurriculum(selectedDay);
  const dp = getDayProgress(selectedDay);

  const completedCount = DAILY_ACTIVITIES.filter(
    (a) => dp.activities[a.id].completed
  ).length;
  const totalElapsedMins = Math.round(
    DAILY_ACTIVITIES.reduce((sum, a) => sum + dp.activities[a.id].elapsedSeconds, 0) / 60
  );

  const canGoPrev = selectedDay > 1;
  const nextDayProgress = selectedDay < 100 ? getDayProgress(selectedDay + 1) : null;
  const canGoNext = Boolean(nextDayProgress && nextDayProgress.unlocked);

  return (
    <div className="space-y-6">
      {/* Top Day Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                Level {curriculum.dayNumber} / 100 (Day {curriculum.dayNumber})
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {curriculum.stageTitle} • {curriculum.level}
              </span>
              {dp.completed && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Level Cleared
                </span>
              )}
            </div>
            <h2 className="mt-2.5 text-xl font-bold text-slate-900 dark:text-white">
              {curriculum.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {curriculum.speakingObjective}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={() => setSelectedDay(selectedDay - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </button>
            <button
              type="button"
              disabled={!canGoNext}
              onClick={() => setSelectedDay(selectedDay + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              title={!canGoNext && selectedDay < 100 ? 'Complete today to unlock next day' : ''}
            >
              {!canGoNext && selectedDay < 100 && <Lock className="h-3.5 w-3.5" />}
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 60-minute schedule overview bar */}
        <div className="mt-5 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <span>Level {selectedDay} — 60-Minute Quest Progress</span>
            <span>
              {completedCount}/6 activities completed • {totalElapsedMins} mins logged
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${Math.round((completedCount / 6) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Visual Learning Diagram for Today's Topic */}
      <DayVisualCard dayNumber={selectedDay} visual={curriculum.visual} />

      {/* 1. Vocabulary Training - 5 min */}
      <ActivityTimerCard dayNumber={selectedDay} config={DAILY_ACTIVITIES[0]}>
        <VocabularySection words={curriculum.vocabulary} />
      </ActivityTimerCard>

      {/* 2. Listening Practice - 10 min */}
      <ActivityTimerCard dayNumber={selectedDay} config={DAILY_ACTIVITIES[1]}>
        <ListeningSection dayNumber={selectedDay} listening={curriculum.listening} />
      </ActivityTimerCard>

      {/* 3. Speaking Challenge - 15 min */}
      <ActivityTimerCard dayNumber={selectedDay} config={DAILY_ACTIVITIES[2]}>
        <SpeakingSection
          dayNumber={selectedDay}
          speaking={curriculum.speaking}
          targetWords={curriculum.vocabulary.map((v) => v.word)}
        />
      </ActivityTimerCard>

      {/* 4. Speech Content Creation - 10 min */}
      <ActivityTimerCard dayNumber={selectedDay} config={DAILY_ACTIVITIES[3]}>
        <SpeechContentSection
          dayNumber={selectedDay}
          speechContent={curriculum.speechContent}
        />
      </ActivityTimerCard>

      {/* 5. Soft Skills Challenge - 10 min */}
      <ActivityTimerCard dayNumber={selectedDay} config={DAILY_ACTIVITIES[4]}>
        <SoftSkillsSection dayNumber={selectedDay} softSkills={curriculum.softSkills} />
      </ActivityTimerCard>

      {/* 6. Self-Evaluation - 10 min */}
      <ActivityTimerCard dayNumber={selectedDay} config={DAILY_ACTIVITIES[5]}>
        <SelfEvaluationSection
          dayNumber={selectedDay}
          customQuestions={curriculum.selfEvaluationQuestions}
        />
      </ActivityTimerCard>
    </div>
  );
};
