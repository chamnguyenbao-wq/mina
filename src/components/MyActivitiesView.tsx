import React, { useState } from 'react';
import { Bookmark, Edit3, Globe, Lock, Play, Plus, Trash2 } from 'lucide-react';
import type { Activity, BookmarkRecord } from '../types';
import { TEMPLATE_MAP } from '../types';
import { ActivityThumbnail } from './TemplateArtwork';

interface MyActivitiesViewProps {
  mode: 'mine' | 'saved';
  isSignedIn: boolean;
  myActivities: Activity[];
  bookmarks: BookmarkRecord[];
  allActivities: Activity[];
  onRequireSignIn: () => void;
  onSelectActivity: (activity: Activity) => void;
  onEditActivity: (activity: Activity) => void;
  onDeleteActivity: (activityId: string) => Promise<void>;
  onToggleVisibility: (activity: Activity) => Promise<void>;
  onRemoveBookmark: (activityId: string) => Promise<void>;
  onCreateNew: () => void;
  onExploreCommunity: () => void;
}

export const MyActivitiesView: React.FC<MyActivitiesViewProps> = ({
  mode,
  isSignedIn,
  myActivities,
  bookmarks,
  allActivities,
  onRequireSignIn,
  onSelectActivity,
  onEditActivity,
  onDeleteActivity,
  onToggleVisibility,
  onRemoveBookmark,
  onCreateNew,
  onExploreCommunity,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-[960px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            {mode === 'mine' ? 'Your Teaching Workspace' : 'Your Saved Activities'}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            {mode === 'mine'
              ? 'Sign in with Google to create interactive activities, manage public or private drafts, and track student plays.'
              : 'Sign in with Google to bookmark your favorite community activities and access them from any classroom device.'}
          </p>
          <button
            type="button"
            onClick={onRequireSignIn}
            className="mt-6 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  if (mode === 'saved') {
    const resolvedSaved = bookmarks
      .map((bm) => ({
        bookmark: bm,
        activity: allActivities.find((a) => a.id === bm.activityId) || null,
      }))
      .sort((a, b) => b.bookmark.createdAtMs - a.bookmark.createdAtMs);

    return (
      <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Saved Activities</h1>
            <p className="mt-1 text-sm text-slate-500">
              Quick access to community resources you bookmarked for class.
            </p>
          </div>
          <span className="font-mono-nums text-xs text-slate-500">
            {resolvedSaved.length} saved
          </span>
        </div>

        {resolvedSaved.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
            <Bookmark className="mx-auto h-8 w-8 text-slate-300" />
            <h2 className="mt-3 text-lg font-semibold text-slate-900">No saved activities yet</h2>
            <p className="mt-1 text-sm text-slate-500">
              Click the bookmark icon on any community activity to keep it handy here.
            </p>
            <button
              type="button"
              onClick={onExploreCommunity}
              className="mt-5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Browse Community
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {resolvedSaved.map(({ bookmark, activity }) => (
              <article
                key={bookmark.activityId}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                {activity ? (
                  <button
                    type="button"
                    onClick={() => onSelectActivity(activity)}
                    className="flex flex-1 flex-col text-left"
                  >
                    <ActivityThumbnail
                      template={activity.template}
                      thumbnailUrl={activity.thumbnailUrl}
                      title={activity.title}
                    />
                    <div className="p-4">
                      <h3 className="line-clamp-2 text-[15px] font-semibold text-slate-900 group-hover:text-[#2563EB]">
                        {activity.title}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span>{activity.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span>by {activity.authorName}</span>
                      </div>
                    </div>
                  </button>
                ) : (
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="text-[15px] font-semibold text-slate-900">{bookmark.title}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {TEMPLATE_MAP[bookmark.template]?.name || bookmark.template} · {bookmark.subject}
                      </p>
                    </div>
                    <p className="mt-3 text-xs text-slate-400">
                      This activity is no longer publicly available.
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-xs">
                  {activity ? (
                    <button
                      type="button"
                      onClick={() => onSelectActivity(activity)}
                      className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Play
                    </button>
                  ) : (
                    <span className="text-slate-400">Unavailable</span>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bookmark.activityId)}
                    className="font-medium text-slate-500 hover:text-red-600"
                  >
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Activities</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage interactive resources you created or remixed.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          New Activity
        </button>
      </div>

      {myActivities.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900">You haven’t created an activity yet</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            Pick any template — Quiz, Match Up, Random Wheel, Anagram, Group Sort, Flip Cards, or True or False — and publish in minutes.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-5 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            Create Your First Activity
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {myActivities.map((act) => (
            <article
              key={act.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <button
                type="button"
                onClick={() => onSelectActivity(act)}
                className="group text-left"
              >
                <ActivityThumbnail
                  template={act.template}
                  thumbnailUrl={act.thumbnailUrl}
                  title={act.title}
                />
                <div className="p-4">
                  <h3 className="line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-[#2563EB]">
                    {act.title}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    <span>{TEMPLATE_MAP[act.template].name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{act.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-nums">{act.playCount} plays</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                      {act.isPublic ? (
                        <>
                          <Globe className="h-3 w-3 text-emerald-600" />
                          Public
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3 text-slate-400" />
                          Private
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </button>

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onEditActivity(act)}
                    className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-[#2563EB]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId === act.id}
                    onClick={async () => {
                      setBusyId(act.id);
                      try {
                        await onToggleVisibility(act);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40"
                  >
                    {act.isPublic ? 'Make Private' : 'Publish'}
                  </button>
                </div>

                {confirmDeleteId === act.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === act.id}
                      onClick={async () => {
                        setBusyId(act.id);
                        try {
                          await onDeleteActivity(act.id);
                          setConfirmDeleteId(null);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="font-semibold text-red-600 hover:underline"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-slate-500 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(act.id)}
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-red-600"
                    title="Delete activity"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
