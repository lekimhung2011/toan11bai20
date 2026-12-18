import React, { useMemo, useRef, useState } from 'react';
import { X, Search, Volume2, Mic, Square, ChevronDown, ChevronRight, Check } from 'lucide-react';
import { FORMULA_READING, GLOSSARY, UI_STRINGS, type GlossaryEntry } from '../data/lessonData';
import { MathFormula } from './MathText';
import {
  evaluatePronunciation,
  isSpeechRecognitionSupported,
  normalizeIpa,
  recognizeOnce,
  speakEnglish,
  stopSpeaking,
  type PronunciationResult,
} from '../utils/speech';

interface GlossaryDrawerProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_PHRASES = [
  'Draw the graph of the function.',
  'Find the domain of the function.',
  'Complete the table of values.',
  'The function is increasing when the base is greater than one.',
  'The function is decreasing when the base is between zero and one.',
  'The graph passes through the point zero, one.',
  'The graph lies above the x-axis.',
  'Round the result to two decimal places.',
];

function stripAccents(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export const GlossaryDrawer: React.FC<GlossaryDrawerProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | GlossaryEntry['cat']>('all');
  const [rate, setRate] = useState<0.8 | 1.0>(1.0);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [listeningId, setListeningId] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [pronResults, setPronResults] = useState<Record<string, PronunciationResult>>({});
  const [expandedExamples, setExpandedExamples] = useState<Record<string, boolean>>({});
  const abortRef = useRef<(() => void) | null>(null);

  const speechSupported = useMemo(() => isSpeechRecognitionSupported(), []);

  const filteredTerms = useMemo(() => {
    const q = stripAccents(query.trim());
    return GLOSSARY.filter((entry) => {
      if (catFilter !== 'all' && entry.cat !== catFilter) return false;
      if (!q) return true;
      return (
        stripAccents(entry.term).includes(q) ||
        stripAccents(entry.vi).includes(q) ||
        stripAccents(entry.viRead).includes(q)
      );
    });
  }, [query, catFilter]);

  if (!open) return null;

  const handleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    speakEnglish(text, rate, () => setSpeakingId(null));
  };

  const handleCheckSpeech = (id: string, targetText: string) => {
    if (listeningId === id) {
      abortRef.current?.();
      setListeningId(null);
      return;
    }
    abortRef.current?.();
    setMicError(null);
    setListeningId(id);
    abortRef.current = recognizeOnce(
      (transcript) => {
        setListeningId(null);
        const result = evaluatePronunciation(targetText, transcript);
        setPronResults((prev) => ({ ...prev, [id]: result }));
      },
      (err) => {
        setListeningId(null);
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          setMicError(
            'Microphone access was denied. Please allow microphone permission in your browser settings to use "Read to check".'
          );
        } else if (err === 'no-speech') {
          setMicError('No speech was detected. Please tap the button and speak clearly.');
        } else {
          setMicError(`Speech recognition error (${err}). Please try again.`);
        }
      }
    );
  };

  const renderPronFeedback = (id: string, targetText: string) => {
    const res = pronResults[id];
    if (!res) return null;
    return (
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2.5 space-y-1.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            Score: <span className="font-mono-tabular">{res.score}%</span>
            {res.score >= 80 && (
              <span className="ml-2 inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400">
                <Check className="w-3.5 h-3.5" /> Great!
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={() => handleCheckSpeech(id, targetText)}
            className="text-sky-700 dark:text-sky-400 font-medium underline"
          >
            Try again
          </button>
        </div>
        <div className="text-slate-600 dark:text-slate-300" style={{ overflowWrap: 'anywhere' }}>
          You said: “{res.transcript}”
        </div>
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {res.words.map((w, idx) => (
            <span
              key={idx}
              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-medium ${
                w.matched
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
              }`}
            >
              <span>{w.word}</span>
              <span>{w.matched ? '✓' : '✗'}</span>
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]">
      <div className="w-full sm:max-w-2xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-700 flex flex-col shadow-xl">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
              {UI_STRINGS.glossary.en} ({GLOSSARY.length} terms)
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
              {([0.8, 1.0] as const).map((rVal) => (
                <button
                  key={rVal}
                  type="button"
                  onClick={() => setRate(rVal)}
                  className={`px-2 py-1 text-xs rounded-md font-mono-tabular ${
                    rate === rVal
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {rVal === 0.8 ? '0.8× Slow' : '1.0×'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                stopSpeaking();
                abortRef.current?.();
                onClose();
              }}
              aria-label="Close glossary"
              className="p-2 min-h-[42px] min-w-[42px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            >
              <X className="w-4 h-4 mx-auto" />
            </button>
          </div>
        </div>

        {/* Search + Filter */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/70 dark:bg-slate-900/50">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search English or Vietnamese (e.g. logarit, domain)..."
              className="w-full pl-9 pr-3 py-2 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['all', 'function', 'graph', 'models', 'tasks'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium border capitalize ${
                  catFilter === cat
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {!speechSupported && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
              {UI_STRINGS.speechUnsupported.en}
            </div>
          )}

          {micError && (
            <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-800 dark:text-red-200">
              {micError}
            </div>
          )}
        </div>

        {/* Scrollable Content (Single-column cards, NO tables!) */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* (b) Vocabulary Cards */}
          <section className="space-y-3">
            {filteredTerms.map((entry) => {
              const cardId = `term-${entry.term}`;
              const exId = `ex-${entry.term}`;
              const isExpanded = Boolean(expandedExamples[entry.term]);
              const isSpeaking = speakingId === cardId;
              const isListening = listeningId === cardId;

              return (
                <div
                  key={entry.term}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 space-y-2"
                >
                  {/* 1. English term (click to expand example) */}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedExamples((prev) => ({ ...prev, [entry.term]: !prev[entry.term] }))
                    }
                    className="w-full flex items-center justify-between gap-2 text-left"
                  >
                    <span
                      className="text-base sm:text-lg font-bold text-slate-900 dark:text-white"
                      style={{ overflowWrap: 'anywhere' }}
                    >
                      {entry.term}
                    </span>
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {/* 2. IPA */}
                  <div className="text-sm" style={{ overflowWrap: 'anywhere' }}>
                    <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">IPA:</span>
                    <span className="ipa text-sky-800 dark:text-sky-300" lang="en-fonipa">
                      {normalizeIpa(entry.ipa)}
                    </span>
                  </div>

                  {/* 3. Cách đọc bồi */}
                  <div className="text-sm" style={{ overflowWrap: 'anywhere' }}>
                    <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">Cách đọc bồi:</span>
                    <span className="text-slate-700 dark:text-slate-200">{entry.viRead}</span>
                  </div>

                  {/* 4. Tiếng Việt */}
                  <div className="text-sm" style={{ overflowWrap: 'anywhere' }}>
                    <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">Tiếng Việt:</span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">{entry.vi}</span>
                  </div>

                  {/* 5 & 6. Listen & Read to check (>= 44px buttons) */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSpeak(cardId, entry.term)}
                      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg border text-xs font-semibold transition-colors ${
                        isSpeaking
                          ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 text-amber-800 dark:text-amber-200'
                          : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200'
                      }`}
                    >
                      {isSpeaking ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                    </button>

                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => handleCheckSpeech(cardId, entry.term)}
                        className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg border text-xs font-semibold transition-colors ${
                          isListening
                            ? 'bg-red-50 dark:bg-red-950/50 border-red-300 text-red-700 dark:text-red-300'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <Mic className="w-4 h-4" />
                        <span>{isListening ? 'Listening...' : 'Read to check'}</span>
                      </button>
                    )}
                  </div>

                  {renderPronFeedback(cardId, entry.term)}

                  {/* Expanded example */}
                  {isExpanded && (
                    <div className="mt-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 space-y-2 text-xs">
                      <div className="text-slate-900 dark:text-slate-100 font-medium" style={{ overflowWrap: 'anywhere' }}>
                        {entry.example}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300" style={{ overflowWrap: 'anywhere' }}>
                        {entry.exampleVi}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSpeak(exId, entry.example)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-sky-700 dark:text-sky-400"
                      >
                        {speakingId === exId ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        <span>{speakingId === exId ? 'Stop' : 'Listen to example'}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          {/* (c) Reading formulas aloud */}
          <section className="space-y-3 pt-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Reading formulas aloud
            </h3>
            {FORMULA_READING.map((item, idx) => {
              const fid = `f-${idx}`;
              const isSpeaking = speakingId === fid;
              const isListening = listeningId === fid;

              return (
                <div
                  key={fid}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 space-y-2"
                >
                  <div className="text-slate-900 dark:text-slate-100">
                    <MathFormula tex={item.tex} display />
                  </div>
                  <div className="text-sm font-medium text-sky-800 dark:text-sky-300" style={{ overflowWrap: 'anywhere' }}>
                    {item.say}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400" style={{ overflowWrap: 'anywhere' }}>
                    {item.vi}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleSpeak(fid, item.say)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-xs font-semibold text-sky-800 dark:text-sky-200"
                    >
                      {isSpeaking ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                    </button>
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => handleCheckSpeech(fid, item.say)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                      >
                        <Mic className="w-4 h-4" />
                        <span>{isListening ? 'Listening...' : 'Read to check'}</span>
                      </button>
                    )}
                  </div>
                  {renderPronFeedback(fid, item.say)}
                </div>
              );
            })}
          </section>

          {/* (d) Quick phrases */}
          <section className="space-y-3 pt-2 pb-6">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Quick phrases
            </h3>
            {QUICK_PHRASES.map((phrase, idx) => {
              const pid = `qp-${idx}`;
              const isSpeaking = speakingId === pid;
              const isListening = listeningId === pid;
              return (
                <div
                  key={pid}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 space-y-2"
                >
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100" style={{ overflowWrap: 'anywhere' }}>
                    {phrase}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleSpeak(pid, phrase)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-xs font-semibold text-sky-800 dark:text-sky-200"
                    >
                      {isSpeaking ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                    </button>
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => handleCheckSpeech(pid, phrase)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
                      >
                        <Mic className="w-4 h-4" />
                        <span>{isListening ? 'Listening...' : 'Read to check'}</span>
                      </button>
                    )}
                  </div>
                  {renderPronFeedback(pid, phrase)}
                </div>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
};
