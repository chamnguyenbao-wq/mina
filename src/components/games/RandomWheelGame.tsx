import React, { useMemo, useRef, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import type { Activity, ActivityItem, ThemeMeta } from '../../types';
import { soundEngine } from '../../utils/sound';

interface RandomWheelGameProps {
  activity: Activity;
  theme: ThemeMeta;
}

const SLICE_PALETTE = [
  '#2563EB',
  '#059669',
  '#D97706',
  '#DC2626',
  '#7C3AED',
  '#0284C7',
  '#DB2777',
  '#0D9488',
];

export const RandomWheelGame: React.FC<RandomWheelGameProps> = ({ activity, theme }) => {
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<ActivityItem | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const tickTimerRef = useRef<number | null>(null);

  const activeItems = useMemo(
    () => activity.items.filter((it) => !eliminatedIds.includes(it.id)),
    [activity.items, eliminatedIds]
  );

  const sliceAngle = activeItems.length > 0 ? 360 / activeItems.length : 360;

  const handleSpin = () => {
    if (spinning || activeItems.length === 0) return;
    setSpinning(true);
    setWinner(null);
    setShowAnswer(false);

    const extraTurns = 5 * 360 + Math.random() * 360;
    const nextRotation = rotation + extraTurns;
    setRotation(nextRotation);

    let tickCount = 0;
    const playTicks = () => {
      if (tickCount < 16) {
        soundEngine.playTick();
        tickCount++;
        tickTimerRef.current = window.setTimeout(playTicks, 75 + tickCount * 16);
      }
    };
    playTicks();

    window.setTimeout(() => {
      if (tickTimerRef.current) clearTimeout(tickTimerRef.current);
      // Pointer sits at top (0 deg / 12 o'clock). Find which slice lands at top.
      const normalized = ((360 - (nextRotation % 360)) + 360) % 360;
      const landedIndex = Math.floor(normalized / sliceAngle) % activeItems.length;
      setWinner(activeItems[landedIndex]);
      setSpinning(false);
      soundEngine.playVictory();
    }, 3200);
  };

  const handleEliminateWinner = () => {
    if (!winner) return;
    setEliminatedIds((prev) => [...prev, winner.id]);
    setWinner(null);
    setShowAnswer(false);
  };

  const handleRestoreAll = () => {
    setEliminatedIds([]);
    setWinner(null);
    setShowAnswer(false);
  };

  return (
    <div className="flex h-full flex-col items-center justify-between gap-6 p-6 md:p-8">
      <div className="flex w-full items-center justify-between text-sm">
        <span className={`font-mono-nums font-medium ${theme.textMuted}`}>
          Remaining slices: {activeItems.length} / {activity.items.length}
        </span>
        {eliminatedIds.length > 0 && (
          <button
            type="button"
            onClick={handleRestoreAll}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore All ({eliminatedIds.length})
          </button>
        )}
      </div>

      {/* Wheel + Selected Result Split */}
      <div className="grid w-full max-w-3xl flex-1 grid-cols-1 items-center gap-8 md:grid-cols-12">
        <div className="relative mx-auto flex items-center justify-center md:col-span-7">
          {/* Pointer */}
          <div className="pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2">
            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
              <polygon points="14,26 2,4 26,4" fill="#0F172A" stroke="#FFFFFF" strokeWidth="2" />
            </svg>
          </div>

          {activeItems.length > 0 ? (
            <div className="relative h-72 w-72 sm:h-80 sm:w-80">
              <svg
                viewBox="-150 -150 300 300"
                className="h-full w-full drop-shadow-sm"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: spinning ? 'transform 3.2s cubic-bezier(0.15, 0.85, 0.25, 1)' : 'none',
                }}
              >
                {activeItems.map((item, idx) => {
                  const startRad = ((idx * sliceAngle - 90) * Math.PI) / 180;
                  const endRad = (((idx + 1) * sliceAngle - 90) * Math.PI) / 180;
                  const x1 = Math.cos(startRad) * 142;
                  const y1 = Math.sin(startRad) * 142;
                  const x2 = Math.cos(endRad) * 142;
                  const y2 = Math.sin(endRad) * 142;
                  const largeArc = sliceAngle > 180 ? 1 : 0;
                  const pathD =
                    activeItems.length === 1
                      ? 'M 0 -142 A 142 142 0 1 1 -0.01 -142 Z'
                      : `M 0 0 L ${x1} ${y1} A 142 142 0 ${largeArc} 1 ${x2} ${y2} Z`;
                  const midAngle = idx * sliceAngle + sliceAngle / 2 - 90;
                  const label =
                    item.prompt.length > 18 ? `${item.prompt.slice(0, 16)}…` : item.prompt;

                  return (
                    <g key={item.id}>
                      <path
                        d={pathD}
                        fill={SLICE_PALETTE[idx % SLICE_PALETTE.length]}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <text
                        x="82"
                        y="4"
                        fill="#FFFFFF"
                        fontSize="10.5"
                        fontWeight="600"
                        textAnchor="middle"
                        transform={`rotate(${midAngle})`}
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
                <circle cx="0" cy="0" r="24" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
              </svg>

              <button
                type="button"
                onClick={handleSpin}
                disabled={spinning}
                className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#0F172A] text-xs font-bold uppercase tracking-wider text-white shadow transition-transform hover:scale-105 disabled:opacity-60"
              >
                Spin
              </button>
            </div>
          ) : (
            <div className={`rounded-xl border p-8 text-center ${theme.surfaceBg} ${theme.surfaceBorder}`}>
              <p className={`text-sm font-medium ${theme.textPrimary}`}>All slices have been eliminated.</p>
              <button
                type="button"
                onClick={handleRestoreAll}
                className="mt-4 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white"
              >
                Restore Wheel
              </button>
            </div>
          )}
        </div>

        {/* Result Panel */}
        <div className={`flex flex-col justify-between gap-4 rounded-xl border p-6 md:col-span-5 ${theme.surfaceBg} ${theme.surfaceBorder}`}>
          {winner ? (
            <>
              <div>
                <p className={`text-xs font-semibold ${theme.accentText}`}>Selected Item</p>
                <h4 className={`mt-2 text-lg font-semibold leading-snug ${theme.textPrimary}`}>
                  {winner.prompt}
                </h4>
                {winner.answer && !winner.answer.startsWith('Speaking prompt') && (
                  <div className="mt-4">
                    {showAnswer ? (
                      <p className={`rounded-lg border p-3 text-sm font-medium ${theme.surfaceBorder} ${theme.textPrimary}`}>
                        Answer: {winner.answer}
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowAnswer(true)}
                        className={`text-xs font-semibold underline ${theme.accentText}`}
                      >
                        Reveal Answer
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSpin}
                  disabled={spinning}
                  className="flex-1 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                >
                  Spin Again
                </button>
                <button
                  type="button"
                  onClick={handleEliminateWinner}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium whitespace-nowrap ${theme.surfaceBorder} ${theme.textPrimary}`}
                >
                  <Trash2 className="h-4 w-4" />
                  Eliminate
                </button>
              </div>
            </>
          ) : (
            <div className="py-6 text-center">
              <p className={`text-base font-semibold ${theme.textPrimary}`}>
                {spinning ? 'Spinning the wheel...' : 'Ready to Spin'}
              </p>
              <p className={`mt-1.5 text-sm ${theme.textMuted}`}>
                Click the center button to pick a random item for your class.
              </p>
              <button
                type="button"
                onClick={handleSpin}
                disabled={spinning || activeItems.length === 0}
                className="mt-5 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                Spin the Wheel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
