import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { TemplateId } from '../types';
import { TEMPLATES } from '../types';
import { TemplateDiagramSvg } from './TemplateArtwork';

interface TemplatesDirectoryProps {
  onCreateWithTemplate: (template: TemplateId) => void;
}

export const TemplatesDirectory: React.FC<TemplatesDirectoryProps> = ({
  onCreateWithTemplate,
}) => {
  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Interactive Activity Templates
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
          Enter your lesson content once and switch effortlessly between compatible game templates. Choose a starting format below to build your next classroom activity.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((tpl) => (
          <div
            key={tpl.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:border-slate-300 hover:shadow-sm"
          >
            <div className="aspect-[3/2] w-full overflow-hidden border-b border-slate-100">
              <TemplateDiagramSvg template={tpl.id} />
            </div>
            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{tpl.name}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{tpl.shortDesc}</p>
                <p className="mt-2.5 text-xs text-slate-500">How to play: {tpl.howToPlay}</p>
              </div>
              <button
                type="button"
                onClick={() => onCreateWithTemplate(tpl.id)}
                className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
              >
                Create {tpl.name}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
