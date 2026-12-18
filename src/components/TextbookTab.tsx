import React, { useEffect, useMemo, useState } from 'react';
import { HelpCircle, Eye, LineChart, CheckSquare, Square, ExternalLink, MessageCircle } from 'lucide-react';
import { SGK_ITEMS, UI_STRINGS, type Level, type SgkItem } from '../data/lessonData';
import { RichText } from './MathText';
import { SgkPlotCard } from './SgkPlotCard';
import { ParagraphSpeechPlayer } from './SpeechControls';

interface TextbookTabProps {
  lang: 'vi' | 'en';
  onJumpToTheorySection: (sectionId: string) => void;
  onJumpToDomainTool: () => void;
  onAskTutorAboutItem: (item: SgkItem) => void;
}

const UNDERSTOOD_KEY = 'toan11-bai20-understood';

const KIND_LABELS: Record<SgkItem['kind'], { vi: string; en: string }> = {
  'khoi-dong': { vi: 'Khởi động', en: 'Opening' },
  hd: { vi: 'HĐ', en: 'Activity' },
  ch: { vi: 'Câu hỏi', en: 'Question' },
  vd: { vi: 'Ví dụ', en: 'Example' },
  lt: { vi: 'Luyện tập', en: 'Practice' },
  vdung: { vi: 'Vận dụng', en: 'Application' },
  mt: { vi: 'Máy tính', en: 'Calculator' },
  bt: { vi: 'Bài tập', en: 'Exercise' },
  eb: { vi: 'Em có biết', en: 'Did you know' },
};

export const TextbookTab: React.FC<TextbookTabProps> = ({
  lang,
  onJumpToTheorySection,
  onJumpToDomainTool,
  onAskTutorAboutItem,
}) => {
  const [pageFilter, setPageFilter] = useState<number | 'all'>('all');
  const [kindFilter, setKindFilter] = useState<SgkItem['kind'] | 'all'>('all');
  const [levelFilter, setLevelFilter] = useState<Level | 'all'>('all');

  const [hintCounts, setHintCounts] = useState<Record<string, number>>({});
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});
  const [openPlots, setOpenPlots] = useState<Record<string, boolean>>({});
  const [activeSolLine, setActiveSolLine] = useState<Record<string, number | null>>({});
  const [understoodMap, setUnderstoodMap] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(UNDERSTOOD_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const isTeacherMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('teacher') === '1';
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(UNDERSTOOD_KEY, JSON.stringify(understoodMap));
    } catch {
      // ignore storage errors
    }
  }, [understoodMap]);

  const filteredItems = useMemo(() => {
    return SGK_ITEMS.filter((it) => {
      if (pageFilter !== 'all' && it.page !== pageFilter) return false;
      if (kindFilter !== 'all' && it.kind !== kindFilter) return false;
      if (levelFilter !== 'all' && it.level !== levelFilter) return false;
      return true;
    });
  }, [pageFilter, kindFilter, levelFilter]);

  const pages = [16, 17, 18, 19];
  const understoodCount = SGK_ITEMS.filter((it) => understoodMap[it.id]).length;
  const progressPct = Math.round((understoodCount / SGK_ITEMS.length) * 100);

  const getLevelLabel = (lv: Level) => {
    if (lv === 'basic') return UI_STRINGS.level_basic[lang];
    if (lv === 'standard') return UI_STRINGS.level_standard[lang];
    return UI_STRINGS.level_advanced[lang];
  };

  const getLinkedAction = (item: SgkItem) => {
    if (item.id === 'mo-dau' || item.id === 'vdung1') {
      return {
        label: lang === 'vi' ? 'Mở thí nghiệm tăng trưởng' : 'Open growth experiment',
        onClick: () => onJumpToTheorySection('muc-0'),
      };
    }
    if (item.id === 'ch1') {
      return {
        label: lang === 'vi' ? 'Luyện nhận dạng hàm số mũ' : 'Practice exponential recognition',
        onClick: () => onJumpToTheorySection('muc-1'),
      };
    }
    if (item.id === 'ch2') {
      return {
        label: lang === 'vi' ? 'Luyện nhận dạng hàm số lôgarit' : 'Practice logarithmic recognition',
        onClick: () => onJumpToTheorySection('muc-2'),
      };
    }
    if (item.id === 'bt-6-17') {
      return {
        label: lang === 'vi' ? 'Mở công cụ tìm tập xác định' : 'Open Domain Finder',
        onClick: onJumpToDomainTool,
      };
    }
    if (item.id === 'bt-6-18' || item.id === 'bt-6-19') {
      return {
        label: lang === 'vi' ? 'Mở mô hình' : 'Open models',
        onClick: () => onJumpToTheorySection('muc-3'),
      };
    }
    return null;
  };

  // Group filtered items by page ascending (16 -> 17 -> 18 -> 19)
  const groupedByPage = useMemo(() => {
    const groups: Array<{ page: number; items: SgkItem[] }> = [];
    for (const p of pages) {
      const items = filteredItems.filter((it) => it.page === p);
      if (items.length > 0) groups.push({ page: p, items });
    }
    return groups;
  }, [filteredItems]);

  return (
    <div className="space-y-5">
      {/* Progress Bar */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-2">
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            {lang === 'vi' ? 'Tiến độ hoàn thành SGK' : 'Textbook completion progress'}
          </span>
          <span className="font-mono-tabular font-semibold text-sky-700 dark:text-sky-400">
            {understoodCount}/{SGK_ITEMS.length} ({progressPct}%)
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      {/* Filter Bar */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {UI_STRINGS.page[lang]}:
          </span>
          <button
            type="button"
            onClick={() => setPageFilter('all')}
            className={`px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-medium border ${
              pageFilter === 'all'
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            {lang === 'vi' ? 'Tất cả' : 'All'}
          </button>
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPageFilter(p)}
              className={`px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-mono-tabular font-medium border ${
                pageFilter === p
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'vi' ? 'Loại:' : 'Type:'}
          </span>
          {(['all', 'khoi-dong', 'hd', 'ch', 'vd', 'lt', 'vdung', 'bt'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-medium border ${
                kindFilter === k
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {k === 'all' ? (lang === 'vi' ? 'Tất cả' : 'All') : KIND_LABELS[k][lang]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'vi' ? 'Mức độ:' : 'Level:'}
          </span>
          {(['all', 'basic', 'standard', 'advanced'] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevelFilter(lv)}
              className={`px-2.5 py-1.5 min-h-[36px] rounded-lg text-xs font-medium border ${
                levelFilter === lv
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              {lv === 'all' ? (lang === 'vi' ? 'Tất cả' : 'All') : getLevelLabel(lv)}
            </button>
          ))}
        </div>
      </section>

      {groupedByPage.length === 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
          {lang === 'vi' ? 'Không có mục nào khớp bộ lọc.' : 'No textbook items match your filters.'}
        </div>
      )}

      {/* Items Grouped by Page */}
      {groupedByPage.map((grp) => (
        <div key={grp.page} className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              {UI_STRINGS.page[lang]} {grp.page}
            </h3>
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
          </div>

          {grp.items.map((item) => {
            const hintLines = item.hint[lang].split('\n').filter((l) => l.trim());
            const revealedHints = hintCounts[item.id] ?? 0;
            const solutionLines = item.solution[lang].split('\n').filter((l) => l.trim());
            const showSol = Boolean(openSolutions[item.id]);
            const showPlots = Boolean(openPlots[item.id]);
            const isDone = Boolean(understoodMap[item.id]);
            const linkedAction = getLinkedAction(item);
            const activeLine = activeSolLine[item.id] ?? null;

            return (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3.5"
              >
                {/* Header Metadata + Title */}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono-tabular">
                      {UI_STRINGS.page[lang]} {item.page}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{KIND_LABELS[item.kind][lang]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getLevelLabel(item.level)}</span>
                  </div>
                  <h4 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                    <RichText text={item.name[lang]} />
                  </h4>
                </div>

                {/* Problem */}
                <div className="text-sm sm:text-[15px] text-slate-800 dark:text-slate-200">
                  <RichText text={item.problem[lang]} />
                </div>

                {/* English Listen to problem */}
                {lang === 'en' && (
                  <div className="flex flex-wrap gap-2">
                    <ParagraphSpeechPlayer
                      paragraphs={item.problem.en.split('\n').filter(Boolean)}
                      label={UI_STRINGS.listenProblem[lang]}
                      stopLabel={UI_STRINGS.stop[lang]}
                    />
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={revealedHints >= hintLines.length}
                    onClick={() =>
                      setHintCounts((prev) => ({
                        ...prev,
                        [item.id]: Math.min(hintLines.length, (prev[item.id] ?? 0) + 1),
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs font-medium text-amber-800 dark:text-amber-200 disabled:opacity-45"
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span>
                      {revealedHints === 0 ? UI_STRINGS.hint[lang] : UI_STRINGS.nextHint[lang]} ({revealedHints}/{hintLines.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenSolutions((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg border text-xs font-medium transition-colors ${
                      showSol
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Eye className="w-4 h-4" />
                    <span>{UI_STRINGS.solution[lang]}</span>
                  </button>

                  {item.plots && item.plots.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setOpenPlots((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg border text-xs font-medium transition-colors ${
                        showPlots
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                      }`}
                    >
                      <LineChart className="w-4 h-4" />
                      <span>{lang === 'vi' ? 'Xem đồ thị' : 'View graph'}</span>
                    </button>
                  )}

                  {linkedAction && (
                    <button
                      type="button"
                      onClick={linkedAction.onClick}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-xs font-medium text-sky-800 dark:text-sky-200"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{linkedAction.label}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onAskTutorAboutItem(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>{lang === 'vi' ? 'Hỏi gia sư' : 'Ask tutor'}</span>
                  </button>
                </div>

                {/* Revealed Hints */}
                {revealedHints > 0 && (
                  <div className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 p-3 space-y-1.5 text-sm">
                    {hintLines.slice(0, revealedHints).map((line, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <span className="text-xs font-mono-tabular text-amber-700 dark:text-amber-400 font-semibold mt-1">
                          {idx + 1}.
                        </span>
                        <div className="flex-1 min-w-0">
                          <RichText text={line} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Full Solution */}
                {showSol && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/50 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {UI_STRINGS.solution[lang]}
                      </span>
                      {lang === 'en' && (
                        <ParagraphSpeechPlayer
                          paragraphs={solutionLines}
                          label={UI_STRINGS.listenSolution[lang]}
                          stopLabel={UI_STRINGS.stop[lang]}
                          onActiveIndexChange={(idx) =>
                            setActiveSolLine((prev) => ({ ...prev, [item.id]: idx }))
                          }
                        />
                      )}
                    </div>
                    <div className="space-y-1.5 text-sm">
                      {solutionLines.map((line, idx) => (
                        <div
                          key={idx}
                          className={`flex items-start gap-2 rounded-md px-2 py-1 transition-colors ${
                            activeLine === idx ? 'bg-sky-100/80 dark:bg-sky-900/40' : ''
                          }`}
                        >
                          <span className="text-xs font-mono-tabular text-slate-400 dark:text-slate-500 mt-1 select-none">
                            {idx + 1}.
                          </span>
                          <div className="flex-1 min-w-0 text-slate-800 dark:text-slate-200">
                            <RichText text={line} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Plots */}
                {showPlots && item.plots && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {item.plots.map((pl, pIdx) => (
                      <SgkPlotCard key={pIdx} plot={pl} lang={lang} />
                    ))}
                  </div>
                )}

                {/* Optional Teacher Note (only with ?teacher=1) */}
                {isTeacherMode && item.teacherNote && (
                  <div className="rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 px-3 py-2 text-xs text-slate-700 dark:text-slate-300">
                    <span className="font-semibold">Teacher note: </span>
                    {item.teacherNote}
                  </div>
                )}

                {/* Understood Checkbox */}
                <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setUnderstoodMap((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                    }
                    className={`inline-flex items-center gap-2 px-3 py-1.5 min-h-[40px] rounded-lg text-xs font-medium transition-colors ${
                      isDone
                        ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isDone ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                    <span>
                      {lang === 'vi' ? 'Tôi đã hiểu bài này' : 'I understood this'}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ))}
    </div>
  );
};
