import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Delete, Lightbulb, RotateCcw } from 'lucide-react';
import type { Activity, ThemeMeta } from '../../types';
import { soundEngine } from '../../utils/sound';

interface AnagramGameProps {
  activity: Activity;
  theme: ThemeMeta;
  onComplete: (result: { score: number; maxScore: number; timeMs: number }) => void;
}

interface Tile {
  id: string;
  char: string;
}

function scrambleWord(word: string): Tile[] {
  const letters = word.toUpperCase().replace(/[^A-Z]/g, '').split('');
  const tiles = letters.map((char, idx) => ({ id: `${idx}-${char}`, char }));
  const shuffled = [...tiles].sort(() => Math.random() - 0.5);
  // Avoid exact match when possible
  if (shuffled.map((t) => t.char).join('') === letters.join('') && shuffled.length > 1) {
    [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
  }
  return shuffled;
}

export const AnagramGame: React.FC<AnagramGameProps> = ({ activity, theme, onComplete }) => {
  const playableItems = useMemo(() => {
    const valid = activity.items.filter((i) => /^[a-zA-Z]{2,15}$/.test(i.answer.trim()));
    return valid.length > 0 ? valid : activity.items;
  }, [activity]);

  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [pool, setPool] = useState<Tile[]>(() => scrambleWord(playableItems[0].answer));
  const [placed, setPlaced] = useState<Tile[]>([]);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [startTime] = useState(() => Date.now());

  const current = playableItems[index];
  const targetWord = current.answer.toUpperCase().replace(/[^A-Z]/g, '');

  const loadItem = (nextIdx: number) => {
    setIndex(nextIdx);
    setPool(scrambleWord(playableItems[nextIdx].answer));
    setPlaced([]);
    setStatus('playing');
  };

  const evaluateWord = (nextPlaced: Tile[]) => {
    if (nextPlaced.length !== targetWord.length) return;
    const guess = nextPlaced.map((t) => t.char).join('');
    if (guess === targetWord) {
      setStatus('correct');
      const nextScore = score + 1;
      setScore(nextScore);
      soundEngine.playCorrect();
      window.setTimeout(() => {
        if (index + 1 < playableItems.length) {
          loadItem(index + 1);
        } else {
          soundEngine.playVictory();
          onComplete({
            score: nextScore,
            maxScore: playableItems.length,
            timeMs: Date.now() - startTime,
          });
        }
      }, 850);
    } else {
      setStatus('wrong');
      soundEngine.playIncorrect();
      window.setTimeout(() => {
        setStatus('playing');
      }, 650);
    }
  };

  const pickTile = (tile: Tile) => {
    if (status === 'correct') return;
    soundEngine.playTick();
    const nextPool = pool.filter((t) => t.id !== tile.id);
    const nextPlaced = [...placed, tile];
    setPool(nextPool);
    setPlaced(nextPlaced);
    evaluateWord(nextPlaced);
  };

  const removeTile = (tile: Tile) => {
    if (status === 'correct') return;
    soundEngine.playTick();
    setPlaced((prev) => prev.filter((t) => t.id !== tile.id));
    setPool((prev) => [...prev, tile]);
    setStatus('playing');
  };

  const handleClear = () => {
    if (status === 'correct') return;
    setPool((prev) => [...prev, ...placed]);
    setPlaced([]);
    setStatus('playing');
  };

  const handleHint = () => {
    if (status === 'correct') return;
    const nextChar = targetWord[placed.length];
    const matchInPool = pool.find((t) => t.char === nextChar);
    if (matchInPool) {
      pickTile(matchInPool);
    }
  };

  const handleSkip = () => {
    if (index + 1 < playableItems.length) {
      loadItem(index + 1);
    } else {
      onComplete({
        score,
        maxScore: playableItems.length,
        timeMs: Date.now() - startTime,
      });
    }
  };

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (status === 'correct') return;
      if (e.key === 'Backspace' && placed.length > 0) {
        removeTile(placed[placed.length - 1]);
        return;
      }
      if (/^[a-zA-Z]$/.test(e.key)) {
        const upper = e.key.toUpperCase();
        const found = pool.find((t) => t.char === upper);
        if (found) pickTile(found);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="flex h-full flex-col justify-between gap-6 p-6 md:p-8">
      <div className="flex items-center justify-between text-sm">
        <span className={`font-mono-nums font-medium ${theme.textMuted}`}>
          Word {index + 1} / {playableItems.length}
        </span>
        <span className={`font-mono-nums font-semibold ${theme.textPrimary}`}>
          Solved: {score}/{playableItems.length}
        </span>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-7">
        {/* Clue */}
        <div className={`w-full rounded-xl border p-6 text-center ${theme.surfaceBg} ${theme.surfaceBorder}`}>
          <p className={`text-xs font-medium ${theme.textMuted}`}>Clue</p>
          <h3 className={`mt-1.5 text-lg md:text-xl font-semibold ${theme.textPrimary}`}>
            {current.prompt}
          </h3>
        </div>

        {/* Answer Slots */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: targetWord.length }).map((_, slotIdx) => {
            const tile = placed[slotIdx];
            return (
              <button
                key={slotIdx}
                type="button"
                disabled={!tile || status === 'correct'}
                onClick={() => tile && removeTile(tile)}
                className={`flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl border-2 font-mono-nums text-xl font-bold transition-all duration-150 ${
                  status === 'correct'
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : status === 'wrong'
                    ? 'border-red-500 bg-red-50 text-red-700'
                    : tile
                    ? 'border-[#2563EB] bg-[#2563EB] text-white'
                    : `border-dashed ${theme.surfaceBorder} ${theme.surfaceBg} ${theme.textMuted}`
                }`}
              >
                {tile ? tile.char : ''}
              </button>
            );
          })}
        </div>

        {status === 'correct' && (
          <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
            Correct! {targetWord}
          </div>
        )}
        {status === 'wrong' && (
          <div className="text-sm font-semibold text-red-600">
            Not quite — click letters to rearrange or press Backspace.
          </div>
        )}

        {/* Scrambled Letter Pool */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {pool.map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={() => pickTile(tile)}
              className={`flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl border font-mono-nums text-xl font-bold shadow-xs transition-transform hover:-translate-y-0.5 hover:border-[#2563EB] ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
            >
              {tile.char}
            </button>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/40 pt-4 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClear}
            disabled={placed.length === 0 || status === 'correct'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium disabled:opacity-40 ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear
          </button>
          <button
            type="button"
            onClick={() => placed.length > 0 && removeTile(placed[placed.length - 1])}
            disabled={placed.length === 0 || status === 'correct'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium disabled:opacity-40 ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
          >
            <Delete className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={handleHint}
            disabled={pool.length === 0 || status === 'correct'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium disabled:opacity-40 ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
          >
            <Lightbulb className="h-3.5 w-3.5" />
            Next Letter
          </button>
        </div>
        <button
          type="button"
          onClick={handleSkip}
          className={`font-medium underline ${theme.textMuted} hover:opacity-80`}
        >
          Skip word
        </button>
      </div>
    </div>
  );
};
