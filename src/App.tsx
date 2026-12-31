import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Menu, X } from 'lucide-react';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import { CURATED_ACTIVITIES } from './data/curatedActivities';
import type {
  Activity,
  BookmarkRecord,
  LeaderboardEntry,
  TemplateId,
} from './types';
import {
  checkUserLikedActivity,
  createActivity,
  deleteActivity,
  ensureUserProfile,
  fetchLeaderboardScores,
  fetchMyActivities,
  fetchPublicActivities,
  fetchUserBookmarks,
  incrementPlayCount,
  removeBookmark,
  saveBookmark,
  submitLeaderboardScore,
  toggleActivityLike,
  updateActivity,
} from './services/firestoreService';
import { CommunityExplorer } from './components/CommunityExplorer';
import { TemplatesDirectory } from './components/TemplatesDirectory';
import { ActivityPlayer } from './components/ActivityPlayer';
import { ActivityCreator } from './components/ActivityCreator';
import { MyActivitiesView } from './components/MyActivitiesView';
import { ErrorBoundary } from './components/ErrorBoundary';

type ViewMode = 'community' | 'templates' | 'mine' | 'saved' | 'play' | 'create';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [view, setView] = useState<ViewMode>('community');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [cloudActivities, setCloudActivities] = useState<Activity[]>([]);
  const [myActivities, setMyActivities] = useState<Activity[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [loadingCloud, setLoadingCloud] = useState(true);

  const [activeActivityId, setActiveActivityId] = useState<string | null>(null);
  const [activeLeaderboard, setActiveLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [activeIsLiked, setActiveIsLiked] = useState(false);

  const [creatorTemplate, setCreatorTemplate] = useState<TemplateId | undefined>(undefined);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [remixSource, setRemixSource] = useState<Activity | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  }, []);

  // All publicly browsable activities (cloud community + curated library)
  const communityActivities = useMemo(() => {
    const map = new Map<string, Activity>();
    for (const act of CURATED_ACTIVITIES) {
      map.set(act.id, act);
    }
    for (const act of cloudActivities) {
      map.set(act.id, act);
    }
    return Array.from(map.values());
  }, [cloudActivities]);

  // All activities accessible to the active user (including private drafts)
  const allAccessibleActivities = useMemo(() => {
    const map = new Map<string, Activity>();
    for (const act of communityActivities) {
      map.set(act.id, act);
    }
    for (const act of myActivities) {
      map.set(act.id, act);
    }
    return Array.from(map.values());
  }, [communityActivities, myActivities]);

  const activeActivity = useMemo(
    () => allAccessibleActivities.find((a) => a.id === activeActivityId) || null,
    [allAccessibleActivities, activeActivityId]
  );

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.activityId)),
    [bookmarks]
  );

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await ensureUserProfile(nextUser);
          const [mine, bms] = await Promise.all([
            fetchMyActivities(nextUser.uid),
            fetchUserBookmarks(nextUser.uid),
          ]);
          setMyActivities(mine);
          setBookmarks(bms);
        } catch {
          // Structured error already logged by handleFirestoreError
        }
      } else {
        setMyActivities([]);
        setBookmarks([]);
      }
    });
    return unsub;
  }, []);

  // Initial public community load + URL deep link check
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const pub = await fetchPublicActivities();
        if (active) {
          setCloudActivities(pub);
        }
      } catch {
        // Fallback smoothly to curated starter catalog if offline
      } finally {
        if (active) setLoadingCloud(false);
      }
    })();

    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('activity');
    if (sharedId) {
      setActiveActivityId(sharedId);
      setView('play');
    }

    return () => {
      active = false;
    };
  }, []);

  // Load leaderboard & like state when opening an activity
  useEffect(() => {
    if (view !== 'play' || !activeActivityId) return;
    let active = true;

    (async () => {
      try {
        const scores = await fetchLeaderboardScores(activeActivityId);
        if (active) setActiveLeaderboard(scores);
      } catch {
        if (active) setActiveLeaderboard([]);
      }

      if (user && !activeActivityId.startsWith('curated-')) {
        try {
          const liked = await checkUserLikedActivity(activeActivityId, user.uid);
          if (active) setActiveIsLiked(liked);
        } catch {
          if (active) setActiveIsLiked(false);
        }
      } else {
        if (active) setActiveIsLiked(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [view, activeActivityId, user]);

  const handleSignIn = async () => {
    try {
      const res = await signInWithGoogle();
      showToast(`Signed in as ${res.user.displayName || 'Educator'}`);
    } catch {
      showToast('Sign-in was cancelled or blocked by popup settings.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setMobileMenuOpen(false);
    showToast('Signed out');
    if (view === 'mine' || view === 'saved') {
      setView('community');
    }
  };

  const openActivity = (activity: Activity) => {
    setActiveActivityId(activity.id);
    setView('play');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCreatorFresh = (tpl?: TemplateId) => {
    setEditingActivity(null);
    setRemixSource(null);
    setCreatorTemplate(tpl);
    setView('create');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = async (activity: Activity) => {
    if (!user) {
      await handleSignIn();
      return;
    }
    const alreadySaved = bookmarkedIds.has(activity.id);
    try {
      if (alreadySaved) {
        await removeBookmark(user.uid, activity.id);
        setBookmarks((prev) => prev.filter((b) => b.activityId !== activity.id));
        showToast('Removed from Saved');
      } else {
        await ensureUserProfile(user);
        const bm = await saveBookmark(user.uid, activity);
        setBookmarks((prev) => [bm, ...prev]);
        showToast('Saved to your library');
      }
    } catch {
      showToast('Could not update bookmark. Please try again.');
    }
  };

  const handleToggleLike = async (activity: Activity) => {
    if (activity.isCurated) return;
    if (!user) {
      await handleSignIn();
      return;
    }
    const nextLiked = !activeIsLiked;
    setActiveIsLiked(nextLiked);
    const delta = nextLiked ? 1 : -1;
    setCloudActivities((prev) =>
      prev.map((a) =>
        a.id === activity.id ? { ...a, likeCount: Math.max(0, a.likeCount + delta) } : a
      )
    );
    setMyActivities((prev) =>
      prev.map((a) =>
        a.id === activity.id ? { ...a, likeCount: Math.max(0, a.likeCount + delta) } : a
      )
    );
    try {
      await toggleActivityLike(activity.id, user.uid, activeIsLiked);
    } catch {
      // Revert optimistic UI if failed
      setActiveIsLiked(!nextLiked);
      setCloudActivities((prev) =>
        prev.map((a) =>
          a.id === activity.id ? { ...a, likeCount: Math.max(0, a.likeCount - delta) } : a
        )
      );
      showToast('Could not update like right now.');
    }
  };

  const handleRecordPlay = async (activity: Activity) => {
    if (activity.isCurated || !user) return;
    setCloudActivities((prev) =>
      prev.map((a) => (a.id === activity.id ? { ...a, playCount: a.playCount + 1 } : a))
    );
    setMyActivities((prev) =>
      prev.map((a) => (a.id === activity.id ? { ...a, playCount: a.playCount + 1 } : a))
    );
    try {
      await incrementPlayCount(activity.id);
    } catch {
      // Ignore silent metric errors
    }
  };

  const handleSaveActivity = async (draft: Parameters<typeof createActivity>[2] & { id?: string }) => {
    if (!user) {
      await handleSignIn();
      return;
    }
    const authorName = user.displayName || 'Educator';
    await ensureUserProfile(user);

    if (draft.id) {
      await updateActivity(draft.id, authorName, draft);
      const updated = (prev: Activity[]) =>
        prev.map((a) =>
          a.id === draft.id
            ? {
                ...a,
                ...draft,
                authorName,
                updatedAtMs: Date.now(),
              }
            : a
        );
      setMyActivities(updated);
      if (draft.isPublic) {
        setCloudActivities((prev) => {
          const exists = prev.some((a) => a.id === draft.id);
          if (exists) return updated(prev);
          const match = myActivities.find((a) => a.id === draft.id);
          return match ? [{ ...match, ...draft, authorName, updatedAtMs: Date.now() }, ...prev] : prev;
        });
      } else {
        setCloudActivities((prev) => prev.filter((a) => a.id !== draft.id));
      }
      setActiveActivityId(draft.id);
      setView('play');
      showToast('Activity updated');
    } else {
      const created = await createActivity(user.uid, authorName, draft);
      setMyActivities((prev) => [created, ...prev]);
      if (created.isPublic) {
        setCloudActivities((prev) => [created, ...prev]);
      }
      setActiveActivityId(created.id);
      setView('play');
      showToast(created.isPublic ? 'Published to Community' : 'Saved as private draft');
    }
  };

  const handleDeleteActivity = async (activityId: string) => {
    await deleteActivity(activityId);
    setMyActivities((prev) => prev.filter((a) => a.id !== activityId));
    setCloudActivities((prev) => prev.filter((a) => a.id !== activityId));
    showToast('Activity deleted');
  };

  const handleToggleVisibility = async (activity: Activity) => {
    if (!user) return;
    const nextPublic = !activity.isPublic;
    await updateActivity(activity.id, user.displayName || activity.authorName, {
      title: activity.title,
      description: activity.description,
      subject: activity.subject,
      gradeLevel: activity.gradeLevel,
      template: activity.template,
      theme: activity.theme,
      isPublic: nextPublic,
      tags: activity.tags,
      items: activity.items,
      groups: activity.groups,
    });
    const updatedAct = { ...activity, isPublic: nextPublic, updatedAtMs: Date.now() };
    setMyActivities((prev) => prev.map((a) => (a.id === activity.id ? updatedAct : a)));
    if (nextPublic) {
      setCloudActivities((prev) => [updatedAct, ...prev.filter((a) => a.id !== activity.id)]);
      showToast('Published to Community');
    } else {
      setCloudActivities((prev) => prev.filter((a) => a.id !== activity.id));
      showToast('Changed to Private');
    }
  };

  const handleSubmitLeaderboard = async (payload: {
    activityId: string;
    playerName: string;
    score: number;
    maxScore: number;
    timeMs: number;
    template: TemplateId;
  }) => {
    if (!user) return;
    const entry = await submitLeaderboardScore(user.uid, payload);
    setActiveLeaderboard((prev) => [entry, ...prev]);
    showToast('Score posted to leaderboard');
  };

  const firstName = user?.displayName?.split(' ')[0] || 'Account';

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
        {/* Strict 3-Zone Top Navigation Bar */}
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
            {/* Zone 1: Single-element Brand Wordmark */}
            <button
              type="button"
              onClick={() => {
                setView('community');
                setMobileMenuOpen(false);
              }}
              className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
            >
              WordGrid
            </button>

            {/* Zone 2: 5 Concise Single-Line Navigation Links */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            >
              <button
                type="button"
                onClick={() => setView('community')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  view === 'community' || view === 'play'
                    ? 'text-slate-900 underline decoration-[#2563EB] decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                Community
              </button>
              <button
                type="button"
                onClick={() => setView('templates')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  view === 'templates'
                    ? 'text-slate-900 underline decoration-[#2563EB] decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                Templates
              </button>
              <button
                type="button"
                onClick={() => setView('mine')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  view === 'mine'
                    ? 'text-slate-900 underline decoration-[#2563EB] decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                My Activities
              </button>
              <button
                type="button"
                onClick={() => setView('saved')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  view === 'saved'
                    ? 'text-slate-900 underline decoration-[#2563EB] decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                Saved
              </button>
              {authReady &&
                (user ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    title={`Signed in as ${user.displayName || 'Educator'} — Click to sign out`}
                    className="py-1 text-slate-600 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
                  >
                    Sign Out ({firstName})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSignIn}
                    className="py-1 text-slate-600 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
                  >
                    Sign In
                  </button>
                ))}
            </nav>

            {/* Zone 3: 1 Primary CTA Action */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => openCreatorFresh()}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
              >
                Create Activity
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((o) => !o)}
                aria-label="Toggle navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
              <div className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    setView('community');
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-lg px-3 py-2 text-left hover:bg-slate-100"
                >
                  Community
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('templates');
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-lg px-3 py-2 text-left hover:bg-slate-100"
                >
                  Templates
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('mine');
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-lg px-3 py-2 text-left hover:bg-slate-100"
                >
                  My Activities
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('saved');
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-lg px-3 py-2 text-left hover:bg-slate-100"
                >
                  Saved
                </button>
                {authReady &&
                  (user ? (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="rounded-lg px-3 py-2 text-left text-slate-500 hover:bg-slate-100"
                    >
                      Sign Out ({firstName})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleSignIn();
                      }}
                      className="rounded-lg px-3 py-2 text-left text-[#2563EB] hover:bg-blue-50"
                    >
                      Sign In with Google
                    </button>
                  ))}
              </div>
            </div>
          )}
        </header>

        {/* Main Workspace */}
        <main className="flex-1">
          {view === 'community' && (
            <CommunityExplorer
              activities={communityActivities}
              bookmarkedIds={bookmarkedIds}
              loadingCloud={loadingCloud}
              onSelectActivity={openActivity}
              onToggleBookmark={handleToggleBookmark}
              onOpenCreator={() => openCreatorFresh()}
            />
          )}

          {view === 'templates' && (
            <TemplatesDirectory onCreateWithTemplate={(tpl) => openCreatorFresh(tpl)} />
          )}

          {(view === 'mine' || view === 'saved') && (
            <MyActivitiesView
              mode={view}
              isSignedIn={Boolean(user)}
              myActivities={myActivities}
              bookmarks={bookmarks}
              allActivities={allAccessibleActivities}
              onRequireSignIn={handleSignIn}
              onSelectActivity={openActivity}
              onEditActivity={(act) => {
                setEditingActivity(act);
                setRemixSource(null);
                setCreatorTemplate(act.template);
                setView('create');
              }}
              onDeleteActivity={handleDeleteActivity}
              onToggleVisibility={handleToggleVisibility}
              onRemoveBookmark={async (actId) => {
                if (!user) return;
                await removeBookmark(user.uid, actId);
                setBookmarks((prev) => prev.filter((b) => b.activityId !== actId));
                showToast('Removed from Saved');
              }}
              onCreateNew={() => openCreatorFresh()}
              onExploreCommunity={() => setView('community')}
            />
          )}

          {view === 'play' && activeActivity && (
            <ActivityPlayer
              key={activeActivity.id}
              activity={activeActivity}
              isSignedIn={Boolean(user)}
              currentUserId={user?.uid || null}
              currentUserName={user?.displayName || ''}
              isBookmarked={bookmarkedIds.has(activeActivity.id)}
              isLiked={activeIsLiked}
              leaderboard={activeLeaderboard}
              onBack={() => setView('community')}
              onToggleBookmark={handleToggleBookmark}
              onToggleLike={handleToggleLike}
              onRemix={(act) => {
                setEditingActivity(null);
                setRemixSource(act);
                setCreatorTemplate(act.template);
                setView('create');
              }}
              onEdit={(act) => {
                setEditingActivity(act);
                setRemixSource(null);
                setCreatorTemplate(act.template);
                setView('create');
              }}
              onRecordPlay={handleRecordPlay}
              onSubmitScore={handleSubmitLeaderboard}
              onRequireSignIn={handleSignIn}
            />
          )}

          {view === 'play' && !activeActivity && (
            <div className="mx-auto max-w-lg px-4 py-20 text-center">
              <h2 className="text-xl font-semibold text-slate-900">Activity not found</h2>
              <p className="mt-2 text-sm text-slate-500">
                This activity may be private or no longer available.
              </p>
              <button
                type="button"
                onClick={() => setView('community')}
                className="mt-5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white"
              >
                Return to Community
              </button>
            </div>
          )}

          {view === 'create' && (
            <ActivityCreator
              initialTemplate={creatorTemplate}
              editingActivity={editingActivity}
              remixSource={remixSource}
              isSignedIn={Boolean(user)}
              onRequireSignIn={handleSignIn}
              onCancel={() => setView(editingActivity ? 'mine' : 'community')}
              onSave={handleSaveActivity}
            />
          )}
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="mt-12 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-8">
            <span>© {new Date().getFullYear()} WordGrid Community · Interactive Teaching Resources</span>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setView('community')}
                className="hover:text-slate-900"
              >
                Community
              </button>
              <button
                type="button"
                onClick={() => setView('templates')}
                className="hover:text-slate-900"
              >
                Templates
              </button>
              <button
                type="button"
                onClick={() => openCreatorFresh()}
                className="hover:text-slate-900"
              >
                Create Activity
              </button>
            </div>
          </div>
        </footer>

        {/* Subtle Non-Intrusive Toast */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
          >
            {toast}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
