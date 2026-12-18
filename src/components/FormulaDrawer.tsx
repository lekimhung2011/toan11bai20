import React, { useState } from 'react';
import { X, Copy, Check, Printer, Volume2, Square } from 'lucide-react';
import { FORMULA_SHEET, LESSON_META, UI_STRINGS } from '../data/lessonData';
import { MathFormula, RichText } from './MathText';
import { speakEnglish, stopSpeaking } from '../utils/speech';

interface FormulaDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: 'vi' | 'en';
}

export const FormulaDrawer: React.FC<FormulaDrawerProps> = ({ open, onClose, lang }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  if (!open) return null;

  const handleCopy = (id: string, tex: string) => {
    navigator.clipboard?.writeText(tex);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleSpeakName = (id: string, text: string) => {
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    speakEnglish(text, 1.0, () => setSpeakingId(null));
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="print-formula-sheet w-full sm:max-w-lg h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-700 flex flex-col shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white truncate">
              {UI_STRINGS.formulaSheet[lang]}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {LESSON_META.title[lang]}
            </p>
          </div>
          <div className="no-print flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <Printer className="w-4 h-4" />
              <span>{lang === 'vi' ? 'In / PDF' : 'Print / PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'vi' ? 'Đóng' : 'Close'}
              className="p-2 min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4 mx-auto" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {FORMULA_SHEET.map((grp, gIdx) => (
            <section
              key={gIdx}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 overflow-hidden"
            >
              <div className="px-3.5 py-2.5 bg-slate-100/80 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white">
                <RichText text={grp.group[lang]} />
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-700">
                {grp.rows.map((row, rIdx) => {
                  const rowKey = `${gIdx}-${rIdx}`;
                  const texVal = row.tex[lang];
                  const isLong = texVal.length > 38;

                  return (
                    <div key={rowKey} className="p-3.5 space-y-1.5 bg-white dark:bg-slate-900">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          <RichText text={row.name[lang]} />
                        </span>
                        <div className="no-print flex items-center gap-1.5 shrink-0">
                          {lang === 'en' && (
                            <button
                              type="button"
                              onClick={() => handleSpeakName(rowKey, row.name.en)}
                              aria-label={`Listen to ${row.name.en}`}
                              className="p-1.5 min-h-[34px] min-w-[34px] rounded-md border border-slate-200 dark:border-slate-700 text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40"
                            >
                              {speakingId === rowKey ? (
                                <Square className="w-3.5 h-3.5 mx-auto" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5 mx-auto" />
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopy(rowKey, texVal)}
                            aria-label={lang === 'vi' ? 'Sao chép LaTeX' : 'Copy LaTeX'}
                            className="inline-flex items-center gap-1 px-2 py-1 min-h-[34px] rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            {copiedId === rowKey ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedId === rowKey ? (lang === 'vi' ? 'Đã chép' : 'Copied') : 'LaTeX'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="text-slate-900 dark:text-slate-100">
                        <MathFormula tex={texVal} display={isLong} />
                      </div>

                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        <RichText text={row.note[lang]} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
