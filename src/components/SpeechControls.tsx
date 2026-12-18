import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Square } from 'lucide-react';
import { latexToSpeech, getEnUsVoice, stopSpeaking } from '../utils/speech';

interface ParagraphSpeechPlayerProps {
  paragraphs: string[];
  label: string;
  stopLabel: string;
  speechOverride?: string;
  onActiveIndexChange?: (idx: number | null) => void;
}

export const ParagraphSpeechPlayer: React.FC<ParagraphSpeechPlayerProps> = ({
  paragraphs,
  label,
  stopLabel,
  speechOverride,
  onActiveIndexChange,
}) => {
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<0.8 | 1 | 1.2>(1);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const cancelledRef = useRef(false);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      stopSpeaking();
    };
  }, []);

  const stop = () => {
    cancelledRef.current = true;
    stopSpeaking();
    setPlaying(false);
    setCurrentIdx(0);
    onActiveIndexChange?.(null);
  };

  const playFrom = (startIdx: number, chosenRate: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const items = speechOverride
      ? [speechOverride]
      : paragraphs.map((p) => latexToSpeech(p)).filter(Boolean);

    if (items.length === 0) return;
    cancelledRef.current = false;
    setPlaying(true);

    const speakNext = (idx: number) => {
      if (cancelledRef.current || idx >= items.length) {
        setPlaying(false);
        setCurrentIdx(0);
        onActiveIndexChange?.(null);
        return;
      }
      setCurrentIdx(idx);
      onActiveIndexChange?.(idx);
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(items[idx]);
      utter.lang = 'en-US';
      utter.rate = chosenRate;
      const v = getEnUsVoice();
      if (v) utter.voice = v;
      utter.onend = () => {
        if (!cancelledRef.current) speakNext(idx + 1);
      };
      utter.onerror = () => {
        if (!cancelledRef.current) {
          setPlaying(false);
          onActiveIndexChange?.(null);
        }
      };
      window.speechSynthesis.speak(utter);
    };

    speakNext(startIdx);
  };

  const handleToggle = () => {
    if (playing) {
      stop();
    } else {
      playFrom(0, rate);
    }
  };

  const total = speechOverride ? 1 : Math.max(1, paragraphs.filter((p) => p.trim()).length);
  const pct = playing ? Math.round(((currentIdx + 1) / total) * 100) : 0;

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={playing ? stopLabel : label}
        className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
          playing
            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60'
        }`}
      >
        {playing ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />}
        <span>{playing ? stopLabel : label}</span>
      </button>

      <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-0.5">
        {([0.8, 1, 1.2] as const).map((rVal) => (
          <button
            key={rVal}
            type="button"
            onClick={() => {
              setRate(rVal);
              if (playing) {
                playFrom(currentIdx, rVal);
              }
            }}
            aria-label={`Speed ${rVal}x`}
            className={`px-2 py-1 text-xs rounded-md font-mono-tabular transition-colors ${
              rate === rVal
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {rVal}×
          </button>
        ))}
      </div>

      {playing && (
        <div className="flex items-center gap-2 min-w-[90px]">
          <div className="w-20 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-600 dark:bg-sky-400 transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
            {currentIdx + 1}/{total}
          </span>
        </div>
      )}
    </div>
  );
};
