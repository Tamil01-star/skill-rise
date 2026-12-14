import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Cpu,
  Database,
  Download,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useProgress } from '../context/ProgressContext';
import { aiClient } from '../services/aiClient';

export const SettingsPage: React.FC = () => {
  const {
    state,
    authUser,
    dbSyncStatus,
    updateSettings,
    resetAllProgress,
    exportProgressJson,
    importProgressJson,
  } = useProgress();

  const [aiStatus, setAiStatus] = useState<{ geminiConfigured: boolean; mode: string }>({
    geminiConfigured: false,
    mode: 'checking',
  });

  useEffect(() => {
    void aiClient.getStatus().then(setAiStatus);
  }, []);

  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillrise100-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ type: 'ok', text: 'Progress exported as JSON successfully.' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importProgressJson(String(reader.result ?? ''));
        setStatusMsg({ type: 'ok', text: 'Progress imported successfully!' });
      } catch {
        setStatusMsg({ type: 'err', text: 'Invalid JSON backup file.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          <Settings className="h-4 w-4" />
          <span>Settings &amp; Data</span>
        </div>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          Preferences, Reminders &amp; Backup
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Customize appearance, daily training reminders, and export or import your 100-day progress.
        </p>
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            statusMsg.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Profile & Appearance */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          AI Engine &amp; Database Status
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
            <Cpu className="h-5 w-5 text-blue-600" />
            <div>
              <p className="font-bold text-slate-900 dark:text-white">
                {aiStatus.geminiConfigured ? 'Google Gemini API Active' : 'Smart Local NLP Evaluator'}
              </p>
              <p className="text-slate-500">
                {aiStatus.geminiConfigured
                  ? 'Live LLM responses enabled securely via server .env'
                  : 'Add GEMINI_API_KEY in server .env to upgrade to live Gemini responses'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
            <Database className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="font-bold text-slate-900 dark:text-white">
                Neon PostgreSQL ({dbSyncStatus})
              </p>
              <p className="text-slate-500">
                Account: {authUser ? `${authUser.displayName} (${authUser.email})` : 'Default Learner Profile'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Profile & Appearance */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Profile &amp; Appearance
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Your Display Name
            </label>
            <input
              type="text"
              value={state.settings.userName}
              onChange={(e) => updateSettings({ userName: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Theme Mode
            </label>
            <div className="mt-1.5 flex gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'light' })}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  state.settings.theme === 'light'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Sun className="h-4 w-4" />
                Light
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'dark' })}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  state.settings.theme === 'dark'
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Moon className="h-4 w-4" />
                Dark
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Daily Reminder */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-blue-600" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Daily Training Reminder
          </h3>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={state.settings.reminderEnabled}
              onChange={(e) => updateSettings({ reminderEnabled: e.target.checked })}
              className="h-4 w-4 rounded accent-blue-600"
            />
            Enable daily 1-hour practice reminder preference
          </label>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Preferred Time:
            </span>
            <input
              type="time"
              value={state.settings.reminderTime}
              onChange={(e) => updateSettings({ reminderTime: e.target.value })}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Backup & Reset */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Backup, Export &amp; Reset
        </h3>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-4 w-4" />
            Export Progress (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Upload className="h-4 w-4" />
            Import Progress (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
          >
            <RotateCcw className="h-4 w-4" />
            Reset 100-Day Challenge
          </button>

          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            <Trash2 className="h-4 w-4" />
            Clear Saved Data
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset 100-Day Challenge?"
        message="This will reset all 100 days, timers, evaluations, and streaks back to Day 1. Export a JSON backup first if you want to keep your history."
        confirmLabel="Reset Challenge"
        onConfirm={() => {
          resetAllProgress();
          setConfirmReset(false);
          setStatusMsg({ type: 'ok', text: 'Challenge reset to Day 1.' });
        }}
        onCancel={() => setConfirmReset(false)}
      />

      <ConfirmDialog
        open={confirmClear}
        title="Clear All Saved Data?"
        message="This will permanently erase all saved progress, vocabulary status, speech drafts, and journal entries from LocalStorage."
        confirmLabel="Clear All Data"
        onConfirm={() => {
          resetAllProgress();
          setConfirmClear(false);
          setStatusMsg({ type: 'ok', text: 'All saved local data cleared.' });
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
};
