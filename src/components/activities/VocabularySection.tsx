import React from 'react';
import { BookCheck, RotateCw, Volume2 } from 'lucide-react';
import { useProgress } from '../../context/ProgressContext';
import type { VocabWord } from '../../types/curriculum';

interface VocabularySectionProps {
  words: VocabWord[];
}

export const VocabularySection: React.FC<VocabularySectionProps> = ({ words }) => {
  const { state, setVocabStatus } = useProgress();

  const speakWord = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.9;
      window.speechSynthesis.speak(utter);
    }
  };

  return (
    <div className="space-y-3">
      {words.map((item) => {
        const status = state.vocabStatus[item.id] ?? 'unseen';
        return (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    {item.word}
                  </h4>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    /{item.pronunciation}/
                  </span>
                  <button
                    type="button"
                    onClick={() => speakWord(item.word)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                    title="Listen to pronunciation"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-blue-600" />
                    Pronounce
                  </button>
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                    Synonym: {item.synonym}
                  </span>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-200">
                  <span className="font-semibold">Meaning:</span> {item.meaning}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">Tamil:</span> {item.tamilMeaning}
                </p>
                <p className="text-xs italic text-slate-600 dark:text-slate-300">
                  &ldquo;{item.example}&rdquo;
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVocabStatus(item.id, 'learned')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    status === 'learned'
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <BookCheck className="h-3.5 w-3.5" />
                  Learned
                </button>
                <button
                  type="button"
                  onClick={() => setVocabStatus(item.id, 'revision')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    status === 'revision'
                      ? 'bg-amber-500 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Need Revision
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
