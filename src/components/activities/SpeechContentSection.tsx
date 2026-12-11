import React, { useState } from 'react';
import { Check, Copy, Eye, Lightbulb, Save, Sparkles, Trash2 } from 'lucide-react';
import { useProgress } from '../../context/ProgressContext';
import type { SpeechContentTask } from '../../types/curriculum';
import type { SpeechDraft } from '../../types/progress';
import { ConfirmDialog } from '../ConfirmDialog';

interface SpeechContentSectionProps {
  dayNumber: number;
  speechContent: SpeechContentTask;
}

const FIELDS: { key: keyof Omit<SpeechDraft, 'updatedAt'>; label: string; placeholder: string }[] = [
  { key: 'introduction', label: 'Introduction', placeholder: 'Write your opening hook and topic intro...' },
  { key: 'mainPoint1', label: 'Main Point 1', placeholder: 'Write your first key idea...' },
  { key: 'mainPoint2', label: 'Main Point 2', placeholder: 'Write your second key idea...' },
  { key: 'mainPoint3', label: 'Main Point 3', placeholder: 'Write your third key idea...' },
  { key: 'example', label: 'Real-life Example', placeholder: 'Add a personal or real-world example...' },
  { key: 'conclusion', label: 'Conclusion', placeholder: 'Write your closing takeaway...' },
];

export const SpeechContentSection: React.FC<SpeechContentSectionProps> = ({
  dayNumber,
  speechContent,
}) => {
  const { getDayProgress, saveSpeechDraft, clearSpeechDraft, revealHint } = useProgress();
  const dp = getDayProgress(dayNumber);
  const draft = dp.speechDraft;
  const hintsRevealed = dp.hintsRevealed.speechContent;

  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [showSample, setShowSample] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const combinedText = FIELDS.map((f) => draft[f.key].trim())
    .filter(Boolean)
    .join('\n\n');

  const wordCount = combinedText
    ? combinedText.split(/\s+/).filter(Boolean).length
    : 0;

  const hasAttemptedDraft = wordCount >= 12;

  const handleFieldChange = (key: keyof Omit<SpeechDraft, 'updatedAt'>, value: string) => {
    saveSpeechDraft(dayNumber, {
      ...draft,
      [key]: value,
    });
  };

  const handleManualSave = () => {
    saveSpeechDraft(dayNumber, draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleCopy = async () => {
    if (!combinedText) return;
    try {
      await navigator.clipboard.writeText(combinedText);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
          <span className="font-semibold text-blue-700 dark:text-blue-400">Task:</span>{' '}
          {speechContent.prompt}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {!hintsRevealed && (
              <button
                type="button"
                onClick={() => revealHint(dayNumber, 'speechContent')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
              >
                <Eye className="h-3.5 w-3.5" />
                Reveal Content Hints
              </button>
            )}
            <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 shadow-2xs dark:bg-slate-900 dark:text-slate-300">
              {wordCount} words • Auto-saved
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleManualSave}
              className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {savedNotice ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              {savedNotice ? 'Saved' : 'Save Draft'}
            </button>

            <button
              type="button"
              onClick={handleCopy}
              disabled={!combinedText}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
            >
              {copiedNotice ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedNotice ? 'Copied' : 'Copy Speech'}
            </button>

            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={wordCount === 0}
              className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/50 dark:bg-slate-900 dark:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Hidden Suggested Speech Structure */}
      {hintsRevealed && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
            <Lightbulb className="h-4 w-4" />
            Suggested Speech Structure
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div
                key={f.key}
                className="rounded-lg bg-white p-2.5 text-xs text-slate-700 shadow-2xs dark:bg-slate-900 dark:text-slate-300"
              >
                <span className="font-semibold text-slate-900 dark:text-white">{f.label}: </span>
                {speechContent.suggestedStructure[f.key]}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6 Editable Text Areas */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key} className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {f.label}
            </label>
            <textarea
              rows={3}
              value={draft[f.key]}
              onChange={(e) => handleFieldChange(f.key, e.target.value)}
              placeholder={f.placeholder}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        ))}
      </div>

      {/* Sample speech unlocked after user attempts their own draft */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40">
        {!hasAttemptedDraft ? (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Write at least 12 words in your own draft above to unlock the level-matched sample speech.
          </p>
        ) : (
          <div>
            <button
              type="button"
              onClick={() => setShowSample((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {showSample ? 'Hide Sample Speech' : 'View Sample Speech'}
            </button>
            {showSample && (
              <p className="mt-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {speechContent.sampleSpeech}
              </p>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear Speech Draft?"
        message="This will erase all six sections of your speech draft for this day. This action cannot be undone."
        confirmLabel="Clear Content"
        onConfirm={() => {
          clearSpeechDraft(dayNumber);
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
};
