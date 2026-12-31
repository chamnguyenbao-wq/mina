import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  RotateCcw,
  Shuffle,
  Upload,
  Volume2,
} from 'lucide-react';
import type { Activity, ActivityItem, ThemeMeta } from '../../types';
import { compressImageFile } from '../../utils/imageUpload';
import { soundEngine } from '../../utils/sound';

interface PictureFlashcardsGameProps {
  activity: Activity;
  theme: ThemeMeta;
  onComplete: (result: { score: number; maxScore: number; timeMs: number }) => void;
}

export const PictureFlashcardsGame: React.FC<PictureFlashcardsGameProps> = ({
  activity,
  theme,
  onComplete,
}) => {
  const [deck, setDeck] = useState<ActivityItem[]>(() => [...activity.items]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [startSide, setStartSide] = useState<'image' | 'vocab'>('image');
  const [knownIds, setKnownIds] = useState<Set<string>>(() => new Set());
  const [imgErrors, setImgErrors] = useState<Set<string>>(() => new Set());
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [startTime] = useState(() => Date.now());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const handlePronounce = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(current.answer);
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  };

  const handleQuickUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setDeck((prev) =>
        prev.map((item, i) => (i === index ? { ...item, imageUrl: dataUrl } : item))
      );
      setImgErrors((prev) => {
        const next = new Set(prev);
        next.delete(current.id);
        return next;
      });
      setUploadNotice('Photo updated for this practice session.');
      window.setTimeout(() => setUploadNotice(null), 2600);
    } catch (err) {
      setUploadNotice(err instanceof Error ? err.message : 'Unable to load image.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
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

  const renderImageFace = (isFront: boolean) => {
    const hasImage = Boolean(current.imageUrl) && !imgErrors.has(current.id);
    return (
      <div
        className={`backface-hidden absolute inset-0 flex flex-col overflow-hidden rounded-2xl border shadow-xs ${
          isFront ? '' : 'rotate-y-180 border-2 border-[#0D9488]'
        } ${theme.surfaceBg} ${isFront ? theme.surfaceBorder : ''}`}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2 text-xs">
          <span className={`font-medium ${theme.textMuted}`}>
            Image Side · Click or press Space to flip
          </span>
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                fileInputRef.current?.click();
              }
            }}
            className="inline-flex items-center gap-1 font-semibold text-[#0D9488] hover:underline"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Photo
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-5 pt-1">
          {hasImage ? (
            <div className="relative h-full max-h-[250px] w-full overflow-hidden rounded-xl border border-slate-200/70 bg-slate-100">
              <img
                src={current.imageUrl}
                alt={`Flashcard visual ${index + 1}`}
                referrerPolicy="no-referrer"
                onError={() =>
                  setImgErrors((prev) => new Set(prev).add(current.id))
                }
                className="h-full w-full object-contain bg-slate-900/5"
              />
            </div>
          ) : (
            <div className="flex h-full min-h-[200px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 text-center">
              <ImageIcon className="h-9 w-9 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-700">No image uploaded for this card</p>
              <p className="mt-1 text-xs text-slate-500">
                Click &ldquo;Upload Photo&rdquo; above to pick a picture from your computer.
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderVocabFace = (isFront: boolean) => {
    const showSupportingText =
      current.hint ||
      (current.prompt &&
        current.prompt.trim().toLowerCase() !== current.answer.trim().toLowerCase());

    return (
      <div
        className={`backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-2xl border p-8 text-center shadow-xs ${
          isFront ? '' : 'rotate-y-180 border-2 border-[#0D9488]'
        } ${theme.surfaceBg} ${isFront ? theme.surfaceBorder : ''}`}
      >
        <span className="text-xs font-semibold text-[#0D9488]">Vocabulary Side</span>
        <h3 className={`mt-4 font-display text-3xl sm:text-4xl font-bold tracking-tight ${theme.textPrimary}`}>
          {current.answer}
        </h3>
        {showSupportingText && (
          <p className={`mt-3 max-w-md text-sm leading-relaxed ${theme.textMuted}`}>
            {current.hint || current.prompt}
          </p>
        )}
        <div className="mt-6 flex items-center gap-3">
          <span
            role="button"
            tabIndex={0}
            onClick={handlePronounce}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handlePronounce(e as unknown as React.MouseEvent);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100"
          >
            <Volume2 className="h-3.5 w-3.5" />
            Pronounce
          </span>
          <span className={`text-xs ${theme.textMuted}`}>Click card to flip back</span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col justify-between gap-5 p-6 md:p-8">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleQuickUpload}
        className="hidden"
      />

      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3">
          <span className={`font-mono-nums font-medium ${theme.textMuted}`}>
            Card {index + 1} / {deck.length}
          </span>
          <span className={`font-mono-nums font-semibold ${theme.textPrimary}`}>
            Mastered: {knownIds.size}/{deck.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Start Side Switcher */}
          <div className="flex items-center rounded-lg border border-slate-200/80 bg-slate-100/80 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setStartSide('image');
                setFlipped(false);
              }}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                startSide === 'image'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Image First
            </button>
            <button
              type="button"
              onClick={() => {
                setStartSide('vocab');
                setFlipped(false);
              }}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                startSide === 'vocab'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Word First
            </button>
          </div>

          <button
            type="button"
            onClick={handleShuffle}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
          >
            <Shuffle className="h-3.5 w-3.5" />
            Shuffle
          </button>
        </div>
      </div>

      {/* 3D Flippable 2-Sided Card */}
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center">
        <button
          type="button"
          onClick={handleFlip}
          className="perspective-1000 w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D9488]"
          aria-label="Flip picture flashcard"
        >
          <div
            className={`transform-style-3d relative min-h-[320px] w-full transition-transform duration-300 ${
              flipped ? 'rotate-y-180' : ''
            }`}
          >
            {startSide === 'image' ? (
              <>
                {renderImageFace(true)}
                {renderVocabFace(false)}
              </>
            ) : (
              <>
                {renderVocabFace(true)}
                {renderImageFace(false)}
              </>
            )}
          </div>
        </button>

        {uploadNotice && (
          <p className="mt-2.5 text-xs font-medium text-[#0D9488]">{uploadNotice}</p>
        )}

        {/* Mastery Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => markStatus(false)}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary} hover:border-amber-500`}
          >
            <RotateCcw className="h-4 w-4 text-amber-600" />
            Still Learning
          </button>
          <button
            type="button"
            onClick={() => markStatus(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0D9488] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F766E] whitespace-nowrap"
          >
            <Check className="h-4 w-4" />
            Got It
          </button>
        </div>
      </div>

      {/* Bottom Prev / Next */}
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
          Space to flip · Arrow keys to switch cards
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
