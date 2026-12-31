import React, { useMemo, useState } from 'react';
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import type { Activity, ThemeMeta } from '../../types';
import { soundEngine } from '../../utils/sound';

interface TrueFalseGameProps {
  activity: Activity;
  theme: ThemeMeta;
  onComplete: (result: { score: number; maxScore: number; timeMs: number }) => void;
}

interface Statement {
  id: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
}

function buildStatements(activity: Activity): Statement[] {
  const hasExplicitBooleans = activity.items.some((i) => typeof i.isTrue === 'boolean');
  if (hasExplicitBooleans) {
    return activity.items.map((item) => ({
      id: item.id,
      statement: item.prompt,
      isTrue: item.isTrue === true || item.answer.toLowerCase() === 'true',
      explanation: item.hint || `Correct answer: ${item.answer}`,
    }));
  }

  // Synthesize crisp True/False statements from any prompt/answer pair activity!
  const answers = activity.items.map((i) => i.answer);
  return activity.items.map((item, idx) => {
    const makeTrue = idx % 2 === 0 || answers.length < 2;
    if (makeTrue) {
      return {
        id: item.id,
        statement: `${item.prompt} → ${item.answer}`,
        isTrue: true,
        explanation: `True: ${item.answer}`,
      };
    }
    const wrongAnswer = answers[(idx + 1) % answers.length];
    const isActuallySame = wrongAnswer === item.answer;
    return {
      id: item.id,
      statement: `${item.prompt} → ${wrongAnswer}`,
      isTrue: isActuallySame,
      explanation: isActuallySame
        ? `True: ${item.answer}`
        : `False: The correct match is "${item.answer}".`,
    };
  });
}

export const TrueFalseGame: React.FC<TrueFalseGameProps> = ({ activity, theme, onComplete }) => {
  const statements = useMemo(() => buildStatements(activity), [activity]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [choice, setChoice] = useState<boolean | null>(null);
  const [startTime] = useState(() => Date.now());

  const current = statements[index];

  const handleAnswer = (userSaidTrue: boolean) => {
    if (choice !== null) return;
    setChoice(userSaidTrue);
    const isCorrect = userSaidTrue === current.isTrue;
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
      if (index + 1 < statements.length) {
        setIndex((i) => i + 1);
        setChoice(null);
      } else {
        soundEngine.playVictory();
        onComplete({
          score: nextScore,
          maxScore: statements.length,
          timeMs: Date.now() - startTime,
        });
      }
    }, 1050);
  };

  const progressPct = ((index + (choice !== null ? 1 : 0)) / statements.length) * 100;

  return (
    <div className="flex h-full flex-col justify-between gap-6 p-6 md:p-8">
      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className={`font-mono-nums font-medium ${theme.textMuted}`}>
            Statement {index + 1} / {statements.length}
          </span>
          <div className="flex items-center gap-4">
            {streak >= 2 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                <Sparkles className="h-3.5 w-3.5" />
                {streak} Streak
              </span>
            )}
            <span className={`font-mono-nums font-semibold ${theme.textPrimary}`}>
              Score: {score}/{statements.length}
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

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6">
        <div className={`rounded-2xl border p-8 text-center ${theme.surfaceBg} ${theme.surfaceBorder}`}>
          <p className={`text-xs font-medium ${theme.textMuted}`}>Is this statement true or false?</p>
          <h3 className={`mt-3 text-xl md:text-2xl font-semibold leading-snug ${theme.textPrimary}`}>
            {current.statement}
          </h3>
          {choice !== null && (
            <p
              className={`mt-4 text-sm font-medium ${
                choice === current.isTrue ? 'text-emerald-600' : 'text-red-600'
              }`}
            >
              {current.explanation}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            disabled={choice !== null}
            onClick={() => handleAnswer(true)}
            className={`flex min-h-[72px] items-center justify-center gap-2.5 rounded-xl border-2 text-lg font-semibold transition-all duration-150 ${
              choice !== null && current.isTrue
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : choice === true && !current.isTrue
                ? 'border-red-600 bg-red-600 text-white'
                : `${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary} hover:border-emerald-600 hover:text-emerald-700`
            }`}
          >
            <CheckCircle2 className="h-5 w-5" />
            True
          </button>

          <button
            type="button"
            disabled={choice !== null}
            onClick={() => handleAnswer(false)}
            className={`flex min-h-[72px] items-center justify-center gap-2.5 rounded-xl border-2 text-lg font-semibold transition-all duration-150 ${
              choice !== null && !current.isTrue
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : choice === false && current.isTrue
                ? 'border-red-600 bg-red-600 text-white'
                : `${theme.surfaceBg} ${theme.surfaceBorder} ${theme.textPrimary} hover:border-red-600 hover:text-red-700`
            }`}
          >
            <XCircle className="h-5 w-5" />
            False
          </button>
        </div>
      </div>

      <div className={`text-center text-xs ${theme.textMuted}`}>
        Judge each statement quickly to build your streak.
      </div>
    </div>
  );
};
