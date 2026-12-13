import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, AlertCircle } from 'lucide-react';
import { formatDuration } from './ActivityTimerCard';
import { LiveSpeechAnalyzer } from './LiveSpeechAnalyzer';

interface AudioRecorderPanelProps {
  onRecordingSaved?: () => void;
  targetWords?: string[];
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const AudioRecorderPanel: React.FC<AudioRecorderPanelProps> = ({
  onRecordingSaved,
  targetWords = [],
}) => {
  const [recording, setRecording] = useState(false);
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const intervalRef = useRef<number | null>(null);

  const speechRecCtor =
    typeof window !== 'undefined'
      ? ((window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ??
         (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition)
      : undefined;
  const recognitionSupported = Boolean(speechRecCtor);

  useEffect(() => {
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Audio recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      setTranscript('');

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        onRecordingSaved?.();
      };

      if (speechRecCtor) {
        try {
          const rec = new speechRecCtor();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = 'en-US';
          rec.onresult = (event) => {
            let full = '';
            for (let i = 0; i < event.results.length; i++) {
              full += event.results[i][0].transcript + ' ';
            }
            setTranscript(full);
          };
          rec.onerror = () => {
            // Keep recording even if speech recognition hits a transient issue
          };
          rec.start();
          recognitionRef.current = rec;
        } catch {
          recognitionRef.current = null;
        }
      }

      recorder.start();
      setStopwatchSeconds(0);
      setRecording(true);
      intervalRef.current = window.setInterval(() => {
        setStopwatchSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError(
        'Microphone permission was denied or unavailable. You can still use the stopwatch and speak aloud.'
      );
    }
  };

  const stopRecording = () => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const deleteRecording = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null);
    setTranscript('');
    setStopwatchSeconds(0);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Local Voice Recorder, Stopwatch &amp; Fluency Analyzer
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Stored only in your browser session for self-review — never uploaded.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-sm font-semibold text-slate-800 shadow-2xs dark:bg-slate-900 dark:text-slate-200">
            {formatDuration(stopwatchSeconds)}
          </span>
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Mic className="h-3.5 w-3.5" />
              Record Speech
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              <Square className="h-3.5 w-3.5" />
              Stop Recording
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {audioUrl && (
        <div className="mt-3 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-900">
          <audio controls src={audioUrl} className="h-9 w-full" />
          <button
            type="button"
            onClick={deleteRecording}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      )}

      {(recording || transcript) && (
        <LiveSpeechAnalyzer
          transcript={transcript}
          elapsedSeconds={stopwatchSeconds}
          targetWords={targetWords}
          recognitionSupported={recognitionSupported}
        />
      )}
    </div>
  );
};
