import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, CheckCircle2, Eye, ShieldAlert, Video } from 'lucide-react';
import { useProgress } from '../context/ProgressContext';

const CHECKLIST = [
  { id: 'posture', title: 'Posture Alignment', tip: 'Keep shoulders level, back upright, and head centered in the upper-middle frame.' },
  { id: 'eye', title: 'Eye-Contact Framing', tip: 'Look directly at the webcam lens rather than down at your notes or keyboard.' },
  { id: 'gesture', title: 'Purposeful Hand Gestures', tip: 'Keep hands visible near chest/waist height to emphasize key points naturally.' },
  { id: 'pacing', title: 'Steady Stage Presence', tip: 'Pause calmly for 1.5 seconds between major ideas instead of swaying.' },
];

export const BodyLanguagePage: React.FC = () => {
  const { awardXp } = useProgress();
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Browser camera access is not supported in this environment.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        'Camera permission was denied or unavailable. You can still use the posture and eye-contact guidance checklists below.'
      );
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const completedCount = Object.values(checkedItems).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Video className="h-4 w-4" />
              <span>Body Language &amp; Camera Practice</span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Posture, Eye-Contact &amp; Presentation Framing Studio
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Optional local-only webcam mirror with alignment guides for practicing virtual interviews and talks.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Camera className="h-4 w-4" />
                Enable Practice Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <CameraOff className="h-4 w-4" />
                Turn Off Camera
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
          <span>
            <strong>Privacy &amp; Scope Notice:</strong> Camera video stays 100% inside your browser and is never recorded or uploaded. Visual posture and framing cues are self-practice aids only and do not directly measure or establish a person&apos;s confidence.
          </span>
        </div>
      </div>

      {cameraError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
          {cameraError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Video Stage */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Live Framing Mirror
            </span>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={showGrid}
                onChange={(e) => setShowGrid(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-blue-600"
              />
              Show Eye-Line &amp; Posture Guide
            </label>
          </div>

          <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-slate-900">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`h-full w-full scale-x-[-1] object-cover ${
                cameraActive ? 'block' : 'hidden'
              }`}
            />
            {!cameraActive && (
              <div className="px-6 text-center text-slate-400">
                <Eye className="mx-auto h-10 w-10 opacity-60" />
                <p className="mt-2 text-sm font-medium">
                  Camera is off. Click &ldquo;Enable Practice Camera&rdquo; to preview your posture and framing.
                </p>
              </div>
            )}

            {cameraActive && showGrid && (
              <div className="pointer-events-none absolute inset-0">
                {/* Rule-of-thirds eye line */}
                <div className="absolute inset-x-0 top-1/3 border-t border-dashed border-emerald-400/70" />
                <span className="absolute top-[30%] right-3 rounded bg-slate-950/70 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Target Eye Line
                </span>
                {/* Center vertical axis */}
                <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-blue-400/50" />
              </div>
            )}
          </div>
        </div>

        {/* Guidance Checklist */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Presentation Practice Checklist ({completedCount}/{CHECKLIST.length})
          </h3>
          {CHECKLIST.map((item) => (
            <label
              key={item.id}
              className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50"
            >
              <input
                type="checkbox"
                checked={Boolean(checkedItems[item.id])}
                onChange={(e) =>
                  setCheckedItems((p) => ({ ...p, [item.id]: e.target.checked }))
                }
                className="mt-0.5 h-4 w-4 rounded accent-blue-600"
              />
              <div className="text-xs">
                <p className="font-semibold text-slate-900 dark:text-white">{item.title}</p>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">{item.tip}</p>
              </div>
            </label>
          ))}

          <button
            type="button"
            disabled={completedCount < CHECKLIST.length}
            onClick={() => awardXp(20, 'Completed Body Language Framing Drill', 'Body Language')}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            Log Body Language Practice (+20 XP)
          </button>
        </div>
      </div>
    </div>
  );
};
