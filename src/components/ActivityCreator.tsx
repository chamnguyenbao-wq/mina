import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Globe,
  Image as ImageIcon,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { compressImageFile } from '../utils/imageUpload';
import type {
  Activity,
  ActivityItem,
  GradeLevel,
  SubjectName,
  TemplateId,
  ThemeId,
} from '../types';
import {
  GRADE_LEVELS,
  STAGE_THEMES,
  SUBJECTS,
  TEMPLATE_MAP,
  TEMPLATES,
} from '../types';
import { TemplateDiagramSvg } from './TemplateArtwork';

interface ActivityCreatorProps {
  initialTemplate?: TemplateId;
  editingActivity?: Activity | null;
  remixSource?: Activity | null;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onCancel: () => void;
  onSave: (draft: {
    id?: string;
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
  }) => Promise<void>;
}

function makeEmptyItem(template: TemplateId, defaultGroup?: string): ActivityItem {
  const id = `item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  if (template === 'quiz') {
    return { id, prompt: '', answer: '', options: ['', '', '', ''], hint: '' };
  }
  if (template === 'group-sort') {
    return { id, prompt: '', answer: defaultGroup || 'Group A', group: defaultGroup || 'Group A' };
  }
  if (template === 'true-false') {
    return { id, prompt: '', answer: 'True', isTrue: true, hint: '' };
  }
  if (template === 'picture-flashcards') {
    return { id, prompt: '', answer: '', imageUrl: '', hint: '' };
  }
  return { id, prompt: '', answer: '', hint: '' };
}

function buildStarterItems(template: TemplateId): { items: ActivityItem[]; groups?: string[] } {
  if (template === 'group-sort') {
    return {
      groups: ['Renewable Energy', 'Non-Renewable Energy'],
      items: [
        { id: 'ex-1', prompt: 'Solar Power', answer: 'Renewable Energy', group: 'Renewable Energy' },
        { id: 'ex-2', prompt: 'Wind Turbines', answer: 'Renewable Energy', group: 'Renewable Energy' },
        { id: 'ex-3', prompt: 'Natural Gas', answer: 'Non-Renewable Energy', group: 'Non-Renewable Energy' },
        { id: 'ex-4', prompt: 'Coal', answer: 'Non-Renewable Energy', group: 'Non-Renewable Energy' },
      ],
    };
  }
  if (template === 'anagram') {
    return {
      items: [
        { id: 'ex-1', prompt: 'Largest ocean on Earth', answer: 'PACIFIC', hint: '7 letters' },
        { id: 'ex-2', prompt: 'Process plants use to convert sunlight into energy', answer: 'PHOTOSYNTHESIS', hint: 'Starts with P' },
        { id: 'ex-3', prompt: 'Force that keeps planets in orbit', answer: 'GRAVITY', hint: 'Starts with G' },
      ],
    };
  }
  if (template === 'true-false') {
    return {
      items: [
        { id: 'ex-1', prompt: 'Water boils at 100°C at standard sea-level pressure.', answer: 'True', isTrue: true, hint: '212°F equals 100°C.' },
        { id: 'ex-2', prompt: 'Sound travels faster in a vacuum than in air.', answer: 'False', isTrue: false, hint: 'Sound needs a physical medium to travel.' },
        { id: 'ex-3', prompt: 'A leap year occurs approximately every four years.', answer: 'True', isTrue: true, hint: 'Adds February 29.' },
      ],
    };
  }
  if (template === 'quiz') {
    return {
      items: [
        { id: 'ex-1', prompt: 'Which gas makes up roughly 78% of Earth’s atmosphere?', answer: 'Nitrogen', options: ['Nitrogen', 'Oxygen', 'Carbon Dioxide', 'Argon'], hint: 'Symbol N' },
        { id: 'ex-2', prompt: 'What is the powerhouse organelle of a eukaryotic cell?', answer: 'Mitochondria', options: ['Ribosome', 'Mitochondria', 'Golgi Apparatus', 'Lysosome'], hint: 'Produces ATP' },
        { id: 'ex-3', prompt: 'Which instrument measures atmospheric pressure?', answer: 'Barometer', options: ['Thermometer', 'Barometer', 'Anemometer', 'Hygrometer'], hint: 'Used in weather forecasting' },
      ],
    };
  }
  if (template === 'picture-flashcards') {
    return {
      items: [
        {
          id: 'ex-1',
          prompt: 'Planetary system orbiting the Sun',
          answer: 'Solar System',
          imageUrl: '/src/assets/images/thumb_science_solar_1798687681379.jpg',
          hint: 'Noun · The Sun and the planets orbiting it.',
        },
        {
          id: 'ex-2',
          prompt: 'Illustrated map of continents and oceans',
          answer: 'Atlas',
          imageUrl: '/src/assets/images/thumb_geography_world_1798687682975.jpg',
          hint: 'Noun · A collection of maps or geographic charts.',
        },
        {
          id: 'ex-3',
          prompt: 'Three-dimensional geometric shapes',
          answer: 'Geometry',
          imageUrl: '/src/assets/images/thumb_math_geometry_1798687681752.jpg',
          hint: 'Noun · Branch of mathematics concerning shapes and space.',
        },
      ],
    };
  }
  return {
    items: [
      { id: 'ex-1', prompt: 'Photosynthesis', answer: 'Converting light energy into chemical glucose' },
      { id: 'ex-2', prompt: 'Evaporation', answer: 'Liquid water changing into water vapor' },
      { id: 'ex-3', prompt: 'Condensation', answer: 'Water vapor cooling back into liquid droplets' },
      { id: 'ex-4', prompt: 'Precipitation', answer: 'Rain, snow, sleet, or hail falling from clouds' },
    ],
  };
}

export const ActivityCreator: React.FC<ActivityCreatorProps> = ({
  initialTemplate,
  editingActivity,
  remixSource,
  isSignedIn,
  onRequireSignIn,
  onCancel,
  onSave,
}) => {
  const source = editingActivity || remixSource || null;
  const [step, setStep] = useState<'PICK_TEMPLATE' | 'EDIT_CONTENT'>(
    source || initialTemplate ? 'EDIT_CONTENT' : 'PICK_TEMPLATE'
  );

  const [template, setTemplate] = useState<TemplateId>(
    source?.template || initialTemplate || 'quiz'
  );
  const [title, setTitle] = useState(
    editingActivity
      ? editingActivity.title
      : remixSource
      ? `${remixSource.title} (Copy)`
      : ''
  );
  const [description, setDescription] = useState(source?.description || '');
  const [subject, setSubject] = useState<SubjectName>(source?.subject || 'General');
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>(source?.gradeLevel || 'All Ages');
  const [theme, setTheme] = useState<ThemeId>(source?.theme || 'classic');
  const [isPublic, setIsPublic] = useState<boolean>(source ? source.isPublic : true);
  const [tagsText, setTagsText] = useState(source?.tags?.join(', ') || '');
  const [groups, setGroups] = useState<string[]>(
    source?.groups && source.groups.length >= 2 ? source.groups : ['Group A', 'Group B']
  );
  const [items, setItems] = useState<ActivityItem[]>(() => {
    if (source?.items && source.items.length >= 2) {
      return source.items.map((it) => ({
        ...it,
        options: it.options ? [...it.options] : undefined,
      }));
    }
    const t = initialTemplate || 'quiz';
    return [makeEmptyItem(t, 'Group A'), makeEmptyItem(t, 'Group B'), makeEmptyItem(t, 'Group A')];
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleChooseTemplate = (tpl: TemplateId) => {
    setTemplate(tpl);
    if (!source) {
      setItems([
        makeEmptyItem(tpl, groups[0]),
        makeEmptyItem(tpl, groups[1] || groups[0]),
        makeEmptyItem(tpl, groups[0]),
      ]);
    }
    setStep('EDIT_CONTENT');
  };

  const handleFillExample = () => {
    const sample = buildStarterItems(template);
    if (sample.groups) setGroups(sample.groups);
    setItems(sample.items);
    if (!title.trim()) {
      setTitle(`Sample ${TEMPLATE_MAP[template].name} Activity`);
    }
    if (!description.trim()) {
      setDescription(`Interactive ${TEMPLATE_MAP[template].name.toLowerCase()} practice set.`);
    }
    setError(null);
  };

  const updateItem = (idx: number, patch: Partial<ActivityItem>) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return copy;
    });
  };

  const removeItem = (idx: number) => {
    if (items.length <= 2) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddGroup = () => {
    if (groups.length >= 4) return;
    setGroups((prev) => [...prev, `Group ${String.fromCharCode(65 + prev.length)}`]);
  };

  const handleRenameGroup = (gIdx: number, val: string) => {
    const oldName = groups[gIdx];
    const clean = val.slice(0, 40);
    setGroups((prev) => prev.map((g, i) => (i === gIdx ? clean : g)));
    setItems((prev) =>
      prev.map((it) =>
        it.group === oldName ? { ...it, group: clean, answer: clean } : it
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }

    const cleanTitle = title.trim().slice(0, 100);
    if (cleanTitle.length < 2) {
      setError('Please enter a title (at least 2 characters).');
      return;
    }

    const cleanDescription = description.trim().slice(0, 400);
    const cleanGroups =
      template === 'group-sort'
        ? groups.map((g) => g.trim().slice(0, 40)).filter(Boolean)
        : undefined;

    if (template === 'group-sort' && (!cleanGroups || cleanGroups.length < 2)) {
      setError('Group Sort requires at least 2 named categories.');
      return;
    }

    const normalizedItems: ActivityItem[] = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const prompt = it.prompt.trim().slice(0, 220);

      if (template === 'picture-flashcards') {
        const vocab = it.answer.trim().slice(0, 120);
        const imageUrl = (it.imageUrl || '').trim();
        if (!vocab && !imageUrl) continue;
        if (!vocab) {
          setError(`Card ${i + 1} needs a vocabulary word on Side 2.`);
          return;
        }
        if (!imageUrl) {
          setError(`Card ${i + 1} needs an image uploaded from your computer on Side 1.`);
          return;
        }
        normalizedItems.push({
          id: it.id,
          prompt: prompt || vocab,
          answer: vocab,
          imageUrl,
          ...(it.hint?.trim() ? { hint: it.hint.trim().slice(0, 180) } : {}),
        });
        continue;
      }

      if (!prompt) continue;

      if (template === 'group-sort') {
        const grp = (it.group && cleanGroups?.includes(it.group) ? it.group : cleanGroups?.[0]) || 'Group A';
        normalizedItems.push({
          id: it.id,
          prompt,
          answer: grp,
          group: grp,
        });
      } else if (template === 'true-false') {
        const isTrue = it.isTrue !== false;
        normalizedItems.push({
          id: it.id,
          prompt,
          answer: isTrue ? 'True' : 'False',
          isTrue,
          ...(it.hint?.trim() ? { hint: it.hint.trim().slice(0, 160) } : {}),
        });
      } else if (template === 'random-wheel') {
        normalizedItems.push({
          id: it.id,
          prompt,
          answer: it.answer.trim().slice(0, 180) || prompt,
        });
      } else if (template === 'anagram') {
        const word = it.answer.trim().replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 15);
        if (word.length < 2) {
          setError(`Item ${i + 1} needs a single-word answer (2–15 letters) for Anagram.`);
          return;
        }
        normalizedItems.push({
          id: it.id,
          prompt,
          answer: word,
          ...(it.hint?.trim() ? { hint: it.hint.trim().slice(0, 120) } : {}),
        });
      } else if (template === 'quiz') {
        const answer = it.answer.trim().slice(0, 140);
        if (!answer) {
          setError(`Question ${i + 1} needs a correct answer.`);
          return;
        }
        const distractors = (it.options || [])
          .map((o) => o.trim().slice(0, 140))
          .filter((o) => o && o !== answer);
        const options = Array.from(new Set([answer, ...distractors])).slice(0, 4);
        normalizedItems.push({
          id: it.id,
          prompt,
          answer,
          ...(options.length >= 2 ? { options } : {}),
          ...(it.hint?.trim() ? { hint: it.hint.trim().slice(0, 160) } : {}),
        });
      } else {
        const answer = it.answer.trim().slice(0, 220);
        if (!answer) {
          setError(`Item ${i + 1} needs both a prompt and a matching answer.`);
          return;
        }
        normalizedItems.push({
          id: it.id,
          prompt,
          answer,
          ...(it.hint?.trim() ? { hint: it.hint.trim().slice(0, 160) } : {}),
        });
      }
    }

    if (normalizedItems.length < 2) {
      setError('Please fill in at least 2 complete items before saving.');
      return;
    }

    if (template === 'picture-flashcards') {
      const approxBytes = JSON.stringify(normalizedItems).length;
      if (approxBytes > 880_000) {
        setError(
          'Total uploaded image size exceeds the cloud save limit (~880 KB). Try using fewer cards (up to ~18 photos) or removing extra cards.'
        );
        return;
      }
    }

    const cleanTags = tagsText
      .split(',')
      .map((t) => t.trim().toLowerCase().slice(0, 30))
      .filter(Boolean)
      .slice(0, 6);

    setSaving(true);
    try {
      await onSave({
        id: editingActivity?.id,
        title: cleanTitle,
        description: cleanDescription,
        subject,
        gradeLevel,
        template,
        theme,
        isPublic,
        tags: cleanTags,
        items: normalizedItems.slice(0, 30),
        groups: cleanGroups,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save activity. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (step === 'PICK_TEMPLATE') {
    return (
      <div className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onCancel}
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Pick a template to start
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          You can switch between compatible templates anytime after creating your activity.
        </p>

        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleChooseTemplate(tpl.id)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-all hover:border-[#2563EB] hover:shadow-sm"
            >
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-slate-100">
                <TemplateDiagramSvg template={tpl.id} />
              </div>
              <div className="p-4">
                <h2 className="text-base font-semibold text-slate-900 group-hover:text-[#2563EB]">
                  {tpl.name}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{tpl.shortDesc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const tplMeta = TEMPLATE_MAP[template];

  return (
    <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => (!source && !initialTemplate ? setStep('PICK_TEMPLATE') : onCancel())}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {!source && !initialTemplate ? 'Change Template' : 'Cancel'}
        </button>

        <button
          type="button"
          onClick={handleFillExample}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
          Load Example Items
        </button>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {editingActivity
            ? `Edit ${editingActivity.title}`
            : remixSource
            ? 'Edit Activity Copy'
            : `Create ${tplMeta.name}`}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{tplMeta.shortDesc}</p>
      </div>

      {!isSignedIn && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/70 px-5 py-4 text-sm text-slate-800">
          <span>Sign in with Google to save and publish your interactive activities to the cloud.</span>
          <button
            type="button"
            onClick={onRequireSignIn}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
          >
            Sign In with Google
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* General Settings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Activity Title *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`e.g., Grade 6 Fractions ${tplMeta.name}`}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Description / Instructions
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe what students will practice..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Subject</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectName)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Grade Level</label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value as GradeLevel)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
              >
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Default Theme</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as ThemeId)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
              >
                {(Object.keys(STAGE_THEMES) as ThemeId[]).map((tid) => (
                  <option key={tid} value={tid}>
                    {STAGE_THEMES[tid].name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Tags (comma-separated, up to 6)
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="e.g., vocabulary, science, review"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          {/* Public vs Private Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2.5 text-sm">
              {isPublic ? (
                <Globe className="h-4 w-4 text-emerald-600" />
              ) : (
                <Lock className="h-4 w-4 text-slate-500" />
              )}
              <span className="font-medium text-slate-900">
                {isPublic ? 'Public in Community' : 'Private (Only You)'}
              </span>
              <span className="text-xs text-slate-500">
                {isPublic
                  ? '— Other teachers and students can search and play this activity.'
                  : '— Visible only in your My Activities workspace.'}
              </span>
            </div>
            <div className="flex items-center rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  isPublic ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Public
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  !isPublic ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Private
              </button>
            </div>
          </div>
        </section>

        {/* Group Names Editor (Group Sort only) */}
        {template === 'group-sort' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Category Columns</h2>
                <p className="text-xs text-slate-500">Define 2 to 4 categories for sorting.</p>
              </div>
              {groups.length < 4 && (
                <button
                  type="button"
                  onClick={handleAddGroup}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Category
                </button>
              )}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {groups.map((grp, gIdx) => (
                <div key={gIdx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={grp}
                    maxLength={40}
                    onChange={(e) => handleRenameGroup(gIdx, e.target.value)}
                    placeholder={`Category ${gIdx + 1}`}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                  />
                  {groups.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setGroups((prev) => prev.filter((_, i) => i !== gIdx))}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Remove category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Content Items List */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Activity Content ({items.length} / 30 items)
              </h2>
              <p className="text-xs text-slate-500">Minimum 2 items required.</p>
            </div>
            <button
              type="button"
              disabled={items.length >= 30}
              onClick={() => setItems((prev) => [...prev, makeEmptyItem(template, groups[0])])}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </button>
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-nums text-xs font-semibold text-slate-500">
                    Item {idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={items.length <= 2}
                      onClick={() => removeItem(idx)}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                      title="Delete item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Template-Specific Row Fields */}
                {template === 'picture-flashcards' ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                    {/* Side 1: Upload Image from PC */}
                    <div className="sm:col-span-5">
                      <label className="block text-xs font-medium text-slate-600">
                        Side 1 · Image (Upload from PC) *
                      </label>
                      {item.imageUrl ? (
                        <div className="mt-1.5 relative overflow-hidden rounded-xl border border-slate-200 bg-white">
                          <img
                            src={item.imageUrl}
                            alt={item.answer || `Card ${idx + 1} preview`}
                            referrerPolicy="no-referrer"
                            className="aspect-[4/3] w-full object-cover"
                          />
                          <div className="flex items-center justify-between border-t border-slate-100 bg-white px-3 py-2 text-xs">
                            <label className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#0D9488] hover:underline">
                              <Upload className="h-3.5 w-3.5" />
                              Replace
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  try {
                                    setError(null);
                                    const dataUrl = await compressImageFile(file);
                                    updateItem(idx, { imageUrl: dataUrl });
                                  } catch (err) {
                                    setError(
                                      err instanceof Error
                                        ? err.message
                                        : 'Unable to process image.'
                                    );
                                  }
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => updateItem(idx, { imageUrl: '' })}
                              className="inline-flex items-center gap-1 text-slate-500 hover:text-red-600"
                            >
                              <X className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={async (e) => {
                            e.preventDefault();
                            const file = e.dataTransfer.files?.[0];
                            if (!file) return;
                            try {
                              setError(null);
                              const dataUrl = await compressImageFile(file);
                              updateItem(idx, { imageUrl: dataUrl });
                            } catch (err) {
                              setError(
                                err instanceof Error ? err.message : 'Unable to process image.'
                              );
                            }
                          }}
                          className="mt-1.5 flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white px-4 text-center transition-colors hover:border-[#0D9488] hover:bg-teal-50/40"
                        >
                          <ImageIcon className="h-7 w-7 text-slate-400" />
                          <span className="mt-2 text-xs font-semibold text-[#0D9488]">
                            Click to upload image from PC
                          </span>
                          <span className="mt-0.5 text-[11px] text-slate-400">
                            or drag & drop JPG, PNG, WebP
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              try {
                                setError(null);
                                const dataUrl = await compressImageFile(file);
                                updateItem(idx, { imageUrl: dataUrl });
                              } catch (err) {
                                setError(
                                  err instanceof Error ? err.message : 'Unable to process image.'
                                );
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>

                    {/* Side 2: Vocabulary Word + Optional Hint/Definition */}
                    <div className="flex flex-col justify-center space-y-3 sm:col-span-7">
                      <div>
                        <label className="block text-xs font-medium text-slate-600">
                          Side 2 · Vocabulary Word *
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={item.answer}
                          onChange={(e) =>
                            updateItem(idx, { answer: e.target.value, prompt: e.target.value })
                          }
                          placeholder="e.g., Photosynthesis, Volcano, Apple..."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-[#0D9488] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600">
                          Meaning, Pronunciation, or Example (Optional)
                        </label>
                        <textarea
                          rows={2}
                          maxLength={180}
                          value={item.hint || ''}
                          onChange={(e) => updateItem(idx, { hint: e.target.value })}
                          placeholder="e.g., Noun · /ˈæp.əl/ · A crisp red or green orchard fruit."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0D9488] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className={template === 'quiz' ? 'sm:col-span-2' : ''}>
                    <label className="block text-xs font-medium text-slate-600">
                      {template === 'quiz'
                        ? 'Question'
                        : template === 'anagram'
                        ? 'Clue / Definition'
                        : template === 'true-false'
                        ? 'Statement'
                        : template === 'random-wheel'
                        ? 'Wheel Slice Text'
                        : 'Prompt / Term'}
                    </label>
                    <input
                      type="text"
                      maxLength={220}
                      value={item.prompt}
                      onChange={(e) => updateItem(idx, { prompt: e.target.value })}
                      placeholder="Enter text..."
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>

                  {template === 'group-sort' ? (
                    <div>
                      <label className="block text-xs font-medium text-slate-600">
                        Correct Category
                      </label>
                      <select
                        value={item.group || groups[0]}
                        onChange={(e) =>
                          updateItem(idx, { group: e.target.value, answer: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                      >
                        {groups.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : template === 'true-false' ? (
                    <div>
                      <label className="block text-xs font-medium text-slate-600">
                        Correct Verdict
                      </label>
                      <div className="mt-1 flex gap-2">
                        <button
                          type="button"
                          onClick={() => updateItem(idx, { isTrue: true, answer: 'True' })}
                          className={`flex-1 rounded-lg border py-2 text-xs font-semibold ${
                            item.isTrue !== false
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white text-slate-700'
                          }`}
                        >
                          True
                        </button>
                        <button
                          type="button"
                          onClick={() => updateItem(idx, { isTrue: false, answer: 'False' })}
                          className={`flex-1 rounded-lg border py-2 text-xs font-semibold ${
                            item.isTrue === false
                              ? 'border-red-600 bg-red-600 text-white'
                              : 'border-slate-300 bg-white text-slate-700'
                          }`}
                        >
                          False
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-medium text-slate-600">
                        {template === 'anagram'
                          ? 'Target Word (letters only)'
                          : template === 'random-wheel'
                          ? 'Optional Answer Reveal'
                          : 'Correct Answer / Definition'}
                      </label>
                      <input
                        type="text"
                        maxLength={template === 'anagram' ? 15 : 220}
                        value={item.answer}
                        onChange={(e) => updateItem(idx, { answer: e.target.value })}
                        placeholder={template === 'anagram' ? 'e.g., OSMOSIS' : 'Enter answer...'}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>
                  )}

                  {template === 'quiz' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-600">
                        Wrong Options (comma-separated, optional)
                      </label>
                      <input
                        type="text"
                        value={(item.options || []).filter((o) => o && o !== item.answer).join(', ')}
                        onChange={(e) => {
                          const extras = e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean)
                            .slice(0, 3);
                          updateItem(idx, {
                            options: [item.answer, ...extras].filter(Boolean),
                          });
                        }}
                        placeholder="Leave blank to auto-pull from other answers"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>
                  )}
                </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#2563EB] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {saving ? 'Saving...' : editingActivity ? 'Save Changes' : 'Done & Play'}
          </button>
        </div>
      </form>
    </div>
  );
};
