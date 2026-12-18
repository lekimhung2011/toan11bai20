import React, { useMemo, useState } from 'react';
import { Check, X, RotateCcw } from 'lucide-react';
import { QUIZ, UI_STRINGS, type Lv } from '../data/lessonData';
import { RichText } from './MathText';
import { ParagraphSpeechPlayer } from './SpeechControls';

interface PracticeTabProps {
  lang: 'vi' | 'en';
}

function normalizeAnswerStr(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/−/g, '-');
}

function parseNumericAnswer(raw: string): number | null {
  const s = normalizeAnswerStr(raw);
  if (!s) return null;
  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length !== 2) return null;
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || Math.abs(den) < 1e-12) return null;
    return num / den;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function gradeTrueFalseCount(correctCount: number): number {
  if (correctCount === 1) return 0.1;
  if (correctCount === 2) return 0.25;
  if (correctCount === 3) return 0.5;
  if (correctCount === 4) return 1.0;
  return 0;
}

export const PracticeTab: React.FC<PracticeTabProps> = ({ lang }) => {
  // Part I state
  const [instantMode, setInstantMode] = useState(false);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [mcqGraded, setMcqGraded] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // Part II state: tfAnswers[qid][stmtIndex] = boolean
  const [tfAnswers, setTfAnswers] = useState<Record<string, Record<number, boolean>>>({});
  const [tfGraded, setTfGraded] = useState(false);

  // Part III state
  const [saInputs, setSaInputs] = useState<Record<string, string>>({});
  const [saChecked, setSaChecked] = useState<Record<string, boolean>>({});

  // Shuffle options deterministically per shuffleSeed while mapping correctIndex
  const shuffledMcq = useMemo(() => {
    return QUIZ.multipleChoice.map((q, qIdx) => {
      if (shuffleSeed === 0) {
        return {
          ...q,
          mappedOptions: q.options.map((opt, idx) => ({ opt, origIdx: idx })),
          mappedCorrectIndex: q.correctIndex,
        };
      }
      const indices = [0, 1, 2, 3];
      for (let i = 3; i > 0; i--) {
        const j = (shuffleSeed * 7 + qIdx * 3 + i * 5) % (i + 1);
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      return {
        ...q,
        mappedOptions: indices.map((origIdx) => ({ opt: q.options[origIdx], origIdx })),
        mappedCorrectIndex: indices.indexOf(q.correctIndex),
      };
    });
  }, [shuffleSeed]);

  const getLvLabel = (lv: Lv) => {
    if (lv === 'nb') return UI_STRINGS.lv_nb[lang];
    if (lv === 'th') return UI_STRINGS.lv_th[lang];
    return UI_STRINGS.lv_vd[lang];
  };

  // Scoring
  const part1Score = useMemo(() => {
    let correct = 0;
    for (const q of shuffledMcq) {
      const chosen = mcqAnswers[q.id];
      if (chosen !== undefined && chosen === q.mappedCorrectIndex) {
        correct++;
      }
    }
    return { correct, total: shuffledMcq.length, points: correct * 0.25, maxPoints: shuffledMcq.length * 0.25 };
  }, [shuffledMcq, mcqAnswers]);

  const part2Score = useMemo(() => {
    let pts = 0;
    const perItem = QUIZ.trueFalse.map((q) => {
      const ans = tfAnswers[q.id] ?? {};
      let right = 0;
      q.statements.forEach((st, idx) => {
        if (ans[idx] === st.isTrue) right++;
      });
      const p = gradeTrueFalseCount(right);
      pts += p;
      return { id: q.id, right, points: p };
    });
    return { perItem, points: pts, maxPoints: QUIZ.trueFalse.length * 1.0 };
  }, [tfAnswers]);

  const isSaCorrect = (id: string): boolean => {
    const q = QUIZ.shortAnswer.find((item) => item.id === id);
    if (!q) return false;
    const raw = saInputs[id] ?? '';
    const norm = normalizeAnswerStr(raw);
    if (!norm) return false;
    if (q.acceptedAnswers.some((acc) => normalizeAnswerStr(acc) === norm)) return true;
    const userNum = parseNumericAnswer(raw);
    const targetNum = parseNumericAnswer(q.answer);
    if (userNum !== null && targetNum !== null && Math.abs(userNum - targetNum) <= 0.01) {
      return true;
    }
    return false;
  };

  const part3Score = useMemo(() => {
    let correct = 0;
    for (const q of QUIZ.shortAnswer) {
      if (saChecked[q.id] && isSaCorrect(q.id)) correct++;
    }
    return { correct, total: QUIZ.shortAnswer.length, points: correct * 0.5, maxPoints: QUIZ.shortAnswer.length * 0.5 };
  }, [saInputs, saChecked]);

  const totalEarned = part1Score.points + part2Score.points + part3Score.points;
  const totalMax = part1Score.maxPoints + part2Score.maxPoints + part3Score.maxPoints;
  const scaled10 = totalMax > 0 ? (totalEarned / totalMax) * 10 : 0;

  const resetAll = () => {
    setMcqAnswers({});
    setMcqGraded(false);
    setTfAnswers({});
    setTfGraded(false);
    setSaInputs({});
    setSaChecked({});
    setShuffleSeed((s) => s + 1);
  };

  const fmtPt = (n: number) => (lang === 'vi' ? n.toFixed(2).replace(/\.00$/, '').replace('.', ',') : Number(n.toFixed(2)).toString());

  return (
    <div className="space-y-8">
      {/* PART I */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
            {UI_STRINGS.part1[lang]}
          </h2>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
            <input
              type="checkbox"
              checked={instantMode}
              onChange={(e) => setInstantMode(e.target.checked)}
              className="w-4 h-4 accent-sky-600"
            />
            <span>{lang === 'vi' ? 'Chọn là báo ngay' : 'Instant feedback'}</span>
          </label>
        </div>

        <div className="space-y-4">
          {shuffledMcq.map((q, qIdx) => {
            const chosen = mcqAnswers[q.id];
            const showResult = mcqGraded || (instantMode && chosen !== undefined);

            return (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {lang === 'vi' ? `Câu ${qIdx + 1}` : `Question ${qIdx + 1}`} · {getLvLabel(q.lv)} · 0,25 {lang === 'vi' ? 'điểm' : 'pts'}
                  </span>
                  {lang === 'en' && (
                    <ParagraphSpeechPlayer
                      paragraphs={[q.question.en, ...q.mappedOptions.map((o, i) => `${['A', 'B', 'C', 'D'][i]}: ${o.opt.en}`)]}
                      label={UI_STRINGS.listenProblem[lang]}
                      stopLabel={UI_STRINGS.stop[lang]}
                    />
                  )}
                </div>

                <div className="text-sm sm:text-[15px] font-medium text-slate-900 dark:text-slate-100">
                  <RichText text={q.question[lang]} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.mappedOptions.map((item, optIdx) => {
                    const letter = ['A', 'B', 'C', 'D'][optIdx];
                    const isSelected = chosen === optIdx;
                    const isCorrectOpt = optIdx === q.mappedCorrectIndex;

                    let styleClass =
                      'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';
                    if (showResult) {
                      if (isCorrectOpt) {
                        styleClass =
                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium';
                      } else if (isSelected) {
                        styleClass =
                          'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200';
                      }
                    } else if (isSelected) {
                      styleClass =
                        'border-sky-600 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-100 ring-1 ring-sky-600';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={mcqGraded}
                        onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[46px] rounded-lg border text-left text-sm transition-colors ${styleClass}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono-tabular font-semibold text-xs shrink-0">{letter}.</span>
                          <div className="min-w-0">
                            <RichText text={item.opt[lang]} />
                          </div>
                        </div>
                        {showResult && isCorrectOpt && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                        {showResult && isSelected && !isCorrectOpt && <X className="w-4 h-4 text-red-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {showResult && (
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          chosen === q.mappedCorrectIndex
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {chosen === q.mappedCorrectIndex ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>{UI_STRINGS.correct[lang]}</span>
                          </>
                        ) : (
                          <>
                            <X className="w-4 h-4" />
                            <span>{UI_STRINGS.wrong[lang]}</span>
                          </>
                        )}
                      </span>
                      {lang === 'en' && (
                        <ParagraphSpeechPlayer
                          paragraphs={[q.explanation.en]}
                          label={UI_STRINGS.listenSolution[lang]}
                          stopLabel={UI_STRINGS.stop[lang]}
                        />
                      )}
                    </div>
                    <RichText text={q.explanation[lang]} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMcqGraded(true)}
            className="px-4 py-2.5 min-h-[44px] rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors"
          >
            {UI_STRINGS.submit[lang]} ({UI_STRINGS.part1[lang]})
          </button>
          {mcqGraded && (
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {part1Score.correct}/{part1Score.total} → {fmtPt(part1Score.points)}/{fmtPt(part1Score.maxPoints)} {lang === 'vi' ? 'điểm' : 'pts'}
            </span>
          )}
        </div>
      </section>

      {/* PART II */}
      <section className="space-y-4">
        <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
          {UI_STRINGS.part2[lang]}
        </h2>

        <div className="space-y-4">
          {QUIZ.trueFalse.map((q, qIdx) => {
            const ans = tfAnswers[q.id] ?? {};
            const scoreEntry = part2Score.perItem.find((x) => x.id === q.id);

            return (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {lang === 'vi' ? `Câu ${qIdx + 1}` : `Question ${qIdx + 1}`} · {getLvLabel(q.lv)} · 1 {lang === 'vi' ? 'điểm' : 'pt'}
                  </span>
                  {lang === 'en' && (
                    <ParagraphSpeechPlayer
                      paragraphs={[q.stem.en, ...q.statements.map((s, i) => `${['a', 'b', 'c', 'd'][i]}: ${s.text.en}`)]}
                      label={UI_STRINGS.listenProblem[lang]}
                      stopLabel={UI_STRINGS.stop[lang]}
                    />
                  )}
                </div>

                <div className="text-sm sm:text-[15px] font-medium text-slate-900 dark:text-slate-100">
                  <RichText text={q.stem[lang]} />
                </div>

                <div className="space-y-2.5">
                  {q.statements.map((st, sIdx) => {
                    const letter = ['a', 'b', 'c', 'd'][sIdx];
                    const chosenVal = ans[sIdx];
                    const isRight = chosenVal === st.isTrue;

                    return (
                      <div
                        key={sIdx}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 space-y-2 bg-slate-50/50 dark:bg-slate-800/40"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-start gap-2 text-sm min-w-0">
                            <span className="font-mono-tabular font-semibold text-xs mt-1">{letter})</span>
                            <div className="min-w-0">
                              <RichText text={st.text[lang]} />
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {[true, false].map((val) => {
                              const label = val ? UI_STRINGS.true_[lang] : UI_STRINGS.false_[lang];
                              const active = chosenVal === val;
                              return (
                                <button
                                  key={String(val)}
                                  type="button"
                                  disabled={tfGraded}
                                  onClick={() =>
                                    setTfAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: { ...(prev[q.id] ?? {}), [sIdx]: val },
                                    }))
                                  }
                                  className={`px-3.5 py-2 min-h-[42px] rounded-lg text-xs font-medium border transition-colors ${
                                    active
                                      ? 'bg-sky-600 text-white border-sky-600'
                                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  {label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {tfGraded && (
                          <div
                            className={`rounded-md px-3 py-2 text-xs space-y-1.5 ${
                              isRight
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                                : 'bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                              <span className="inline-flex items-center gap-1">
                                {isRight ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                                <span>
                                  {isRight ? UI_STRINGS.correct[lang] : UI_STRINGS.wrong[lang]} (
                                  {st.isTrue ? UI_STRINGS.true_[lang] : UI_STRINGS.false_[lang]})
                                </span>
                              </span>
                              {lang === 'en' && (
                                <ParagraphSpeechPlayer
                                  paragraphs={[st.explanation.en]}
                                  label={UI_STRINGS.listenSolution[lang]}
                                  stopLabel={UI_STRINGS.stop[lang]}
                                />
                              )}
                            </div>
                            <RichText text={st.explanation[lang]} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {tfGraded && scoreEntry && (
                  <div className="text-sm font-semibold text-sky-700 dark:text-sky-400">
                    {lang === 'vi'
                      ? `Bạn đúng ${scoreEntry.right}/4 ý → ${fmtPt(scoreEntry.points)} điểm`
                      : `You got ${scoreEntry.right}/4 statements → ${fmtPt(scoreEntry.points)} pts`}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setTfGraded(true)}
          className="px-4 py-2.5 min-h-[44px] rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors"
        >
          {UI_STRINGS.submit[lang]} ({UI_STRINGS.part2[lang]})
        </button>
      </section>

      {/* PART III */}
      <section className="space-y-4">
        <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
          {UI_STRINGS.part3[lang]}
        </h2>

        <div className="space-y-4">
          {QUIZ.shortAnswer.map((q, qIdx) => {
            const checked = Boolean(saChecked[q.id]);
            const ok = checked ? isSaCorrect(q.id) : false;

            return (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {lang === 'vi' ? `Câu ${qIdx + 1}` : `Question ${qIdx + 1}`} · {getLvLabel(q.lv)} · 0,5 {lang === 'vi' ? 'điểm' : 'pts'}
                  </span>
                  {lang === 'en' && (
                    <ParagraphSpeechPlayer
                      paragraphs={[q.question.en]}
                      label={UI_STRINGS.listenProblem[lang]}
                      stopLabel={UI_STRINGS.stop[lang]}
                    />
                  )}
                </div>

                <div className="text-sm sm:text-[15px] font-medium text-slate-900 dark:text-slate-100">
                  <RichText text={q.question[lang]} />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={saInputs[q.id] ?? ''}
                    onChange={(e) => setSaInputs((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setSaChecked((prev) => ({ ...prev, [q.id]: true }));
                      }
                    }}
                    placeholder={UI_STRINGS.yourAnswer[lang]}
                    aria-label={UI_STRINGS.yourAnswer[lang]}
                    className="w-44 px-3 py-2 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-sm font-mono-tabular"
                  />
                  <button
                    type="button"
                    onClick={() => setSaChecked((prev) => ({ ...prev, [q.id]: true }))}
                    className="px-4 py-2 min-h-[44px] rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
                  >
                    {lang === 'vi' ? 'Kiểm tra' : 'Check'}
                  </button>
                  {checked && (
                    <button
                      type="button"
                      onClick={() => {
                        setSaInputs((prev) => ({ ...prev, [q.id]: '' }));
                        setSaChecked((prev) => ({ ...prev, [q.id]: false }));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{UI_STRINGS.retry[lang]}</span>
                    </button>
                  )}
                </div>

                {checked && (
                  <div
                    className={`rounded-lg border p-3 space-y-2 text-sm ${
                      ok
                        ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-red-200 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {ok ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                        <span>
                          {ok
                            ? UI_STRINGS.correct[lang]
                            : `${UI_STRINGS.wrong[lang]} — ${lang === 'vi' ? 'Đáp số:' : 'Answer:'} ${q.answer}`}
                        </span>
                      </span>
                      {lang === 'en' && (
                        <ParagraphSpeechPlayer
                          paragraphs={[q.explanation.en]}
                          label={UI_STRINGS.listenSolution[lang]}
                          stopLabel={UI_STRINGS.stop[lang]}
                        />
                      )}
                    </div>
                    <RichText text={q.explanation[lang]} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SUMMARY */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          {lang === 'vi' ? 'Tổng kết điểm luyện tập' : 'Practice Score Summary'}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">{lang === 'vi' ? 'Phần I' : 'Part I'}</div>
            <div className="text-base font-semibold font-mono-tabular mt-0.5">
              {fmtPt(part1Score.points)} / {fmtPt(part1Score.maxPoints)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">{lang === 'vi' ? 'Phần II' : 'Part II'}</div>
            <div className="text-base font-semibold font-mono-tabular mt-0.5">
              {fmtPt(part2Score.points)} / {fmtPt(part2Score.maxPoints)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">{lang === 'vi' ? 'Phần III' : 'Part III'}</div>
            <div className="text-base font-semibold font-mono-tabular mt-0.5">
              {fmtPt(part3Score.points)} / {fmtPt(part3Score.maxPoints)}
            </div>
          </div>
          <div className="rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 p-3">
            <div className="text-xs text-sky-700 dark:text-sky-300">{lang === 'vi' ? 'Quy về thang 10' : 'Scale of 10'}</div>
            <div className="text-lg font-bold font-mono-tabular text-sky-800 dark:text-sky-200 mt-0.5">
              {fmtPt(scaled10)} / 10
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{lang === 'vi' ? 'Làm lại toàn bộ' : 'Reset all'}</span>
        </button>
      </section>
    </div>
  );
};
