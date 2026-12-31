export type TemplateId =
  | 'quiz'
  | 'match-up'
  | 'random-wheel'
  | 'anagram'
  | 'group-sort'
  | 'flashcards'
  | 'picture-flashcards'
  | 'true-false';

export type ThemeId = 'classic' | 'chalkboard' | 'clouds' | 'jungle' | 'midnight';

export type SubjectName =
  | 'English & ESL'
  | 'Mathematics'
  | 'Science'
  | 'Geography'
  | 'History'
  | 'Languages'
  | 'Music & Arts'
  | 'General';

export type GradeLevel =
  | 'Primary (K–5)'
  | 'Middle (6–8)'
  | 'High School (9–12)'
  | 'Adult & ESL'
  | 'All Ages';

export interface ActivityItem {
  id: string;
  prompt: string;
  answer: string;
  imageUrl?: string;
  options?: string[];
  group?: string;
  isTrue?: boolean;
  hint?: string;
}

export interface Activity {
  id: string;
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  subject: SubjectName;
  gradeLevel: GradeLevel;
  template: TemplateId;
  theme: ThemeId;
  isPublic: boolean;
  tags: string[];
  items: ActivityItem[];
  groups?: string[];
  playCount: number;
  likeCount: number;
  createdAtMs: number;
  updatedAtMs: number;
  thumbnailUrl?: string;
  isCurated?: boolean;
}

export interface LeaderboardEntry {
  id: string;
  activityId: string;
  userId: string;
  playerName: string;
  score: number;
  maxScore: number;
  timeMs: number;
  template: TemplateId;
  createdAtMs: number;
}

export interface BookmarkRecord {
  activityId: string;
  userId: string;
  title: string;
  template: TemplateId;
  subject: SubjectName;
  createdAtMs: number;
}

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  shortDesc: string;
  howToPlay: string;
  accentHex: string;
  softBg: string;
}

export const SUBJECTS: SubjectName[] = [
  'English & ESL',
  'Mathematics',
  'Science',
  'Geography',
  'History',
  'Languages',
  'Music & Arts',
  'General',
];

export const GRADE_LEVELS: GradeLevel[] = [
  'Primary (K–5)',
  'Middle (6–8)',
  'High School (9–12)',
  'Adult & ESL',
  'All Ages',
];

export const TEMPLATES: TemplateMeta[] = [
  {
    id: 'quiz',
    name: 'Quiz',
    shortDesc: 'Multiple-choice questions with timer, streak bonus, and 50/50 lifeline.',
    howToPlay: 'Select the correct answer before time runs out to build a streak.',
    accentHex: '#2563EB',
    softBg: '#EFF6FF',
  },
  {
    id: 'match-up',
    name: 'Match Up',
    shortDesc: 'Connect each prompt or term to its matching definition or answer.',
    howToPlay: 'Click a term and click its matching slot, then submit to check your score.',
    accentHex: '#059669',
    softBg: '#ECFDF5',
  },
  {
    id: 'random-wheel',
    name: 'Random Wheel',
    shortDesc: 'Spin the interactive wheel to pick a random question, prompt, or student.',
    howToPlay: 'Spin the wheel to land on an item. Eliminate used slices as you go.',
    accentHex: '#D97706',
    softBg: '#FFFBEB',
  },
  {
    id: 'anagram',
    name: 'Anagram',
    shortDesc: 'Unscramble shuffled letter tiles to spell the target vocabulary word.',
    howToPlay: 'Click letters in order (or type on your keyboard) to solve each scrambled term.',
    accentHex: '#7C3AED',
    softBg: '#F5F3FF',
  },
  {
    id: 'group-sort',
    name: 'Group Sort',
    shortDesc: 'Classify items into their correct category columns and check accuracy.',
    howToPlay: 'Select an item and click a category bucket to sort all items cleanly.',
    accentHex: '#0284C7',
    softBg: '#F0F9FF',
  },
  {
    id: 'flashcards',
    name: 'Flip Cards',
    shortDesc: 'Interactive 3D study cards with mastery tracking and shuffle mode.',
    howToPlay: 'Click any card to flip between prompt and answer. Track what you know.',
    accentHex: '#DB2777',
    softBg: '#FDF2F8',
  },
  {
    id: 'picture-flashcards',
    name: 'Picture Flashcards',
    shortDesc: 'Two-sided flippable cards pairing an uploaded photo with a vocabulary word.',
    howToPlay: 'Inspect the image and click to flip and reveal the vocabulary word and pronunciation.',
    accentHex: '#0D9488',
    softBg: '#F0FDFA',
  },
  {
    id: 'true-false',
    name: 'True or False',
    shortDesc: 'Rapid-fire statement verification with live streak and explanations.',
    howToPlay: 'Decide quickly whether each statement is True or False.',
    accentHex: '#EA580C',
    softBg: '#FFF7ED',
  },
];

export const TEMPLATE_MAP: Record<TemplateId, TemplateMeta> = TEMPLATES.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<TemplateId, TemplateMeta>
);

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  stageBg: string;
  surfaceBg: string;
  surfaceBorder: string;
  textPrimary: string;
  textMuted: string;
  accentBg: string;
  accentText: string;
  isDark: boolean;
}

export const STAGE_THEMES: Record<ThemeId, ThemeMeta> = {
  classic: {
    id: 'classic',
    name: 'Classic',
    stageBg: 'bg-[#F8FAFC]',
    surfaceBg: 'bg-white',
    surfaceBorder: 'border-slate-200',
    textPrimary: 'text-slate-900',
    textMuted: 'text-slate-500',
    accentBg: 'bg-[#2563EB]',
    accentText: 'text-[#2563EB]',
    isDark: false,
  },
  chalkboard: {
    id: 'chalkboard',
    name: 'Chalkboard',
    stageBg: 'bg-[#1B3B2B]',
    surfaceBg: 'bg-[#234936]',
    surfaceBorder: 'border-[#33664C]',
    textPrimary: 'text-[#F8FAF9]',
    textMuted: 'text-[#B8D4C5]',
    accentBg: 'bg-[#EAB308]',
    accentText: 'text-[#FDE047]',
    isDark: true,
  },
  clouds: {
    id: 'clouds',
    name: 'Sky Studio',
    stageBg: 'bg-[#EFF6FF]',
    surfaceBg: 'bg-white',
    surfaceBorder: 'border-[#BFDBFE]',
    textPrimary: 'text-[#0F172A]',
    textMuted: 'text-[#475569]',
    accentBg: 'bg-[#0284C7]',
    accentText: 'text-[#0284C7]',
    isDark: false,
  },
  jungle: {
    id: 'jungle',
    name: 'Botanical',
    stageBg: 'bg-[#ECFDF5]',
    surfaceBg: 'bg-white',
    surfaceBorder: 'border-[#A7F3D0]',
    textPrimary: 'text-[#064E3B]',
    textMuted: 'text-[#047857]',
    accentBg: 'bg-[#059669]',
    accentText: 'text-[#059669]',
    isDark: false,
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    stageBg: 'bg-[#0F172A]',
    surfaceBg: 'bg-[#1E293B]',
    surfaceBorder: 'border-[#334155]',
    textPrimary: 'text-[#F8FAFC]',
    textMuted: 'text-[#94A3B8]',
    accentBg: 'bg-[#3B82F6]',
    accentText: 'text-[#60A5FA]',
    isDark: true,
  },
};

export function getCompatibleTemplates(activity: Activity): TemplateId[] {
  const compatible = new Set<TemplateId>([activity.template, 'random-wheel', 'flashcards']);

  const hasAnswers = activity.items.every((item) => item.answer && item.answer.trim().length > 0);
  if (hasAnswers && activity.items.length >= 2) {
    compatible.add('quiz');
    compatible.add('match-up');
  }

  const singleWordAnswers = activity.items.filter(
    (item) => /^[a-zA-Z]{3,14}$/.test(item.answer.trim())
  );
  if (singleWordAnswers.length >= 2) {
    compatible.add('anagram');
  }

  const hasGroups =
    (activity.groups && activity.groups.length >= 2) ||
    new Set(activity.items.map((i) => i.group).filter(Boolean)).size >= 2;
  if (hasGroups) {
    compatible.add('group-sort');
  }

  const hasImages = activity.items.some((i) => Boolean(i.imageUrl));
  if (hasImages) {
    compatible.add('picture-flashcards');
  }

  const hasBoolean = activity.items.some((i) => typeof i.isTrue === 'boolean') || hasAnswers;
  if (hasBoolean && activity.items.length >= 2) {
    compatible.add('true-false');
  }

  // Keep consistent visual order
  return TEMPLATES.map((t) => t.id).filter((id) => compatible.has(id));
}
