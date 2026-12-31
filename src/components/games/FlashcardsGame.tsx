import React, { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, RotateCcw, Shuffle } from 'lucide-react';
import type { Activity, ThemeMeta } from '../../types';
import { soundEngine } from '../../utils/sound';

interface FlashcardsGameProps {
  activity: Activity;
  theme: ThemeMeta;
  onComplete: (result: { score: number; maxScore: number; timeMs: number }) => void;
}

export const FlashcardsGame: React.FC<FlashcardsGameProps> = ({ activity, theme, onComplete }) => {
  const [deck, setDeck] = useState(() => [...activity.items]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<Set<string>>(() => new Set());
  const [startTime] = useState(() => Date.now());

  const current = deck[index];

  const handleFlip = () => {
    soundEngine.playFlip();
    setFlipped((f) => !f);
  };

  const goTo = (nextIdx: number) => {
    setFlipped(false);
    setIndex(Math.max(0, Math.min(deck.length - 1, nextIdx)));
  };

  const markStatus = (known: boolean) => {
    const next = new Set(knownIds);
    if (known) {
      next.add(current.id);
      soundEngine.playCorrect();
    } else {
      next.delete(current.id);
      soundEngine.playTick();
    }
    setKnownIds(next);

    if (index + 1 < deck.length) {
      goTo(index + 1);
    } else {
      soundEngine.playVictory();
      onComplete({
        score: next.size,
        maxScore: deck.length,
        timeMs: Date.now() - startTime,
      });
    }
  };

  const handleShuffle = () => {
    soundEngine.playFlip();
    setDeck((prev) => [...prev].sort(() => Math.random() - 0.5));
    setIndex(0);
    setFlipped(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleFlip();
      } else if (e.key === 'ArrowRight' && index + 1 < deck.length) {
        goTo(index + 1);
      } else if (e.key === 'ArrowLeft' && index > 0) {
        goTo(index - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="flex h-full flex-col justify-between gap-6 p-6 md:p-8">
      <div className="flex items-center justify-between text-sm">
        <span className={`font-mono-nums font-medium ${theme.textMuted}`}>
          Card {index + 1} / {deck.length}
        </span>
        <div className="flex items-center gap-4">
          <span className={`font-mono-nums font-semibold ${theme.textPrimary}`}>
            Mastered: {knownIds.size}/{deck.length}
          </span>
          <button
            type="button"
            onClick={handleShuffle}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
          >
            <Shuffle className="h-3.5 w-3.5" />
            Shuffle
          </button>
        </div>
      </div>

      {/* 3D Perspective Card */}
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center">
        <button
          type="button"
          onClick={handleFlip}
          className="perspective-1000 w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
          aria-label="Flip flashcard"
        >
          <div
            className={`transform-style-3d relative min-h-[260px] w-full transition-transform duration-300 ${
              flipped ? 'rotate-y-180' : ''
            }`}
          >
            {/* Front */}
            <div
              className={`backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-2xl border p-8 text-center shadow-xs ${theme.surfaceBg} ${theme.surfaceBorder}`}
            >
              <span className={`text-xs font-medium ${theme.textMuted}`}>Front · Click or press Space to flip</span>
              <h3 className={`mt-4 text-xl md:text-2xl font-semibold leading-snug ${theme.textPrimary}`}>
                {current.prompt}
              </h3>
              {current.hint && (
                <p className={`mt-4 text-xs ${theme.textMuted}`}>Hint: {current.hint}</p>
              )}
            </div>

            {/* Back */}
            <div
              className={`backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-2xl border-2 border-[#2563EB] p-8 text-center shadow-xs ${theme.surfaceBg}`}
            >
              <span className="text-xs font-semibold text-[#2563EB]">Answer</span>
              <h3 className={`mt-4 text-xl md:text-2xl font-semibold leading-snug ${theme.textPrimary}`}>
                {current.answer}
              </h3>
              <span className={`mt-4 text-xs ${theme.textMuted}`}>Click to flip back</span>
            </div>
          </div>
        </button>

        {/* Mastery Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => markStatus(false)}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary} hover:border-amber-500`}
          >
            <RotateCcw className="h-4 w-4 text-amber-600" />
            Still Learning
          </button>
          <button
            type="button"
            onClick={() => markStatus(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <Check className="h-4 w-4" />
            Got It
          </button>
        </div>
      </div>

      {/* Prev / Next Navigation */}
      <div className="flex items-center justify-between border-t border-slate-200/40 pt-4 text-sm">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => goTo(index - 1)}
          className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 font-medium disabled:opacity-40 ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>
        <span className={`hidden sm:inline text-xs ${theme.textMuted}`}>
          Use Space to flip · Arrow keys to navigate
        </span>
        <button
          type="button"
          disabled={index + 1 >= deck.length}
          onClick={() => goTo(index + 1)}
          className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 font-medium disabled:opacity-40 ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
