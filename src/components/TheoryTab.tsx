import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Lightbulb, AlertTriangle, BookOpen } from 'lucide-react';
import { FORMULA_SHEET, LESSON_META, THEORY_SECTIONS, UI_STRINGS } from '../data/lessonData';
import { RichText } from './MathText';
import { ParagraphSpeechPlayer } from './SpeechControls';
import { ExpFnCanvas, GrowthCanvas, LogFnCanvas, ModelsCanvas } from './TheoryCanvases';

interface TheoryTabProps {
  lang: 'vi' | 'en';
}

export const TheoryTab: React.FC<TheoryTabProps> = ({ lang }) => {
  const [introOpen, setIntroOpen] = useState(false);
  const [formulaOpen, setFormulaOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<number, boolean>>({ 0: true });
  const [speakingParagraphs, setSpeakingParagraphs] = useState<Record<string, number | null>>({});

  const toggleGroup = (idx: number) => {
    setOpenGroups((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const renderCanvas = (canvasType: string) => {
    switch (canvasType) {
      case 'growth':
        return <GrowthCanvas lang={lang} />;
      case 'exp-fn':
        return <ExpFnCanvas lang={lang} />;
      case 'log-fn':
        return <LogFnCanvas lang={lang} />;
      case 'models':
        return <ModelsCanvas lang={lang} />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Collapsible Lesson Overview */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => setIntroOpen((o) => !o)}
          className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left min-h-[48px] hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {LESSON_META.chapter[lang]} · {LESSON_META.book[lang]}
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
              {LESSON_META.title[lang]}
            </h2>
          </div>
          {introOpen ? (
            <ChevronDown className="w-5 h-5 text-slate-500 shrink-0" />
          ) : (
            <ChevronRight className="w-5 h-5 text-slate-500 shrink-0" />
          )}
        </button>

        {introOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3 text-sm">
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                {lang === 'vi' ? 'Thuật ngữ trọng tâm' : 'Key terms'}
              </div>
              <div className="text-slate-800 dark:text-slate-200">
                {LESSON_META.terms.map((t) => t[lang]).join(' · ')}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                {lang === 'vi' ? 'Kiến thức – Kĩ năng' : 'Learning objectives'}
              </div>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 dark:text-slate-300 leading-relaxed">
                {LESSON_META.skills.map((sk, idx) => (
                  <li key={idx}>
                    <RichText text={sk[lang]} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* Compact Collapsible Key Formulas */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => setFormulaOpen((o) => !o)}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left min-h-[48px] hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>{UI_STRINGS.formulaSheet[lang]}</span>
          </span>
          {formulaOpen ? (
            <ChevronDown className="w-5 h-5 text-slate-500 shrink-0" />
          ) : (
            <ChevronRight className="w-5 h-5 text-slate-500 shrink-0" />
          )}
        </button>

        {formulaOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            {FORMULA_SHEET.map((grp, gIdx) => (
              <div
                key={gIdx}
                className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(gIdx)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-slate-50 dark:bg-slate-800/60 text-left text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  <RichText text={grp.group[lang]} />
                  {openGroups[gIdx] ? (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>
                {openGroups[gIdx] && (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {grp.rows.map((row, rIdx) => (
                      <div key={rIdx} className="px-3 py-2.5 space-y-1 text-sm">
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          <RichText text={row.name[lang]} />
                        </div>
                        <div className="text-slate-900 dark:text-slate-100">
                          <RichText text={`$${row.tex[lang]}$`} />
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300">
                          <RichText text={row.note[lang]} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4 Theory Sections */}
      <div className="space-y-6">
        {THEORY_SECTIONS.map((sec) => {
          const sectionParagraphs = [
            sec.simple[lang],
            ...sec.theory.map((t) => t[lang]),
            sec.pitfall[lang],
          ];
          const activeParaIdx = speakingParagraphs[sec.id] ?? null;

          return (
            <article
              key={sec.id}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4"
            >
              {/* (1) Title + Page label */}
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
                  <RichText text={sec.title[lang]} />
                </h3>
                <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
                  {UI_STRINGS.page[lang]} {sec.pages}
                </span>
              </div>

              {lang === 'en' && (
                <div>
                  <ParagraphSpeechPlayer
                    paragraphs={sectionParagraphs}
                    label={UI_STRINGS.listen[lang]}
                    stopLabel={UI_STRINGS.stop[lang]}
                    onActiveIndexChange={(idx) =>
                      setSpeakingParagraphs((prev) => ({ ...prev, [sec.id]: idx }))
                    }
                  />
                </div>
              )}

              {/* (2) Quick Idea ("Hiểu nhanh") – soft blue */}
              <div
                className={`rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/80 dark:bg-sky-950/30 p-3.5 space-y-1 transition-colors ${
                  activeParaIdx === 0 ? 'ring-2 ring-sky-400' : ''
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-800 dark:text-sky-300">
                  <Lightbulb className="w-4 h-4 shrink-0" />
                  <span>{UI_STRINGS.simple[lang]}</span>
                </div>
                <div className="text-sm text-sky-950 dark:text-sky-100">
                  <RichText text={sec.simple[lang]} />
                </div>
              </div>

              {/* (3) Core Theory list */}
              <div className="space-y-2.5 text-sm sm:text-[15px] text-slate-800 dark:text-slate-200">
                {sec.theory.map((item, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg px-2 py-1 transition-colors ${
                      activeParaIdx === idx + 1 ? 'bg-sky-50 dark:bg-sky-950/40' : ''
                    }`}
                  >
                    <RichText text={item[lang]} />
                  </div>
                ))}
              </div>

              {/* (4) Watch Out ("Mẹo tránh bẫy") – warm amber */}
              <div
                className={`rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 p-3.5 space-y-1 transition-colors ${
                  activeParaIdx === sec.theory.length + 1 ? 'ring-2 ring-amber-400' : ''
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{UI_STRINGS.pitfall[lang]}</span>
                </div>
                <div className="text-sm text-amber-950 dark:text-amber-100">
                  <RichText text={sec.pitfall[lang]} />
                </div>
              </div>

              {/* (5) Interactive Canvas */}
              {renderCanvas(sec.canvas)}
            </article>
          );
        })}
      </div>
    </div>
  );
};
