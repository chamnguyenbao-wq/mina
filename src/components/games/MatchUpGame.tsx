import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { Activity, ThemeMeta } from '../../types';
import { soundEngine } from '../../utils/sound';

interface MatchUpGameProps {
  activity: Activity;
  theme: ThemeMeta;
  onComplete: (result: { score: number; maxScore: number; timeMs: number }) => void;
}

export const MatchUpGame: React.FC<MatchUpGameProps> = ({ activity, theme, onComplete }) => {
  const activeItems = useMemo(() => activity.items.slice(0, 8), [activity]);
  const shuffledAnswers = useMemo(
    () =>
      activeItems
        .map((it) => ({ id: it.id, answer: it.answer }))
        .sort(() => Math.random() - 0.5),
    [activeItems]
  );

  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);
  // Maps prompt itemId -> assigned answer itemId
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [startTime] = useState(() => Date.now());

  const assignedAnswerIds = new Set(Object.values(assignments));

  const handleSelectAnswerBank = (ansId: string) => {
    if (submitted) return;
    soundEngine.playTick();
    setSelectedAnswerId((prev) => (prev === ansId ? null : ansId));
  };

  const handleSlotClick = (promptId: string) => {
    if (submitted) return;
    if (selectedAnswerId) {
      soundEngine.playFlip();
      setAssignments((prev) => {
        const next = { ...prev };
        // Remove previous placement of selectedAnswerId if any
        for (const key of Object.keys(next)) {
          if (next[key] === selectedAnswerId) {
            delete next[key];
          }
        }
        next[promptId] = selectedAnswerId;
        return next;
      });
      setSelectedAnswerId(null);
    } else if (assignments[promptId]) {
      // Unassign on click
      soundEngine.playTick();
      setAssignments((prev) => {
        const next = { ...prev };
        delete next[promptId];
        return next;
      });
    }
  };

  const handleSubmit = () => {
    setSubmitted(true);
    let correct = 0;
    for (const item of activeItems) {
      if (assignments[item.id] === item.id) {
        correct += 1;
      }
    }
    if (correct === activeItems.length) {
      soundEngine.playVictory();
    } else if (correct > 0) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playIncorrect();
    }
    window.setTimeout(() => {
      onComplete({
        score: correct,
        maxScore: activeItems.length,
        timeMs: Date.now() - startTime,
      });
    }, 1500);
  };

  const handleReset = () => {
    setAssignments({});
    setSelectedAnswerId(null);
    setSubmitted(false);
  };

  const matchedCount = Object.keys(assignments).length;

  return (
    <div className="flex h-full flex-col justify-between gap-5 p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={`text-sm font-medium ${theme.textPrimary}`}>
            Select an answer from the bank below, then click its matching prompt.
          </p>
          <p className={`text-xs ${theme.textMuted}`}>
            Click a filled match slot to return it to the bank.
          </p>
        </div>
        <span className={`font-mono-nums text-sm font-semibold ${theme.textPrimary}`}>
          Matched: {matchedCount}/{activeItems.length}
        </span>
      </div>

      {/* Answer Bank */}
      <div className={`rounded-xl border p-4 ${theme.surfaceBg} ${theme.surfaceBorder}`}>
        <div className={`mb-2.5 text-xs font-medium ${theme.textMuted}`}>Answer Bank</div>
        <div className="flex flex-wrap gap-2">
          {shuffledAnswers.map((ans) => {
            const isPlaced = assignedAnswerIds.has(ans.id);
            const isPicked = selectedAnswerId === ans.id;
            return (
              <button
                key={ans.id}
                type="button"
                disabled={isPlaced || submitted}
                onClick={() => handleSelectAnswerBank(ans.id)}
                className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-all duration-150 ${
                  isPlaced
                    ? 'border-dashed opacity-30 pointer-events-none'
                    : isPicked
                    ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm'
                    : `${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary} hover:border-[#2563EB]`
                }`}
              >
                {ans.answer}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prompt Matching Grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {activeItems.map((item) => {
          const assignedId = assignments[item.id];
          const assignedObj = shuffledAnswers.find((a) => a.id === assignedId);
          const isCorrect = submitted && assignedId === item.id;
          const isWrong = submitted && assignedId !== item.id;

          return (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-2.5 rounded-xl border p-4 ${theme.surfaceBg} ${theme.surfaceBorder}`}
            >
              <div className={`text-sm font-semibold ${theme.textPrimary}`}>{item.prompt}</div>
              <button
                type="button"
                onClick={() => handleSlotClick(item.id)}
                disabled={submitted}
                className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  isCorrect
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-medium'
                    : isWrong
                    ? 'border-red-500 bg-red-50 text-red-900 font-medium'
                    : assignedObj
                    ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1E3A8A] font-medium'
                    : selectedAnswerId
                    ? 'border-dashed border-[#2563EB] bg-[#2563EB]/5 text-[#2563EB]'
                    : `border-dashed ${theme.surfaceBorder} ${theme.textMuted}`
                }`}
              >
                <span className="truncate">
                  {assignedObj ? assignedObj.answer : selectedAnswerId ? 'Click to place here' : 'Drop answer here'}
                </span>
                {isCorrect && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Correct
                  </span>
                )}
                {isWrong && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-red-700">
                    <XCircle className="h-4 w-4" />
                    {item.answer}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Action Bar */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-200/40 pt-4">
        <button
          type="button"
          onClick={handleReset}
          disabled={submitted}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-40 ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
        >
          <RotateCcw className="h-4 w-4" />
          Clear All
        </button>
        <button
          type="button"
          disabled={matchedCount < activeItems.length || submitted}
          onClick={handleSubmit}
          className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-40 whitespace-nowrap"
        >
          Submit Answers
        </button>
      </div>
    </div>
  );
};
