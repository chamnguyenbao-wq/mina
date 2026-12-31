import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  Activity,
  ActivityItem,
  BookmarkRecord,
  GradeLevel,
  LeaderboardEntry,
  SubjectName,
  TemplateId,
  ThemeId,
} from '../types';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function docToActivity(id: string, data: Record<string, unknown>): Activity {
  const items = Array.isArray(data.items) ? (data.items as ActivityItem[]) : [];
  const firstImage = items.find((it) => typeof it.imageUrl === 'string' && it.imageUrl)?.imageUrl;
  return {
    id,
    title: String(data.title || 'Untitled Activity'),
    description: String(data.description || ''),
    authorId: String(data.authorId || ''),
    authorName: String(data.authorName || 'Educator'),
    subject: (data.subject as SubjectName) || 'General',
    gradeLevel: (data.gradeLevel as GradeLevel) || 'All Ages',
    template: (data.template as TemplateId) || 'quiz',
    theme: (data.theme as ThemeId) || 'classic',
    isPublic: Boolean(data.isPublic),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    items,
    groups: Array.isArray(data.groups) ? data.groups.map(String) : undefined,
    playCount: typeof data.playCount === 'number' ? data.playCount : 0,
    likeCount: typeof data.likeCount === 'number' ? data.likeCount : 0,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
    thumbnailUrl: firstImage,
  };
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const displayName = (user.displayName || 'Educator').trim().slice(0, 60) || 'Educator';
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicActivities(): Promise<Activity[]> {
  const path = 'activities';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => docToActivity(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyActivities(uid: string): Promise<Activity[]> {
  const path = 'activities';
  try {
    const q = query(collection(db, path), where('authorId', '==', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToActivity(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createActivity(
  uid: string,
  authorName: string,
  draft: {
    title: string;
    description: string;
    subject: SubjectName;
    gradeLevel: GradeLevel;
    template: TemplateId;
    theme: ThemeId;
    isPublic: boolean;
    tags: string[];
    items: ActivityItem[];
    groups?: string[];
  }
): Promise<Activity> {
  const id = `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `activities/${id}`;
  const cleanAuthor = authorName.trim().slice(0, 60) || 'Educator';
  const payload: Record<string, unknown> = {
    id,
    title: draft.title.trim().slice(0, 100),
    description: draft.description.trim().slice(0, 400),
    authorId: uid,
    authorName: cleanAuthor,
    subject: draft.subject,
    gradeLevel: draft.gradeLevel,
    template: draft.template,
    theme: draft.theme,
    isPublic: draft.isPublic,
    tags: draft.tags.slice(0, 6),
    items: draft.items.slice(0, 30),
    playCount: 0,
    likeCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (draft.groups && draft.groups.length > 0) {
    payload.groups = draft.groups.slice(0, 6);
  }

  try {
    await setDoc(doc(db, 'activities', id), payload);
    const now = Date.now();
    const firstImage = draft.items.find((it) => it.imageUrl)?.imageUrl;
    return {
      id,
      title: payload.title as string,
      description: payload.description as string,
      authorId: uid,
      authorName: cleanAuthor,
      subject: draft.subject,
      gradeLevel: draft.gradeLevel,
      template: draft.template,
      theme: draft.theme,
      isPublic: draft.isPublic,
      tags: draft.tags.slice(0, 6),
      items: draft.items.slice(0, 30),
      groups: draft.groups,
      playCount: 0,
      likeCount: 0,
      createdAtMs: now,
      updatedAtMs: now,
      thumbnailUrl: firstImage,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateActivity(
  activityId: string,
  authorName: string,
  draft: {
    title: string;
    description: string;
    subject: SubjectName;
    gradeLevel: GradeLevel;
    template: TemplateId;
    theme: ThemeId;
    isPublic: boolean;
    tags: string[];
    items: ActivityItem[];
    groups?: string[];
  }
): Promise<void> {
  const path = `activities/${activityId}`;
  const updateData: Record<string, unknown> = {
    title: draft.title.trim().slice(0, 100),
    description: draft.description.trim().slice(0, 400),
    authorName: authorName.trim().slice(0, 60) || 'Educator',
    subject: draft.subject,
    gradeLevel: draft.gradeLevel,
    template: draft.template,
    theme: draft.theme,
    isPublic: draft.isPublic,
    tags: draft.tags.slice(0, 6),
    items: draft.items.slice(0, 30),
    updatedAt: serverTimestamp(),
  };
  if (draft.groups && draft.groups.length > 0) {
    updateData.groups = draft.groups.slice(0, 6);
  }
  try {
    await updateDoc(doc(db, 'activities', activityId), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteActivity(activityId: string): Promise<void> {
  const path = `activities/${activityId}`;
  try {
    await deleteDoc(doc(db, 'activities', activityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function incrementPlayCount(activityId: string): Promise<void> {
  const path = `activities/${activityId}`;
  try {
    await updateDoc(doc(db, 'activities', activityId), {
      playCount: increment(1),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkUserLikedActivity(
  activityId: string,
  uid: string
): Promise<boolean> {
  const path = `activities/${activityId}/likes/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'activities', activityId, 'likes', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function toggleActivityLike(
  activityId: string,
  uid: string,
  currentlyLiked: boolean
): Promise<void> {
  const path = `activities/${activityId}/likes/${uid}`;
  try {
    const batch = writeBatch(db);
    const actRef = doc(db, 'activities', activityId);
    const likeRef = doc(db, 'activities', activityId, 'likes', uid);

    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(actRef, { likeCount: increment(-1) });
    } else {
      batch.set(likeRef, {
        userId: uid,
        activityId,
        createdAt: serverTimestamp(),
      });
      batch.update(actRef, { likeCount: increment(1) });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserBookmarks(uid: string): Promise<BookmarkRecord[]> {
  const path = `users/${uid}/bookmarks`;
  try {
    const q = query(
      collection(db, 'users', uid, 'bookmarks'),
      where('userId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        activityId: String(data.activityId || d.id),
        userId: String(data.userId || uid),
        title: String(data.title || 'Saved Activity'),
        template: (data.template as TemplateId) || 'quiz',
        subject: (data.subject as SubjectName) || 'General',
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveBookmark(uid: string, activity: Activity): Promise<BookmarkRecord> {
  const path = `users/${uid}/bookmarks/${activity.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'bookmarks', activity.id), {
      activityId: activity.id,
      userId: uid,
      title: activity.title.slice(0, 100),
      template: activity.template,
      subject: activity.subject,
      createdAt: serverTimestamp(),
    });
    return {
      activityId: activity.id,
      userId: uid,
      title: activity.title,
      template: activity.template,
      subject: activity.subject,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeBookmark(uid: string, activityId: string): Promise<void> {
  const path = `users/${uid}/bookmarks/${activityId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', activityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchLeaderboardScores(activityId: string): Promise<LeaderboardEntry[]> {
  const path = 'leaderboardScores';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      where('activityId', '==', activityId),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        activityId: String(data.activityId),
        userId: String(data.userId),
        playerName: String(data.playerName),
        score: Number(data.score) || 0,
        maxScore: Number(data.maxScore) || 1,
        timeMs: Number(data.timeMs) || 0,
        template: (data.template as TemplateId) || 'quiz',
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitLeaderboardScore(
  uid: string,
  payload: {
    activityId: string;
    playerName: string;
    score: number;
    maxScore: number;
    timeMs: number;
    template: TemplateId;
  }
): Promise<LeaderboardEntry> {
  const id = `sc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `leaderboardScores/${id}`;
  const cleanScore = Math.max(0, Math.min(payload.maxScore, Math.round(payload.score)));
  const cleanMax = Math.max(1, Math.min(10000, Math.round(payload.maxScore)));
  const cleanTime = Math.max(0, Math.min(3600000, Math.round(payload.timeMs)));
  const cleanName = payload.playerName.trim().slice(0, 40) || 'Player';

  try {
    await setDoc(doc(db, 'leaderboardScores', id), {
      activityId: payload.activityId,
      userId: uid,
      playerName: cleanName,
      score: cleanScore,
      maxScore: cleanMax,
      timeMs: cleanTime,
      template: payload.template,
      isPublic: true,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      activityId: payload.activityId,
      userId: uid,
      playerName: cleanName,
      score: cleanScore,
      maxScore: cleanMax,
      timeMs: cleanTime,
      template: payload.template,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
