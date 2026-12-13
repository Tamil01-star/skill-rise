import React, { useEffect, useState } from 'react';
import { Box, Maximize2, Orbit, RotateCcw, X } from 'lucide-react';
import type { DayVisual } from '../types/curriculum';

interface DayVisualCardProps {
  dayNumber: number;
  visual: DayVisual;
  compact?: boolean;
}

type CameraPreset = 'iso' | 'front' | 'top' | 'orbit';

const PRESET_ANGLES: Record<Exclude<CameraPreset, 'orbit'>, { rx: number; ry: number }> = {
  iso: { rx: 14, ry: -16 },
  front: { rx: 0, ry: 0 },
  top: { rx: 32, ry: 0 },
};

const Interactive3DStage: React.FC<{
  dayNumber: number;
  visual: DayVisual;
  large?: boolean;
}> = ({ dayNumber, visual, large = false }) => {
  const [preset, setPreset] = useState<CameraPreset>('iso');
  const [rotation, setRotation] = useState<{ rx: number; ry: number }>(PRESET_ANGLES.iso);
  const [selectedNode, setSelectedNode] = useState<number>(0);

  const items = visual.elements.slice(0, 4);
  while (items.length < 4) items.push(`Module ${items.length + 1}`);

  // Gentle auto-orbit mode
  useEffect(() => {
    if (preset !== 'orbit') return;
    let frame = 0;
    const id = window.setInterval(() => {
      frame += 0.06;
      setRotation({
        rx: 12 + Math.sin(frame) * 6,
        ry: Math.cos(frame) * 18,
      });
    }, 50);
    return () => window.clearInterval(id);
  }, [preset]);

  const selectPreset = (next: CameraPreset) => {
    setPreset(next);
    if (next !== 'orbit') {
      setRotation(PRESET_ANGLES[next]);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (preset === 'orbit') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setRotation({
      rx: Math.round(-ny * 22 + 8),
      ry: Math.round(nx * 28),
    });
  };

  const handleMouseLeave = () => {
    if (preset !== 'orbit') {
      setRotation(PRESET_ANGLES[preset]);
    }
  };

  const stageLabel =
    visual.type === 'pyramid'
      ? '3D Hierarchy Stack'
      : visual.type === 'comparison'
      ? '3D Trade-Off Split'
      : visual.type === 'cycle'
      ? '3D Feedback Loop'
      : visual.type === 'timeline'
      ? '3D Execution Timeline'
      : visual.type === 'matrix'
      ? '3D Pillar Grid'
      : '3D System Pipeline';

  return (
    <div className="space-y-3">
      {/* Camera Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
          <Box className="h-3.5 w-3.5" />
          {stageLabel} • Move cursor to tilt
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'iso', label: 'Isometric 3D' },
              { id: 'front', label: 'Front' },
              { id: 'top', label: 'Top-Down' },
              { id: 'orbit', label: 'Auto-Orbit' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => selectPreset(btn.id)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                preset === btn.id
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {btn.id === 'orbit' && <Orbit className="h-3 w-3" />}
              {btn.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => selectPreset('iso')}
            className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400"
            title="Reset 3D view"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 3D Perspective Viewport */}
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`relative overflow-hidden rounded-2xl border border-blue-200/80 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 p-5 sm:p-7 dark:border-blue-900/60 ${
          large ? 'min-h-[380px]' : 'min-h-[270px]'
        }`}
        style={{ perspective: '1100px' }}
      >
        {/* Subtle 3D blueprint grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(96,165,250,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(96,165,250,0.28) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Rotating 3D Platform */}
        <div
          className="relative mx-auto max-w-3xl transition-transform duration-200 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateX(${rotation.rx}deg) rotateY(${rotation.ry}deg)`,
          }}
        >
          {/* Floating Header Plane */}
          <div
            className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-400/30 bg-slate-800/80 px-4 py-2.5 backdrop-blur-xs"
            style={{ transform: 'translateZ(26px)' }}
          >
            <div className="flex items-center gap-2.5">
              <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-bold text-white">
                LVL {dayNumber}
              </span>
              <span className="text-sm font-bold text-white">{visual.headline}</span>
            </div>
            <span className="text-[11px] font-medium text-blue-300">
              Click any 3D block to inspect
            </span>
          </div>

          {/* 3D Extruded Nodes Grid */}
          <div
            className={`grid gap-3.5 ${
              visual.type === 'pyramid'
                ? 'mx-auto max-w-xl grid-cols-1'
                : visual.type === 'comparison' || visual.type === 'matrix'
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            }`}
            style={{ transformStyle: 'preserve-3d' }}
          >
            {items.map((label, idx) => {
              const isSelected = selectedNode === idx;
              const zDepth = isSelected ? 42 : 18 + (idx % 2) * 8;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedNode(idx)}
                  className={`group relative rounded-xl border p-3.5 text-left transition-all duration-200 ${
                    isSelected
                      ? 'border-blue-400 bg-blue-600/90 text-white shadow-[0_18px_35px_rgba(37,99,235,0.45)]'
                      : 'border-slate-700 bg-slate-800/90 text-slate-100 shadow-[0_12px_24px_rgba(2,6,23,0.6)] hover:border-blue-400/70 hover:bg-slate-800'
                  }`}
                  style={{
                    transform: `translateZ(${zDepth}px)`,
                    width:
                      visual.type === 'pyramid'
                        ? `${64 + idx * 12}%`
                        : '100%',
                    marginInline: visual.type === 'pyramid' ? 'auto' : undefined,
                  }}
                >
                  {/* Simulated 3D bottom extrusion edge */}
                  <div
                    className={`pointer-events-none absolute inset-x-1 -bottom-1.5 h-1.5 rounded-b-lg ${
                      isSelected ? 'bg-blue-800' : 'bg-slate-950'
                    }`}
                  />
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-bold ${
                        isSelected
                          ? 'bg-white text-blue-700'
                          : 'bg-blue-500/20 text-blue-300'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-300">
                      {visual.type === 'comparison'
                        ? idx < 2
                          ? 'Option A'
                          : 'Option B'
                        : `Node ${idx + 1}`}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-semibold leading-snug sm:text-sm">
                    {label}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Floating Key Takeaway Base Plane */}
          <div
            className="mt-5 rounded-xl border border-emerald-400/30 bg-slate-950/85 px-4 py-2.5 text-xs text-slate-200"
            style={{ transform: 'translateZ(12px)' }}
          >
            <span className="font-bold text-emerald-400">
              ACTIVE FOCUS (Node 0{selectedNode + 1}: {items[selectedNode]}):{' '}
            </span>
            <span>{visual.takeaway}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const DayVisualCard: React.FC<DayVisualCardProps> = ({
  dayNumber,
  visual,
  compact = false,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Interactive 3D Concept Model — Level {dayNumber}
            </h3>
            {!compact && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {visual.subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Expand 3D
          </button>
        </div>

        <Interactive3DStage dayNumber={dayNumber} visual={visual} />
      </div>

      {expanded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Level {dayNumber}: {visual.headline}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {visual.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close 3D model"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <Interactive3DStage dayNumber={dayNumber} visual={visual} large />
          </div>
        </div>
      )}
    </>
  );
};
