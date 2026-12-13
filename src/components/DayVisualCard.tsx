import React, { useRef, useState } from 'react';
import { Download, Eye, Maximize2, X } from 'lucide-react';
import type { DayVisual } from '../types/curriculum';

interface DayVisualCardProps {
  dayNumber: number;
  visual: DayVisual;
  compact?: boolean;
}

function truncateLabel(text: string, max = 24): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + '…';
}

const DiagramSvg: React.FC<{ dayNumber: number; visual: DayVisual }> = ({
  dayNumber,
  visual,
}) => {
  const items = visual.elements.slice(0, 4);
  while (items.length < 4) items.push(`Step ${items.length + 1}`);

  return (
    <svg
      viewBox="0 0 760 280"
      className="h-auto w-full select-none"
      role="img"
      aria-label={`Visual diagram for Day ${dayNumber}: ${visual.headline}`}
    >
      <defs>
        <linearGradient id={`bg-${dayNumber}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#eff6ff" />
          <stop offset="100%" stopColor="#f8fafc" />
        </linearGradient>
        <marker
          id={`arrow-${dayNumber}`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
        </marker>
      </defs>

      {/* Canvas */}
      <rect
        x="2"
        y="2"
        width="756"
        height="276"
        rx="16"
        fill={`url(#bg-${dayNumber})`}
        stroke="#bfdbfe"
        strokeWidth="1.5"
      />

      {/* Top Header Strip */}
      <rect x="20" y="18" width="94" height="24" rx="12" fill="#1d4ed8" />
      <text
        x="67"
        y="34"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="11"
        fontWeight="700"
        fontFamily="Inter, sans-serif"
      >
        DAY {dayNumber} VISUAL
      </text>
      <text
        x="128"
        y="34"
        fill="#0f172a"
        fontSize="14"
        fontWeight="700"
        fontFamily="Inter, sans-serif"
      >
        {truncateLabel(visual.headline, 58)}
      </text>

      {/* Diagram Body by Type */}
      {visual.type === 'flow' && (
        <g>
          {items.map((label, idx) => {
            const x = 28 + idx * 182;
            return (
              <g key={idx}>
                <rect
                  x={x}
                  y="78"
                  width="152"
                  height="96"
                  rx="14"
                  fill="#ffffff"
                  stroke="#3b82f6"
                  strokeWidth="1.5"
                />
                <circle cx={x + 24} cy="102" r="12" fill="#dbeafe" />
                <text
                  x={x + 24}
                  y="106"
                  textAnchor="middle"
                  fill="#1d4ed8"
                  fontSize="11"
                  fontWeight="700"
                >
                  0{idx + 1}
                </text>
                <text
                  x={x + 14}
                  y="136"
                  fill="#0f172a"
                  fontSize="12"
                  fontWeight="600"
                >
                  {truncateLabel(label, 19)}
                </text>
                <text x={x + 14} y="156" fill="#64748b" fontSize="10">
                  Stage {idx + 1}
                </text>
                {idx < 3 && (
                  <line
                    x1={x + 154}
                    y1="126"
                    x2={x + 178}
                    y2="126"
                    stroke="#2563eb"
                    strokeWidth="2"
                    markerEnd={`url(#arrow-${dayNumber})`}
                  />
                )}
              </g>
            );
          })}
        </g>
      )}

      {visual.type === 'pyramid' && (
        <g>
          {items.map((label, idx) => {
            const widths = [220, 340, 460, 580];
            const w = widths[idx];
            const x = (760 - w) / 2;
            const y = 62 + idx * 38;
            const fills = ['#1d4ed8', '#2563eb', '#3b82f6', '#60a5fa'];
            return (
              <g key={idx}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height="32"
                  rx="8"
                  fill={fills[idx]}
                />
                <text
                  x="380"
                  y={y + 20}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="12"
                  fontWeight="600"
                >
                  {idx + 1}. {truncateLabel(label, 38)}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {visual.type === 'comparison' && (
        <g>
          <rect
            x="36"
            y="68"
            width="320"
            height="136"
            rx="14"
            fill="#ffffff"
            stroke="#94a3b8"
            strokeWidth="1.5"
          />
          <rect x="36" y="68" width="320" height="32" rx="14" fill="#e2e8f0" />
          <text x="196" y="88" textAnchor="middle" fill="#334155" fontSize="12" fontWeight="700">
            OPTION A / BASELINE
          </text>
          <text x="56" y="128" fill="#0f172a" fontSize="13" fontWeight="600">
            • {truncateLabel(items[0], 32)}
          </text>
          <text x="56" y="158" fill="#475569" fontSize="12">
            • {truncateLabel(items[1], 32)}
          </text>

          <circle cx="380" cy="136" r="18" fill="#1d4ed8" />
          <text x="380" y="140" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
            VS
          </text>

          <rect
            x="404"
            y="68"
            width="320"
            height="136"
            rx="14"
            fill="#ffffff"
            stroke="#2563eb"
            strokeWidth="2"
          />
          <rect x="404" y="68" width="320" height="32" rx="14" fill="#1d4ed8" />
          <text x="564" y="88" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">
            OPTION B / TARGET
          </text>
          <text x="424" y="128" fill="#0f172a" fontSize="13" fontWeight="600">
            • {truncateLabel(items[2], 32)}
          </text>
          <text x="424" y="158" fill="#1e40af" fontSize="12">
            • {truncateLabel(items[3], 32)}
          </text>
        </g>
      )}

      {visual.type === 'cycle' && (
        <g>
          <circle
            cx="380"
            cy="134"
            r="68"
            fill="none"
            stroke="#93c5fd"
            strokeWidth="2.5"
            strokeDasharray="6 4"
          />
          <circle cx="380" cy="134" r="34" fill="#dbeafe" />
          <text x="380" y="138" textAnchor="middle" fill="#1e3a8a" fontSize="11" fontWeight="700">
            LOOP
          </text>
          {[
            { x: 305, y: 58 },
            { x: 485, y: 112 },
            { x: 305, y: 170 },
            { x: 125, y: 112 },
          ].map((pos, idx) => (
            <g key={idx}>
              <rect
                x={pos.x}
                y={pos.y}
                width="150"
                height="40"
                rx="10"
                fill="#ffffff"
                stroke="#2563eb"
                strokeWidth="1.5"
              />
              <text
                x={pos.x + 75}
                y={pos.y + 24}
                textAnchor="middle"
                fill="#0f172a"
                fontSize="11"
                fontWeight="600"
              >
                {idx + 1}. {truncateLabel(items[idx], 18)}
              </text>
            </g>
          ))}
        </g>
      )}

      {visual.type === 'matrix' && (
        <g>
          {[
            { x: 60, y: 64, bg: '#ffffff', stroke: '#3b82f6' },
            { x: 390, y: 64, bg: '#eff6ff', stroke: '#1d4ed8' },
            { x: 60, y: 140, bg: '#f8fafc', stroke: '#94a3b8' },
            { x: 390, y: 140, bg: '#ffffff', stroke: '#3b82f6' },
          ].map((box, idx) => (
            <g key={idx}>
              <rect
                x={box.x}
                y={box.y}
                width="310"
                height="64"
                rx="12"
                fill={box.bg}
                stroke={box.stroke}
                strokeWidth="1.5"
              />
              <text x={box.x + 16} y={box.y + 26} fill="#1d4ed8" fontSize="10" fontWeight="700">
                PILLAR 0{idx + 1}
              </text>
              <text x={box.x + 16} y={box.y + 46} fill="#0f172a" fontSize="13" fontWeight="600">
                {truncateLabel(items[idx], 34)}
              </text>
            </g>
          ))}
        </g>
      )}

      {visual.type === 'timeline' && (
        <g>
          <line x1="80" y1="132" x2="680" y2="132" stroke="#93c5fd" strokeWidth="4" strokeLinecap="round" />
          {items.map((label, idx) => {
            const cx = 110 + idx * 180;
            return (
              <g key={idx}>
                <circle cx={cx} cy="132" r="14" fill="#1d4ed8" />
                <text x={cx} y="136" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
                  T{idx + 1}
                </text>
                <rect
                  x={cx - 72}
                  y={idx % 2 === 0 ? 64 : 158}
                  width="144"
                  height="44"
                  rx="10"
                  fill="#ffffff"
                  stroke="#3b82f6"
                  strokeWidth="1.5"
                />
                <text
                  x={cx}
                  y={idx % 2 === 0 ? 90 : 184}
                  textAnchor="middle"
                  fill="#0f172a"
                  fontSize="11"
                  fontWeight="600"
                >
                  {truncateLabel(label, 19)}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* Bottom Takeaway Bar */}
      <rect x="20" y="224" width="720" height="38" rx="10" fill="#0f172a" />
      <text x="36" y="247" fill="#93c5fd" fontSize="11" fontWeight="700">
        KEY TAKEAWAY:
      </text>
      <text x="136" y="247" fill="#ffffff" fontSize="11" fontWeight="500">
        {truncateLabel(visual.takeaway, 82)}
      </text>
    </svg>
  );
};

export const DayVisualCard: React.FC<DayVisualCardProps> = ({
  dayNumber,
  visual,
  compact = false,
}) => {
  const [expanded, setExpanded] = useState(false);
  const svgContainerRef = useRef<HTMLDivElement | null>(null);

  const handleDownloadSvg = () => {
    const svgEl = svgContainerRef.current?.querySelector('svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillrise-day-${dayNumber}-visual.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Visual Concept Diagram — Day {dayNumber}
              </h3>
              {!compact && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {visual.subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Download diagram as SVG"
            >
              <Download className="h-3.5 w-3.5" />
              Save
            </button>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Expand
            </button>
          </div>
        </div>

        <div ref={svgContainerRef} className="overflow-hidden rounded-xl">
          <DiagramSvg dayNumber={dayNumber} visual={visual} />
        </div>
      </div>

      {expanded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Day {dayNumber}: {visual.headline}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {visual.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close visual"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <DiagramSvg dayNumber={dayNumber} visual={visual} />
          </div>
        </div>
      )}
    </>
  );
};
