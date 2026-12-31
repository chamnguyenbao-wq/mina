import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Copy,
  Edit3,
  Heart,
  Maximize2,
  Minimize2,
  Play,
  Printer,
  RotateCcw,
  Share2,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Activity, LeaderboardEntry, TemplateId, ThemeId } from '../types';
import {
  getCompatibleTemplates,
  STAGE_THEMES,
  TEMPLATE_MAP,
} from '../types';
import { soundEngine } from '../utils/sound';
import { TemplateDiagramSvg } from './TemplateArtwork';
import { AnagramGame } from './games/AnagramGame';
import { FlashcardsGame } from './games/FlashcardsGame';
import { GroupSortGame } from './games/GroupSortGame';
import { MatchUpGame } from './games/MatchUpGame';
import { PictureFlashcardsGame } from './games/PictureFlashcardsGame';
import { QuizGame } from './games/QuizGame';
import { RandomWheelGame } from './games/RandomWheelGame';
import { TrueFalseGame } from './games/TrueFalseGame';

interface ActivityPlayerProps {
  activity: Activity;
  isSignedIn: boolean;
  currentUserId: string | null;
  currentUserName: string;
  isBookmarked: boolean;
  isLiked: boolean;
  leaderboard: LeaderboardEntry[];
  onBack: () => void;
  onToggleBookmark: (activity: Activity) => void;
  onToggleLike: (activity: Activity) => void;
  onRemix: (activity: Activity) => void;
  onEdit: (activity: Activity) => void;
  onRecordPlay: (activity: Activity) => void;
  onSubmitScore: (payload: {
    activityId: string;
    playerName: string;
    score: number;
    maxScore: number;
    timeMs: number;
    template: TemplateId;
  }) => Promise<void>;
  onRequireSignIn: () => void;
}

function formatDuration(ms: number): string {
  const totalSec = ms / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = (totalSec % 60).toFixed(1).padStart(4, '0');
  return `${mins}:${secs}`;
}

export const ActivityPlayer: React.FC<ActivityPlayerProps> = ({
  activity,
  isSignedIn,
  currentUserId,
  currentUserName,
  isBookmarked,
  isLiked,
  leaderboard,
  onBack,
  onToggleBookmark,
  onToggleLike,
  onRemix,
  onEdit,
  onRecordPlay,
  onSubmitScore,
  onRequireSignIn,
}) => {
  const [activeTemplate, setActiveTemplate] = useState<TemplateId>(activity.template);
  const [activeTheme, setActiveTheme] = useState<ThemeId>(activity.theme);
  const [gameState, setGameState] = useState<'TITLE' | 'PLAYING' | 'SUMMARY'>('TITLE');
  const [runKey, setRunKey] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [lastResult, setLastResult] = useState<{
    score: number;
    maxScore: number;
    timeMs: number;
  } | null>(null);
  const [playerName, setPlayerName] = useState(currentUserName || '');
  const [scoreSubmitted, setScoreSubmitted] = useState(false);
  const [submittingScore, setSubmittingScore] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showPrintable, setShowPrintable] = useState(false);

  const compatibleTemplates = useMemo(() => getCompatibleTemplates(activity), [activity]);
  const themeObj = STAGE_THEMES[activeTheme];
  const templateMeta = TEMPLATE_MAP[activeTemplate];
  const isOwner = Boolean(currentUserId && activity.authorId === currentUserId);

  const handleStart = () => {
    soundEngine.playTick();
    setGameState('PLAYING');
    setRunKey((k) => k + 1);
    setScoreSubmitted(false);
    setLastResult(null);
    onRecordPlay(activity);
  };

  const handleSwitchTemplate = (tpl: TemplateId) => {
    soundEngine.playFlip();
    setActiveTemplate(tpl);
    setGameState('PLAYING');
    setRunKey((k) => k + 1);
    setScoreSubmitted(false);
    setLastResult(null);
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.enabled = next;
  };

  const handleShare = () => {
    const url = `${window.location.origin}${window.location.pathname}?activity=${activity.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleGameComplete = (res: { score: number; maxScore: number; timeMs: number }) => {
    setLastResult(res);
    setGameState('SUMMARY');
    if (!playerName && currentUserName) {
      setPlayerName(currentUserName);
    }
  };

  const handleSaveLeaderboardScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lastResult || submittingScore) return;
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    const cleanName = playerName.trim().slice(0, 40) || currentUserName || 'Player';
    setSubmittingScore(true);
    try {
      await onSubmitScore({
        activityId: activity.id,
        playerName: cleanName,
        score: lastResult.score,
        maxScore: lastResult.maxScore,
        timeMs: lastResult.timeMs,
        template: activeTemplate,
      });
      setScoreSubmitted(true);
    } finally {
      setSubmittingScore(false);
    }
  };

  const filteredLeaderboard = useMemo(
    () =>
      [...leaderboard]
        .sort((a, b) => b.score - a.score || a.timeMs - b.timeMs)
        .slice(0, 10),
    [leaderboard]
  );

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumb & Actions Row */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Community
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {!activity.isCurated && (
            <button
              type="button"
              onClick={() => onToggleLike(activity)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                isLiked
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-rose-600 text-rose-600' : ''}`} />
              <span className="font-mono-nums">{activity.likeCount}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleBookmark(activity)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              isBookmarked
                ? 'border-blue-200 bg-blue-50 text-[#2563EB]'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isBookmarked ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
            {isBookmarked ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => onRemix(activity)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Copy className="h-3.5 w-3.5" />
            Edit Copy
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={() => onEdit(activity)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Content
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPrintable(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Printable
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Share2 className="h-3.5 w-3.5" />
            {copiedLink ? 'Link Copied' : 'Share'}
          </button>
        </div>
      </div>

      {/* Activity Title & Quiet Metadata */}
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {activity.title}
        </h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
          <span>{templateMeta.name}</span>
          <span aria-hidden="true">·</span>
          <span>{activity.subject}</span>
          <span aria-hidden="true">·</span>
          <span>{activity.gradeLevel}</span>
          <span aria-hidden="true">·</span>
          <span>by {activity.authorName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-nums">{activity.playCount.toLocaleString()} plays</span>
        </div>
      </div>

      {/* Two-Zone Layout: Interactive Game Stage (Left) + Switch Template & Leaderboard (Right) */}
      <div className={`grid grid-cols-1 gap-6 ${isExpanded ? '' : 'lg:grid-cols-12'}`}>
        {/* Interactive Game Stage */}
        <div className={isExpanded ? 'col-span-1' : 'lg:col-span-8'}>
          <div
            className={`flex min-h-[540px] flex-col overflow-hidden rounded-2xl border shadow-xs transition-colors ${themeObj.stageBg} ${themeObj.surfaceBorder}`}
          >
            {/* Stage Utility Bar */}
            <div
              className={`flex items-center justify-between gap-3 border-b px-5 py-3 text-xs ${themeObj.surfaceBg} ${themeObj.surfaceBorder}`}
            >
              <div className="flex items-center gap-2 font-medium">
                <span className={themeObj.textPrimary}>{templateMeta.name}</span>
                <span className={themeObj.textMuted} aria-hidden="true">·</span>
                <span className={themeObj.textMuted}>{activity.items.length} items</span>
              </div>
              <div className="flex items-center gap-2">
                {gameState !== 'TITLE' && (
                  <button
                    type="button"
                    onClick={handleStart}
                    className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-medium transition-colors ${themeObj.surfaceBorder} ${themeObj.textPrimary} hover:opacity-80`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restart
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleToggleSound}
                  title={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${themeObj.surfaceBorder} ${themeObj.textPrimary}`}
                >
                  {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setIsExpanded((e) => !e)}
                  title={isExpanded ? 'Standard view' : 'Wide theater view'}
                  className={`hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${themeObj.surfaceBorder} ${themeObj.textPrimary}`}
                >
                  {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* Active Stage Body */}
            <div className="flex flex-1 flex-col">
              {gameState === 'TITLE' && (
                <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                  <div className="mb-6 w-48 overflow-hidden rounded-xl border border-slate-200/80 shadow-xs">
                    <TemplateDiagramSvg template={activeTemplate} />
                  </div>
                  <h2 className={`text-2xl font-bold ${themeObj.textPrimary}`}>{activity.title}</h2>
                  <p className={`mt-2 text-sm leading-relaxed ${themeObj.textMuted}`}>
                    {activity.description || templateMeta.howToPlay}
                  </p>
                  <button
                    type="button"
                    onClick={handleStart}
                    className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-7 py-3 text-base font-semibold text-white shadow-xs transition-colors hover:bg-[#1D4ED8]"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    Start Activity
                  </button>
                </div>
              )}

              {gameState === 'PLAYING' && (
                <React.Fragment key={`${activeTemplate}-${runKey}`}>
                  {activeTemplate === 'quiz' && (
                    <QuizGame activity={activity} theme={themeObj} onComplete={handleGameComplete} />
                  )}
                  {activeTemplate === 'match-up' && (
                    <MatchUpGame activity={activity} theme={themeObj} onComplete={handleGameComplete} />
                  )}
                  {activeTemplate === 'random-wheel' && (
                    <RandomWheelGame activity={activity} theme={themeObj} />
                  )}
                  {activeTemplate === 'anagram' && (
                    <AnagramGame activity={activity} theme={themeObj} onComplete={handleGameComplete} />
                  )}
                  {activeTemplate === 'group-sort' && (
                    <GroupSortGame activity={activity} theme={themeObj} onComplete={handleGameComplete} />
                  )}
                  {activeTemplate === 'flashcards' && (
                    <FlashcardsGame activity={activity} theme={themeObj} onComplete={handleGameComplete} />
                  )}
                  {activeTemplate === 'picture-flashcards' && (
                    <PictureFlashcardsGame
                      activity={activity}
                      theme={themeObj}
                      onComplete={handleGameComplete}
                    />
                  )}
                  {activeTemplate === 'true-false' && (
                    <TrueFalseGame activity={activity} theme={themeObj} onComplete={handleGameComplete} />
                  )}
                </React.Fragment>
              )}

              {gameState === 'SUMMARY' && lastResult && (
                <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-10 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                    <Trophy className="h-6 w-6" />
                  </div>
                  <h2 className={`text-2xl font-bold ${themeObj.textPrimary}`}>Activity Complete</h2>
                  <p className={`mt-1 text-sm ${themeObj.textMuted}`}>
                    {templateMeta.name} · {Math.round((lastResult.score / lastResult.maxScore) * 100)}% accuracy
                  </p>

                  <div className={`mt-6 grid w-full grid-cols-2 gap-3 rounded-xl border p-4 ${themeObj.surfaceBg} ${themeObj.surfaceBorder}`}>
                    <div>
                      <div className={`text-xs ${themeObj.textMuted}`}>Score</div>
                      <div className={`mt-1 font-mono-nums text-2xl font-bold ${themeObj.textPrimary}`}>
                        {lastResult.score} / {lastResult.maxScore}
                      </div>
                    </div>
                    <div>
                      <div className={`text-xs ${themeObj.textMuted}`}>Time</div>
                      <div className={`mt-1 font-mono-nums text-2xl font-bold ${themeObj.textPrimary}`}>
                        {formatDuration(lastResult.timeMs)}
                      </div>
                    </div>
                  </div>

                  {/* Leaderboard Submission */}
                  {!scoreSubmitted ? (
                    <form onSubmit={handleSaveLeaderboardScore} className="mt-5 w-full space-y-2.5">
                      <label className={`block text-left text-xs font-medium ${themeObj.textMuted}`}>
                        Post your score to the Leaderboard
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={playerName}
                          onChange={(e) => setPlayerName(e.target.value)}
                          maxLength={40}
                          placeholder="Enter your name"
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={submittingScore}
                          className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50 whitespace-nowrap"
                        >
                          {isSignedIn ? (submittingScore ? 'Saving...' : 'Submit') : 'Sign In & Save'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p className="mt-4 text-sm font-semibold text-emerald-600">
                      Score added to the community leaderboard.
                    </p>
                  )}

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleStart}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Play Again
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx =
                          (compatibleTemplates.indexOf(activeTemplate) + 1) %
                          compatibleTemplates.length;
                        handleSwitchTemplate(compatibleTemplates[nextIdx]);
                      }}
                      className={`rounded-lg border px-4 py-2.5 text-sm font-medium whitespace-nowrap ${themeObj.surfaceBg} ${themeObj.surfaceBorder} ${themeObj.textPrimary}`}
                    >
                      Try Another Template
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Visual Theme Selector Strip below Stage */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
            <span className="text-xs font-semibold text-slate-700">Visual Theme</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(STAGE_THEMES) as ThemeId[]).map((tid) => {
                const t = STAGE_THEMES[tid];
                const isSelected = activeTheme === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setActiveTheme(tid)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Switch Template + Leaderboard */}
        <div className={`space-y-6 ${isExpanded ? 'grid grid-cols-1 gap-6 md:grid-cols-2 space-y-0' : 'lg:col-span-4'}`}>
          {/* Switch Template Panel */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">Switch Template</h2>
            <p className="mt-1 text-xs text-slate-500">
              Play this exact content in any compatible interactive format.
            </p>
            <div className="mt-4 space-y-2">
              {compatibleTemplates.map((tplId) => {
                const meta = TEMPLATE_MAP[tplId];
                const isActive = activeTemplate === tplId;
                return (
                  <button
                    key={tplId}
                    type="button"
                    onClick={() => handleSwitchTemplate(tplId)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                      isActive
                        ? 'border-[#2563EB] bg-[#EFF6FF]'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="h-11 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200/70">
                      <TemplateDiagramSvg template={tplId} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className={`text-sm font-semibold ${isActive ? 'text-[#1D4ED8]' : 'text-slate-900'}`}>
                        {meta.name}
                      </div>
                      <div className="truncate text-xs text-slate-500">{meta.shortDesc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Leaderboard Panel */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Leaderboard</h2>
              <span className="font-mono-nums text-xs text-slate-500">
                Top {filteredLeaderboard.length}
              </span>
            </div>
            {filteredLeaderboard.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No scores recorded yet. Complete the activity to claim the top spot.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {filteredLeaderboard.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-5 font-mono-nums text-xs font-semibold text-slate-400">
                        {idx + 1}.
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-slate-900">{entry.playerName}</div>
                        <div className="text-xs text-slate-500">
                          {TEMPLATE_MAP[entry.template]?.name || entry.template}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right font-mono-nums">
                      <div className="font-semibold text-slate-900">
                        {entry.score}/{entry.maxScore}
                      </div>
                      <div className="text-xs text-slate-500">{formatDuration(entry.timeMs)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Printable Worksheet Modal */}
      {showPrintable && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Printable Worksheet"
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{activity.title}</h3>
                <p className="text-xs text-slate-500">
                  Printable Study Sheet · {activity.subject} · {activity.gradeLevel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintable(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <p className="mb-4 text-sm text-slate-600">{activity.description}</p>
              <ol className="space-y-3">
                {activity.items.map((item, idx) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-3 rounded-lg border border-slate-200 p-3.5 text-sm"
                  >
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.answer}
                        referrerPolicy="no-referrer"
                        className="h-14 w-16 shrink-0 rounded-md border border-slate-200 object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-slate-900">
                        <span className="mr-2 font-mono-nums text-slate-400">{idx + 1}.</span>
                        {item.prompt || item.answer}
                      </div>
                      <div className="mt-1.5 text-xs text-slate-600">
                        {activity.template === 'picture-flashcards' ? 'Vocabulary: ' : 'Answer: '}
                        <span className="font-semibold text-slate-900">{item.answer}</span>
                        {item.hint && ` · ${item.hint}`}
                        {item.group && ` · Category: ${item.group}`}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowPrintable(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Printer className="h-4 w-4" />
                Print Sheet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
