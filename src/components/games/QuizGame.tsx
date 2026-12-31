import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, Sparkles, XCircle } from 'lucide-react';
import type { Activity, ThemeMeta } from '../../types';
import { soundEngine } from '../../utils/sound';

interface QuizGameProps {
  activity: Activity;
  theme: ThemeMeta;
  onComplete: (result: { score: number; maxScore: number; timeMs: number }) => void;
}

function buildOptions(activity: Activity, itemIndex: number): string[] {
  const item = activity.items[itemIndex];
  if (item.options && item.options.length >= 2) {
    return item.options;
  }
  const pool = Array.from(
    new Set(
      activity.items
        .map((it) => it.answer)
        .filter((ans) => ans && ans !== item.answer)
    )
  );
  const shuffledDistractors = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
  return [item.answer, ...shuffledDistractors].sort(() => Math.random() - 0.5);
}

export const QuizGame: React.FC<QuizGameProps> = ({ activity, theme, onComplete }) => {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [eliminated, setEliminated] = useState<string[]>([]);
  const [lifelineUsed, setLifelineUsed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [startTime] = useState(() => Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);

  const questions = useMemo(
    () =>
      activity.items.map((item, i) => ({
        ...item,
        computedOptions: buildOptions(activity, i),
      })),
    [activity]
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startTime) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [startTime]);

  const current = questions[index];

  const handleSelect = (option: string) => {
    if (selected !== null) return;
    setSelected(option);
    const isCorrect = option === current.answer;
    const nextScore = isCorrect ? score + 1 : score;

    if (isCorrect) {
      soundEngine.playCorrect();
      setScore(nextScore);
      setStreak((s) => s + 1);
    } else {
      soundEngine.playIncorrect();
      setStreak(0);
    }

    window.setTimeout(() => {
      if (index + 1 < questions.length) {
        setIndex((prev) => prev + 1);
        setSelected(null);
        setEliminated([]);
        setShowHint(false);
      } else {
        soundEngine.playVictory();
        onComplete({
          score: nextScore,
          maxScore: questions.length,
          timeMs: Date.now() - startTime,
        });
      }
    }, 950);
  };

  const handleLifeline = () => {
    if (lifelineUsed || selected !== null) return;
    const wrongs = current.computedOptions.filter((o) => o !== current.answer);
    const toRemove = wrongs.slice(0, Math.min(2, Math.max(1, wrongs.length - 1)));
    setEliminated(toRemove);
    setLifelineUsed(true);
    soundEngine.playTick();
  };

  // Keyboard shortcuts 1–4
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selected !== null) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= current.computedOptions.length) {
        const opt = current.computedOptions[num - 1];
        if (!eliminated.includes(opt)) {
          handleSelect(opt);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const progressPct = ((index + (selected ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="flex h-full flex-col justify-between gap-6 p-6 md:p-8">
      {/* Top HUD */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className={`font-mono-nums font-medium ${theme.textMuted}`}>
            Question {index + 1} / {questions.length}
          </div>
          <div className="flex items-center gap-5">
            {streak >= 2 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                <Sparkles className="h-3.5 w-3.5" />
                {streak} Streak
              </span>
            )}
            <span className={`font-mono-nums font-semibold ${theme.textPrimary}`}>
              Score: {score}/{questions.length}
            </span>
            <span className={`font-mono-nums ${theme.textMuted}`}>
              {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, '0')}
            </span>
          </div>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
          <div
            className={`h-full transition-all duration-300 ${theme.accentBg}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6">
        <div className={`rounded-xl border p-6 md:p-8 text-center ${theme.surfaceBg} ${theme.surfaceBorder}`}>
          <h3 className={`text-xl md:text-2xl font-semibold leading-snug ${theme.textPrimary}`}>
            {current.prompt}
          </h3>
          {showHint && current.hint && (
            <p className={`mt-3 text-sm ${theme.textMuted}`}>Hint: {current.hint}</p>
          )}
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {current.computedOptions.map((option, optIdx) => {
            const isEliminated = eliminated.includes(option);
            const isSelected = selected === option;
            const isCorrect = option === current.answer;

            let stateStyle = `${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary} hover:border-[#2563EB]`;
            if (selected !== null) {
              if (isCorrect) {
                stateStyle = 'bg-emerald-600 border-emerald-600 text-white';
              } else if (isSelected && !isCorrect) {
                stateStyle = 'bg-red-600 border-red-600 text-white';
              } else {
                stateStyle = `${theme.surfaceBg} ${theme.surfaceBorder} opacity-45 ${theme.textMuted}`;
              }
            } else if (isEliminated) {
              stateStyle = `${theme.surfaceBg} ${theme.surfaceBorder} opacity-25 line-through pointer-events-none`;
            }

            const letter = String.fromCharCode(65 + optIdx);

            return (
              <button
                key={option}
                type="button"
                disabled={selected !== null || isEliminated}
                onClick={() => handleSelect(option)}
                className={`flex min-h-[56px] items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm md:text-base font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${stateStyle}`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-mono-nums font-semibold ${
                      selected !== null && (isCorrect || isSelected)
                        ? 'bg-white/20 text-white'
                        : theme.isDark
                        ? 'bg-white/10 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {letter}
                  </span>
                  <span>{option}</span>
                </span>
                {selected !== null && isCorrect && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    Correct
                  </span>
                )}
                {selected !== null && isSelected && !isCorrect && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold">
                    <XCircle className="h-4 w-4" />
                    Incorrect
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center justify-between gap-4 border-t border-slate-200/40 pt-4 text-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={lifelineUsed || selected !== null || current.computedOptions.length < 3}
            onClick={handleLifeline}
            className={`rounded-lg border px-3 py-1.5 font-medium transition-colors whitespace-nowrap disabled:opacity-40 ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
          >
            50/50 Lifeline {lifelineUsed ? '(Used)' : ''}
          </button>
          {current.hint && !showHint && (
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Show Hint
            </button>
          )}
        </div>
        <span className={`hidden sm:inline ${theme.textMuted}`}>Press keys 1–4 to answer</span>
      </div>
    </div>
  );
};
