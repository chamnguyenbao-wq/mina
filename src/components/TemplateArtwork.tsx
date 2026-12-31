import React, { useState } from 'react';
import type { TemplateId } from '../types';
import { TEMPLATE_MAP } from '../types';

interface TemplateThumbnailProps {
  template: TemplateId;
  thumbnailUrl?: string;
  title: string;
  compact?: boolean;
}

export const TemplateDiagramSvg: React.FC<{ template: TemplateId; className?: string }> = ({
  template,
  className = 'w-full h-full',
}) => {
  switch (template) {
    case 'quiz':
      return (
        <svg viewBox="0 0 240 160" fill="none" className={className} aria-hidden="true">
          <rect width="240" height="160" fill="#EFF6FF" />
          <rect x="24" y="20" width="192" height="36" rx="8" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
          <rect x="40" y="34" width="110" height="8" rx="4" fill="#1E3A8A" opacity="0.85" />
          <rect x="24" y="68" width="90" height="32" rx="7" fill="#2563EB" />
          <rect x="38" y="80" width="44" height="7" rx="3.5" fill="#FFFFFF" />
          <circle cx="98" cy="84" r="6" fill="#FFFFFF" opacity="0.9" />
          <rect x="126" y="68" width="90" height="32" rx="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="140" y="80" width="52" height="7" rx="3.5" fill="#64748B" />
          <rect x="24" y="110" width="90" height="32" rx="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="38" y="122" width="48" height="7" rx="3.5" fill="#64748B" />
          <rect x="126" y="110" width="90" height="32" rx="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="140" y="122" width="42" height="7" rx="3.5" fill="#64748B" />
        </svg>
      );
    case 'match-up':
      return (
        <svg viewBox="0 0 240 160" fill="none" className={className} aria-hidden="true">
          <rect width="240" height="160" fill="#ECFDF5" />
          <rect x="20" y="24" width="80" height="28" rx="6" fill="#FFFFFF" stroke="#6EE7B7" strokeWidth="1.5" />
          <rect x="20" y="66" width="80" height="28" rx="6" fill="#059669" />
          <rect x="20" y="108" width="80" height="28" rx="6" fill="#FFFFFF" stroke="#6EE7B7" strokeWidth="1.5" />
          <rect x="140" y="24" width="80" height="28" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="140" y="66" width="80" height="28" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="140" y="108" width="80" height="28" rx="6" fill="#059669" opacity="0.16" stroke="#059669" strokeWidth="1.5" />
          <path d="M100 38 C120 38, 120 80, 140 80" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M100 80 C120 80, 120 122, 140 122" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M100 122 C120 122, 120 38, 140 38" stroke="#94A3B8" strokeWidth="1.6" strokeDasharray="4 4" />
          <rect x="34" y="34" width="46" height="7" rx="3.5" fill="#065F46" />
          <rect x="34" y="76" width="52" height="7" rx="3.5" fill="#FFFFFF" />
          <rect x="34" y="118" width="40" height="7" rx="3.5" fill="#065F46" />
          <rect x="154" y="118" width="50" height="7" rx="3.5" fill="#065F46" />
        </svg>
      );
    case 'random-wheel':
      return (
        <svg viewBox="0 0 240 160" fill="none" className={className} aria-hidden="true">
          <rect width="240" height="160" fill="#FFFBEB" />
          <g transform="translate(120, 82)">
            <path d="M0 0 L0 -58 A58 58 0 0 1 50 -29 Z" fill="#2563EB" />
            <path d="M0 0 L50 -29 A58 58 0 0 1 50 29 Z" fill="#F59E0B" />
            <path d="M0 0 L50 29 A58 58 0 0 1 0 58 Z" fill="#10B981" />
            <path d="M0 0 L0 58 A58 58 0 0 1 -50 29 Z" fill="#EF4444" />
            <path d="M0 0 L-50 29 A58 58 0 0 1 -50 -29 Z" fill="#8B5CF6" />
            <path d="M0 0 L-50 -29 A58 58 0 0 1 0 -58 Z" fill="#0EA5E9" />
            <circle cx="0" cy="0" r="58" stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="0" cy="0" r="14" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
          </g>
          <polygon points="120,16 112,30 128,30" fill="#0F172A" />
        </svg>
      );
    case 'anagram':
      return (
        <svg viewBox="0 0 240 160" fill="none" className={className} aria-hidden="true">
          <rect width="240" height="160" fill="#F5F3FF" />
          <rect x="44" y="26" width="152" height="14" rx="5" fill="#DDD6FE" />
          {[
            { x: 24, ch: 'S', active: true },
            { x: 64, ch: 'C', active: true },
            { x: 104, ch: 'I', active: true },
            { x: 144, ch: 'E', active: false },
            { x: 184, ch: 'N', active: false },
          ].map((tile) => (
            <g key={tile.x}>
              <rect
                x={tile.x}
                y="62"
                width="32"
                height="40"
                rx="7"
                fill={tile.active ? '#7C3AED' : '#FFFFFF'}
                stroke={tile.active ? '#6D28D9' : '#C4B5FD'}
                strokeWidth="1.5"
              />
              <text
                x={tile.x + 16}
                y="88"
                textAnchor="middle"
                fill={tile.active ? '#FFFFFF' : '#5B21B6'}
                fontSize="16"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {tile.ch}
              </text>
            </g>
          ))}
          <rect x="60" y="120" width="120" height="12" rx="6" fill="#C4B5FD" opacity="0.6" />
        </svg>
      );
    case 'group-sort':
      return (
        <svg viewBox="0 0 240 160" fill="none" className={className} aria-hidden="true">
          <rect width="240" height="160" fill="#F0F9FF" />
          <rect x="18" y="22" width="62" height="116" rx="8" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
          <rect x="89" y="22" width="62" height="116" rx="8" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
          <rect x="160" y="22" width="62" height="116" rx="8" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
          <rect x="24" y="30" width="50" height="16" rx="4" fill="#0284C7" />
          <rect x="95" y="30" width="50" height="16" rx="4" fill="#059669" />
          <rect x="166" y="30" width="50" height="16" rx="4" fill="#D97706" />
          <rect x="26" y="56" width="46" height="18" rx="4" fill="#E0F2FE" />
          <rect x="26" y="80" width="46" height="18" rx="4" fill="#E0F2FE" />
          <rect x="97" y="56" width="46" height="18" rx="4" fill="#D1FAE5" />
          <rect x="168" y="56" width="46" height="18" rx="4" fill="#FEF3C7" />
          <rect x="168" y="80" width="46" height="18" rx="4" fill="#FEF3C7" />
        </svg>
      );
    case 'flashcards':
      return (
        <svg viewBox="0 0 240 160" fill="none" className={className} aria-hidden="true">
          <rect width="240" height="160" fill="#FDF2F8" />
          <rect x="52" y="22" width="136" height="92" rx="10" fill="#FBCFE8" transform="rotate(4 120 74)" />
          <rect x="44" y="28" width="152" height="100" rx="10" fill="#FFFFFF" stroke="#F472B6" strokeWidth="2" />
          <rect x="68" y="56" width="104" height="10" rx="5" fill="#9D174D" opacity="0.85" />
          <rect x="82" y="76" width="76" height="8" rx="4" fill="#F472B6" opacity="0.55" />
          <circle cx="176" cy="108" r="10" fill="#DB2777" />
          <path d="M172 108 L180 108 M177 104 L181 108 L177 112" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'picture-flashcards':
      return (
        <svg viewBox="0 0 240 160" fill="none" className={className} aria-hidden="true">
          <rect width="240" height="160" fill="#F0FDFA" />
          {/* Back vocabulary card */}
          <rect x="116" y="24" width="100" height="108" rx="10" fill="#FFFFFF" stroke="#99F6E4" strokeWidth="1.8" transform="rotate(4 166 78)" />
          <rect x="132" y="64" width="66" height="9" rx="4.5" fill="#0F766E" opacity="0.85" transform="rotate(4 166 78)" />
          <rect x="142" y="82" width="46" height="6" rx="3" fill="#5EEAD4" transform="rotate(4 166 78)" />
          {/* Front image card */}
          <rect x="24" y="24" width="114" height="108" rx="10" fill="#FFFFFF" stroke="#0D9488" strokeWidth="2" />
          <rect x="33" y="33" width="96" height="70" rx="6" fill="#CCFBF1" />
          <circle cx="56" cy="52" r="9" fill="#F59E0B" />
          <path d="M33 95 L62 66 L85 87 L102 72 L129 98 L129 103 L33 103 Z" fill="#0D9488" />
          <rect x="48" y="112" width="66" height="7" rx="3.5" fill="#134E4A" opacity="0.7" />
        </svg>
      );
    case 'true-false':
      return (
        <svg viewBox="0 0 240 160" fill="none" className={className} aria-hidden="true">
          <rect width="240" height="160" fill="#FFF7ED" />
          <rect x="28" y="22" width="184" height="44" rx="8" fill="#FFFFFF" stroke="#FED7AA" strokeWidth="1.5" />
          <rect x="46" y="40" width="148" height="8" rx="4" fill="#9A3412" opacity="0.8" />
          <rect x="28" y="82" width="84" height="52" rx="8" fill="#059669" />
          <path d="M60 108 L68 116 L82 100" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="128" y="82" width="84" height="52" rx="8" fill="#DC2626" />
          <path d="M161 99 L179 117 M179 99 L161 117" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
  }
};

export const ActivityThumbnail: React.FC<TemplateThumbnailProps> = ({
  template,
  thumbnailUrl,
  title,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = TEMPLATE_MAP[template];

  if (thumbnailUrl && !imgFailed) {
    return (
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <img
          src={thumbnailUrl}
          alt={`${title} — ${meta.name} activity`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-950/60 via-slate-950/20 to-transparent" />
        <span className="absolute bottom-2.5 left-3 text-xs font-semibold tracking-wide text-white">
          {meta.name}
        </span>
      </div>
    );
  }

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50">
      <TemplateDiagramSvg template={template} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
      <span
        className="absolute bottom-2.5 left-3 text-xs font-semibold"
        style={{ color: meta.accentHex }}
      >
        {meta.name}
      </span>
    </div>
  );
};
