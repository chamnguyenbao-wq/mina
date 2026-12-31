import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { Activity, ThemeMeta } from '../../types';
import { soundEngine } from '../../utils/sound';

interface GroupSortGameProps {
  activity: Activity;
  theme: ThemeMeta;
  onComplete: (result: { score: number; maxScore: number; timeMs: number }) => void;
}

export const GroupSortGame: React.FC<GroupSortGameProps> = ({ activity, theme, onComplete }) => {
  const groups = useMemo(() => {
    if (activity.groups && activity.groups.length >= 2) {
      return activity.groups;
    }
    const derived = Array.from(
      new Set(activity.items.map((i) => i.group || i.answer).filter(Boolean))
    );
    return derived.slice(0, 4);
  }, [activity]);

  const shuffledItems = useMemo(
    () => [...activity.items].sort(() => Math.random() - 0.5),
    [activity]
  );

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [placements, setPlacements] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [startTime] = useState(() => Date.now());

  const unsortedItems = shuffledItems.filter((item) => !placements[item.id]);

  const handleAssignToGroup = (groupName: string) => {
    if (submitted || !selectedItemId) return;
    soundEngine.playFlip();
    setPlacements((prev) => ({ ...prev, [selectedItemId]: groupName }));
    setSelectedItemId(null);
  };

  const handleRemoveFromGroup = (itemId: string) => {
    if (submitted) return;
    soundEngine.playTick();
    setPlacements((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  const handleSubmit = () => {
    setSubmitted(true);
    let correct = 0;
    for (const item of shuffledItems) {
      const expected = item.group || item.answer;
      if (placements[item.id] === expected) {
        correct += 1;
      }
    }
    if (correct === shuffledItems.length) {
      soundEngine.playVictory();
    } else if (correct > 0) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playIncorrect();
    }
    window.setTimeout(() => {
      onComplete({
        score: correct,
        maxScore: shuffledItems.length,
        timeMs: Date.now() - startTime,
      });
    }, 1500);
  };

  const handleReset = () => {
    setPlacements({});
    setSelectedItemId(null);
    setSubmitted(false);
  };

  return (
    <div className="flex h-full flex-col justify-between gap-5 p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className={`text-sm font-medium ${theme.textPrimary}`}>
            Select an item below, then click the category column where it belongs.
          </p>
          <p className={`text-xs ${theme.textMuted}`}>
            Click a sorted item to move it back to the unsorted tray.
          </p>
        </div>
        <span className={`font-mono-nums text-sm font-semibold ${theme.textPrimary}`}>
          Sorted: {Object.keys(placements).length}/{shuffledItems.length}
        </span>
      </div>

      {/* Unsorted Tray */}
      <div className={`rounded-xl border p-4 ${theme.surfaceBg} ${theme.surfaceBorder}`}>
        <div className={`mb-2 text-xs font-medium ${theme.textMuted}`}>
          {unsortedItems.length > 0 ? 'Items to Sort' : 'All items placed — ready to submit'}
        </div>
        <div className="flex flex-wrap gap-2">
          {unsortedItems.map((item) => {
            const isSelected = selectedItemId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={submitted}
                onClick={() => {
                  soundEngine.playTick();
                  setSelectedItemId((prev) => (prev === item.id ? null : item.id));
                }}
                className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-all duration-150 ${
                  isSelected
                    ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm'
                    : `${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary} hover:border-[#2563EB]`
                }`}
              >
                {item.prompt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Columns */}
      <div
        className={`grid flex-1 gap-3 ${
          groups.length === 2
            ? 'grid-cols-1 sm:grid-cols-2'
            : groups.length === 3
            ? 'grid-cols-1 md:grid-cols-3'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        }`}
      >
        {groups.map((groupName) => {
          const itemsInGroup = shuffledItems.filter((item) => placements[item.id] === groupName);
          return (
            <div
              key={groupName}
              onClick={() => handleAssignToGroup(groupName)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleAssignToGroup(groupName);
                }
              }}
              className={`flex min-h-[170px] flex-col rounded-xl border p-4 transition-colors ${
                selectedItemId && !submitted
                  ? 'cursor-pointer border-[#2563EB] bg-[#2563EB]/5'
                  : `${theme.surfaceBg} ${theme.surfaceBorder}`
              }`}
            >
              <div className="mb-3 flex items-center justify-between border-b border-slate-200/50 pb-2">
                <h4 className={`text-sm font-semibold ${theme.textPrimary}`}>{groupName}</h4>
                <span className={`font-mono-nums text-xs ${theme.textMuted}`}>
                  {itemsInGroup.length}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2">
                {itemsInGroup.map((item) => {
                  const expected = item.group || item.answer;
                  const isCorrect = submitted && expected === groupName;
                  const isWrong = submitted && expected !== groupName;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={submitted}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFromGroup(item.id);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium ${
                        isCorrect
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                          : isWrong
                          ? 'border-red-500 bg-red-50 text-red-900'
                          : `${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary} hover:border-red-300`
                      }`}
                    >
                      <span>{item.prompt}</span>
                      {isCorrect && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />}
                      {isWrong && <XCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />}
                    </button>
                  );
                })}
                {itemsInGroup.length === 0 && (
                  <div className={`my-auto py-4 text-center text-xs ${theme.textMuted}`}>
                    {selectedItemId ? 'Click here to place item' : 'Drop items here'}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-200/40 pt-4">
        <button
          type="button"
          onClick={handleReset}
          disabled={submitted}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium disabled:opacity-40 ${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary}`}
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
        <button
          type="button"
          disabled={unsortedItems.length > 0 || submitted}
          onClick={handleSubmit}
          className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-40"
        >
          Submit Answers
        </button>
      </div>
    </div>
  );
};
