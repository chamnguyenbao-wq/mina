import React, { useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, Search, SlidersHorizontal, X } from 'lucide-react';
import type { Activity, SubjectName, TemplateId } from '../types';
import { SUBJECTS, TEMPLATE_MAP, TEMPLATES } from '../types';
import { ActivityThumbnail } from './TemplateArtwork';

interface CommunityExplorerProps {
  activities: Activity[];
  bookmarkedIds: Set<string>;
  loadingCloud: boolean;
  onSelectActivity: (activity: Activity) => void;
  onToggleBookmark: (activity: Activity) => void;
  onOpenCreator: () => void;
}

const POPULAR_SEARCHES = ['Solar System', 'Idioms', 'Geometry', 'Capitals', 'Spanish', 'Grammar'];

export const CommunityExplorer: React.FC<CommunityExplorerProps> = ({
  activities,
  bookmarkedIds,
  loadingCloud,
  onSelectActivity,
  onToggleBookmark,
  onOpenCreator,
}) => {
  const [query, setQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<SubjectName | 'All'>('All');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId | 'all'>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'liked'>('popular');

  const filteredActivities = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = activities.filter((act) => {
      if (selectedSubject !== 'All' && act.subject !== selectedSubject) return false;
      if (selectedTemplate !== 'all' && act.template !== selectedTemplate) return false;
      if (!q) return true;
      const hay = [
        act.title,
        act.description,
        act.subject,
        act.authorName,
        TEMPLATE_MAP[act.template].name,
        ...act.tags,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'newest') return b.createdAtMs - a.createdAtMs;
      if (sortBy === 'liked') return b.likeCount - a.likeCount;
      return b.playCount - a.playCount;
    });
  }, [activities, query, selectedSubject, selectedTemplate, sortBy]);

  const hasActiveFilters =
    query.trim().length > 0 || selectedSubject !== 'All' || selectedTemplate !== 'all';

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Community Search Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white px-6 py-9 sm:px-10 sm:py-11">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h1 className="max-w-2xl text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Explore interactive teaching resources from the community
            </h1>
            <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-slate-600">
              Play quizzes, match-ups, random wheels, anagrams, and sorting games built by educators — or switch any activity into a new template with one click.
            </p>

            {/* Search Input */}
            <div className="mt-6 max-w-2xl">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-4 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search public activities by topic, subject, or template..."
                  aria-label="Search community activities"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-3.5 pl-12 pr-11 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Quick Topic Suggestions */}
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
                <span>Popular:</span>
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-[#2563EB] hover:decoration-[#2563EB] whitespace-nowrap"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Editorial Spotlight Photo */}
          <div className="hidden lg:block lg:col-span-4">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img
                src="/src/assets/images/hero_classroom_desk_1798687681122.jpg"
                alt="Classroom study materials, flashcards, and wooden geometric shapes"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Sort Controls */}
      <section className="mt-7 space-y-4">
        {/* Subject Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedSubject('All')}
              className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                selectedSubject === 'All'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
              }`}
            >
              All Subjects
            </button>
            {SUBJECTS.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  selectedSubject === subj
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>

          {/* Sort Select */}
          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" />
            <select
              aria-label="Sort activities"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'popular' | 'newest' | 'liked')}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none"
            >
              <option value="popular">Most Popular</option>
              <option value="newest">Newest First</option>
              <option value="liked">Most Liked</option>
            </select>
          </div>
        </div>

        {/* Template Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedTemplate('all')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                selectedTemplate === 'all'
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              All Templates
            </button>
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setSelectedTemplate(tpl.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedTemplate === tpl.id
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {tpl.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="font-mono-nums">
              {filteredActivities.length} {filteredActivities.length === 1 ? 'activity' : 'activities'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedSubject('All');
                  setSelectedTemplate('all');
                }}
                className="font-medium text-[#2563EB] hover:underline whitespace-nowrap"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Activity Cards Grid */}
      <section className="mt-6">
        {loadingCloud && activities.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="aspect-[4/3] animate-pulse bg-slate-100" />
                <div className="space-y-2 p-4">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredActivities.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-slate-900">No matching activities found</h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
              Try a broader search term, clear your filters, or create your own custom activity in under a minute.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedSubject('All');
                  setSelectedTemplate('all');
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset Search
              </button>
              <button
                type="button"
                onClick={onOpenCreator}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Create Activity
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredActivities.map((activity) => {
              const isSaved = bookmarkedIds.has(activity.id);
              return (
                <article
                  key={activity.id}
                  className="group relative flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-150 hover:border-slate-300 hover:shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => onSelectActivity(activity)}
                    className="flex flex-1 flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                  >
                    <ActivityThumbnail
                      template={activity.template}
                      thumbnailUrl={activity.thumbnailUrl}
                      title={activity.title}
                    />
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-slate-900 group-hover:text-[#2563EB] transition-colors">
                          {activity.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                          {activity.description}
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                        <span>{activity.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[120px]">{activity.authorName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-nums">{activity.playCount.toLocaleString()} plays</span>
                      </div>
                    </div>
                  </button>

                  {/* Bookmark Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBookmark(activity);
                    }}
                    title={isSaved ? 'Remove from saved' : 'Save activity'}
                    aria-label={isSaved ? `Remove ${activity.title} from saved` : `Save ${activity.title}`}
                    className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                      isSaved
                        ? 'border-blue-200 bg-white/95 text-[#2563EB]'
                        : 'border-slate-200/80 bg-white/90 text-slate-600 opacity-90 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
