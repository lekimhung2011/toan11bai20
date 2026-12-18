import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Send,
  Copy,
  Check,
  Plus,
  Trash2,
  Edit2,
  Download,
  History,
  X,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { SGK_ITEMS, TUTOR_CONTEXT, type SgkItem } from '../data/lessonData';
import { RichText } from './MathText';

interface TutorTabProps {
  lang: 'vi' | 'en';
  pendingSgkItem: SgkItem | null;
  onClearPendingSgkItem: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
}

interface Conversation {
  id: string;
  title: string;
  dateStr: string;
  updatedAt: number;
  messages: ChatMessage[];
}

const STORAGE_KEY = 'toan11-bai20-tutor-history-v1';

const SYMBOL_BUTTONS: Array<{ label: string; insert: string }> = [
  { label: 'xⁿ', insert: '^{}' },
  { label: 'xₙ', insert: '_{}' },
  { label: 'a/b', insert: '\\dfrac{}{}' },
  { label: '√', insert: '\\sqrt{}' },
  { label: 'logₐ', insert: '\\log_{a} ' },
  { label: 'log', insert: '\\log ' },
  { label: 'ln', insert: '\\ln ' },
  { label: 'e', insert: 'e' },
  { label: 'α', insert: '\\alpha' },
  { label: '≈', insert: '\\approx ' },
  { label: '≥', insert: '\\ge ' },
  { label: '≤', insert: '\\le ' },
  { label: '≠', insert: '\\ne ' },
  { label: '⇔', insert: '\\iff ' },
  { label: '⇒', insert: '\\Rightarrow ' },
  { label: '∈', insert: '\\in ' },
  { label: 'ℝ', insert: '\\mathbb{R}' },
  { label: '∞', insert: '\\infty' },
  { label: 'lim', insert: '\\lim_{x \\to +\\infty} ' },
  { label: '| |', insert: '| |' },
  { label: '×', insert: '\\times ' },
  { label: '·', insert: '\\cdot ' },
  { label: '( )', insert: '(  )' },
  { label: '{ }', insert: '{ }' },
];

export function convertPlainMathToLatex(raw: string): string {
  // Split by existing $...$ or $$...$$ so we only convert plain segments
  const parts = raw.split(/(\$\$[\s\S]*?\$\$|\$[^$]+?\$)/g);
  return parts
    .map((part) => {
      if (part.startsWith('$')) return part;
      let s = part;
      // Convert explicit plain math patterns and wrap in $...$
      s = s.replace(/logb\(\s*([^,]+)\s*,\s*([^)]+)\s*\)/gi, (_, a, m) => `$\\log_{${a.trim()}} ${m.trim()}$`);
      s = s.replace(/\blog_([a-zA-Z0-9]+)\(([^)]+)\)/g, (_, a, m) => `$\\log_{${a}} ${m}$`);
      s = s.replace(/\bln\(([^)]+)\)/g, (_, x) => `$\\ln ${x}$`);
      s = s.replace(/\blog\(([^)]+)\)/g, (_, x) => `$\\log ${x}$`);
      s = s.replace(/\be\^\(([^)]+)\)/g, (_, exp) => `$e^{${exp.replace(/\*/g, '')}}$`);
      s = s.replace(/\b([a-zA-Z0-9]+)\^\(([^)]+)\)/g, (_, b, exp) => `$${b}^{${exp}}$`);
      s = s.replace(/([a-zA-Z0-9)])\s*>=\s*([a-zA-Z0-9(-]+)/g, (_, l, r) => `$${l} \\ge ${r}$`);
      s = s.replace(/([a-zA-Z0-9)])\s*<=\s*([a-zA-Z0-9(-]+)/g, (_, l, r) => `$${l} \\le ${r}$`);
      s = s.replace(/([a-zA-Z0-9)])\s*!=\s*([a-zA-Z0-9(-]+)/g, (_, l, r) => `$${l} \\ne ${r}$`);
      // Merge adjacent $...$ $...$? Not needed, KaTeX renders fine, or clean $$
      s = s.replace(/\$\s*\$/g, ' ');
      return s;
    })
    .join('');
}

export const TutorTab: React.FC<TutorTabProps> = ({
  lang,
  pendingSgkItem,
  onClearPendingSgkItem,
}) => {
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [activeId, setActiveId] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed: Conversation[] = saved ? JSON.parse(saved) : [];
      return parsed[0]?.id ?? null;
    } catch {
      return null;
    }
  });

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPayload, setLastFailedPayload] = useState<{
    text: string;
    revealFullSolution: boolean;
  } | null>(null);

  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [selectedSgkId, setSelectedSgkId] = useState<string>(SGK_ITEMS[0].id);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // ignore storage errors
    }
  }, [conversations]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, loading]);

  // Handle incoming SGK item from Tab 3
  useEffect(() => {
    if (pendingSgkItem) {
      const prompt =
        lang === 'vi'
          ? `Giúp mình làm "${pendingSgkItem.name.vi}": ${pendingSgkItem.problem.vi}`
          : `Help me solve "${pendingSgkItem.name.en}": ${pendingSgkItem.problem.en}`;
      setInput(prompt);
      onClearPendingSgkItem();
    }
  }, [pendingSgkItem, lang, onClearPendingSgkItem]);

  const createNewConversation = (firstTitle?: string): Conversation => {
    const now = Date.now();
    const conv: Conversation = {
      id: `conv-${now}-${Math.random().toString(36).slice(2, 6)}`,
      title: firstTitle
        ? firstTitle.replace(/\$+/g, '').slice(0, 42) + (firstTitle.length > 42 ? '…' : '')
        : lang === 'vi'
        ? 'Cuộc trò chuyện mới'
        : 'New conversation',
      dateStr: new Date(now).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US'),
      updatedAt: now,
      messages: [],
    };
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    return conv;
  };

  const sendMessage = async (rawText: string, revealFullSolution = false) => {
    const converted = convertPlainMathToLatex(rawText.trim());
    if (!converted || loading) return;

    setErrorMsg(null);
    setLastFailedPayload(null);

    let targetConv = activeConv;
    if (!targetConv) {
      targetConv = createNewConversation(converted);
    }
    const convId = targetConv.id;
    const prevMessages = targetConv.messages;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: converted,
      timestamp: Date.now(),
    };

    const autoTitle =
      prevMessages.length === 0
        ? converted.replace(/\$+/g, '').slice(0, 42) + (converted.length > 42 ? '…' : '')
        : targetConv.title;

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              title: autoTitle,
              updatedAt: Date.now(),
              messages: [...c.messages, userMsg],
            }
          : c
      )
    );
    if (!revealFullSolution) {
      setInput('');
    }
    setLoading(true);

    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: converted,
          history: prevMessages.map((m) => ({ role: m.role, text: m.text })),
          lang,
          revealFullSolution,
          scope: TUTOR_CONTEXT.scope[lang],
          outOfScopeNote: TUTOR_CONTEXT.outOfScopeNote[lang],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'Error contacting AI tutor.');
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        timestamp: Date.now(),
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, updatedAt: Date.now(), messages: [...c.messages, aiMsg] }
            : c
        )
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : lang === 'vi'
          ? 'Không thể kết nối gia sư AI. Kiểm tra mạng và thử lại.'
          : 'Unable to reach AI Tutor. Check your connection and retry.';
      setErrorMsg(msg);
      setLastFailedPayload({ text: converted, revealFullSolution });
    } finally {
      setLoading(false);
    }
  };

  const insertSymbol = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setInput((prev) => prev + snippet);
      return;
    }
    const start = el.selectionStart ?? input.length;
    const end = el.selectionEnd ?? input.length;
    // Wrap in $...$ if cursor is not already inside $...$
    const before = input.slice(0, start);
    const dollarCount = (before.match(/(?<!\\)\$/g) ?? []).length;
    const insideDollar = dollarCount % 2 === 1;
    const toInsert = insideDollar ? snippet : `$${snippet}$`;
    const next = before + toInsert + input.slice(end);
    setInput(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + toInsert.length - (insideDollar ? 0 : 1);
      el.setSelectionRange(pos, pos);
    });
  };

  const exportConversationTxt = (conv: Conversation) => {
    const lines = [
      `${conv.title} (${conv.dateStr})`,
      '====================================',
      ...conv.messages.map(
        (m) => `[${m.role === 'user' ? (lang === 'vi' ? 'Học sinh' : 'Student') : (lang === 'vi' ? 'Gia sư' : 'Tutor')}]\n${m.text}\n`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${conv.title.replace(/[^\w\d-]+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const quickChips =
    lang === 'vi'
      ? [
          'Hàm số mũ là gì?',
          'Khi nào hàm số mũ đồng biến?',
          'Cách tìm tập xác định của hàm lôgarit',
          'Cách vẽ đồ thị y = log_a x',
          'Giúp mình làm bài 6.17',
        ]
      : [
          'What is an exponential function?',
          'When is an exponential function increasing?',
          'How do I find the domain of a log function?',
          'How to draw the graph of y = log_a x?',
          'Help me with Exercise 6.17',
        ];

  const hasPreviewMath = input.includes('$') || /logb\(|log_|ln\(|log\(|\^\(|>=|<=|!=/.test(input);
  const previewText = useMemo(() => convertPlainMathToLatex(input), [input]);

  const historySidebarContent = (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            createNewConversation();
            setHistoryDrawerOpen(false);
          }}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[42px] rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'vi' ? 'Cuộc trò chuyện mới' : 'New chat'}</span>
        </button>
        {historyDrawerOpen && (
          <button
            type="button"
            onClick={() => setHistoryDrawerOpen(false)}
            className="p-2 min-h-[42px] min-w-[42px] rounded-lg border border-slate-200 dark:border-slate-700 md:hidden"
            aria-label="Close history"
          >
            <X className="w-4 h-4 mx-auto" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {conversations.length === 0 && (
          <div className="text-xs text-slate-500 dark:text-slate-400 p-3 text-center">
            {lang === 'vi' ? 'Chưa có lịch sử trò chuyện.' : 'No saved chats yet.'}
          </div>
        )}
        {conversations.map((conv) => {
          const isActive = conv.id === activeId;
          return (
            <div
              key={conv.id}
              className={`rounded-lg border p-2.5 text-xs transition-colors ${
                isActive
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              {renamingId === conv.id ? (
                <div className="flex gap-1">
                  <input
                    type="text"
                    value={renameText}
                    onChange={(e) => setRenameText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setConversations((prev) =>
                          prev.map((c) => (c.id === conv.id ? { ...c, title: renameText || c.title } : c))
                        );
                        setRenamingId(null);
                      }
                    }}
                    className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setConversations((prev) =>
                        prev.map((c) => (c.id === conv.id ? { ...c, title: renameText || c.title } : c))
                      );
                      setRenamingId(null);
                    }}
                    className="px-2 py-1 rounded bg-sky-600 text-white"
                  >
                    OK
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(conv.id);
                      setHistoryDrawerOpen(false);
                    }}
                    className="w-full text-left font-medium text-slate-900 dark:text-slate-100 line-clamp-2"
                  >
                    {conv.title}
                  </button>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{conv.dateStr}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(conv.id);
                          setRenameText(conv.title);
                        }}
                        aria-label={lang === 'vi' ? 'Đổi tên' : 'Rename'}
                        className="p-1 hover:text-sky-600"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => exportConversationTxt(conv)}
                        aria-label={lang === 'vi' ? 'Xuất .txt' : 'Export .txt'}
                        className="p-1 hover:text-sky-600"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const remaining = conversations.filter((c) => c.id !== conv.id);
                          setConversations(remaining);
                          if (activeId === conv.id) setActiveId(remaining[0]?.id ?? null);
                        }}
                        aria-label={lang === 'vi' ? 'Xoá' : 'Delete'}
                        className="p-1 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {conversations.length > 0 && (
        <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2">
          {!confirmClearAll ? (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="w-full px-3 py-2 min-h-[38px] rounded-lg border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              {lang === 'vi' ? 'Xoá tất cả lịch sử' : 'Clear all history'}
            </button>
          ) : (
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setConversations([]);
                  setActiveId(null);
                  setConfirmClearAll(false);
                }}
                className="flex-1 px-2 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold"
              >
                {lang === 'vi' ? 'Xác nhận xoá' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="flex-1 px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
              >
                {lang === 'vi' ? 'Huỷ' : 'Cancel'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[600px]">
      {/* Desktop History Sidebar */}
      <aside className="hidden md:flex md:col-span-4 lg:col-span-3 flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden max-h-[76vh]">
        {historySidebarContent}
      </aside>

      {/* Mobile History Drawer */}
      {historyDrawerOpen && (
        <div className="fixed inset-0 z-50 flex bg-slate-900/40 md:hidden">
          <div className="w-80 max-w-[85vw] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700">
            {historySidebarContent}
          </div>
          <div className="flex-1" onClick={() => setHistoryDrawerOpen(false)} />
        </div>
      )}

      {/* Main Chat Panel */}
      <div className="md:col-span-8 lg:col-span-9 flex flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden max-h-[78vh]">
        {/* Top toolbar */}
        <div className="px-3 sm:px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHistoryDrawerOpen(true)}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
            >
              <History className="w-4 h-4" />
              <span>{lang === 'vi' ? 'Lịch sử' : 'History'}</span>
            </button>
            <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {lang === 'vi' ? 'Gia sư AI Toán 11 (gợi mở từng bước)' : 'Grade 11 AI Math Tutor (step-by-step)'}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeConv && (
              <button
                type="button"
                onClick={() => exportConversationTxt(activeConv)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === 'vi' ? 'Xuất .txt' : 'Export .txt'}</span>
              </button>
            )}
          </div>
        </div>

        {/* SGK Problem Picker */}
        <div className="px-3 sm:px-4 py-2 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900">
          <select
            value={selectedSgkId}
            onChange={(e) => setSelectedSgkId(e.target.value)}
            aria-label={lang === 'vi' ? 'Chọn bài SGK' : 'Choose textbook item'}
            className="flex-1 min-w-[180px] px-2.5 py-1.5 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
          >
            {SGK_ITEMS.map((it) => (
              <option key={it.id} value={it.id}>
                {lang === 'vi' ? `Tr.${it.page}` : `p.${it.page}`} — {it.name[lang].replace(/\$/g, '')}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              const item = SGK_ITEMS.find((i) => i.id === selectedSgkId);
              if (item) {
                const msg =
                  lang === 'vi'
                    ? `Giúp mình làm "${item.name.vi}": ${item.problem.vi}`
                    : `Help me solve "${item.name.en}": ${item.problem.en}`;
                sendMessage(msg, false);
              }
            }}
            className="px-3 py-1.5 min-h-[38px] rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs font-medium text-sky-800 dark:text-sky-200 whitespace-nowrap"
          >
            {lang === 'vi' ? 'Hỏi gia sư về bài này' : 'Ask tutor about this'}
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {(!activeConv || activeConv.messages.length === 0) && (
            <div className="space-y-4 py-4">
              <div className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {lang === 'vi'
                  ? 'Chào bạn! Mình là gia sư Toán 11 (Bài 20: Hàm số mũ và hàm số lôgarit). Hãy chọn một câu hỏi gợi ý bên dưới hoặc nhập bài toán bạn đang thắc mắc — mình sẽ gợi mở từng bước cùng bạn.'
                  : 'Hello! I am your Grade 11 Math Tutor (Lesson 20: Exponential and Logarithmic Functions). Pick a prompt below or type your question—I will guide you step by step.'}
              </div>
              <div className="flex flex-wrap gap-2">
                {quickChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => sendMessage(chip, false)}
                    className="px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:border-sky-300 text-left"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeConv?.messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[90%] sm:max-w-[82%] rounded-xl px-3.5 py-2.5 text-sm space-y-2 ${
                  msg.role === 'user'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                }`}
              >
                <div className={msg.role === 'user' ? 'text-white' : ''}>
                  <RichText text={msg.text} />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(msg.text);
                      setCopiedMsgId(msg.id);
                      setTimeout(() => setCopiedMsgId(null), 1500);
                    }}
                    aria-label={lang === 'vi' ? 'Sao chép tin nhắn' : 'Copy message'}
                    className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded ${
                      msg.role === 'user'
                        ? 'text-sky-100 hover:bg-sky-700'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                    }`}
                  >
                    {copiedMsgId === msg.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedMsgId === msg.id ? (lang === 'vi' ? 'Đã chép' : 'Copied') : (lang === 'vi' ? 'Chép' : 'Copy')}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                {lang === 'vi' ? 'Gia sư đang soạn gợi ý...' : 'Tutor is typing...'}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-800 dark:text-red-200 flex flex-wrap items-center justify-between gap-2">
              <span>{errorMsg}</span>
              {lastFailedPayload && (
                <button
                  type="button"
                  onClick={() =>
                    sendMessage(lastFailedPayload.text, lastFailedPayload.revealFullSolution)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-red-600 text-white font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'vi' ? 'Thử lại' : 'Retry'}</span>
                </button>
              )}
            </div>
          )}

          {activeConv && activeConv.messages.length >= 2 && !loading && (
            <div className="flex justify-start">
              <button
                type="button"
                onClick={() =>
                  sendMessage(
                    lang === 'vi'
                      ? 'Cho mình xem lời giải đầy đủ từng bước nhé.'
                      : 'Please show me the full step-by-step solution.',
                    true
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-medium text-emerald-800 dark:text-emerald-200"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{lang === 'vi' ? 'Cho mình xem lời giải' : 'Show full solution'}</span>
              </button>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Composer with Symbol Bar + Live KaTeX Preview */}
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 p-3 space-y-2">
          {/* Symbol toolbar */}
          <div className="flex flex-wrap gap-1">
            {SYMBOL_BUTTONS.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => insertSymbol(btn.insert)}
                className="px-2 py-1 min-h-[32px] min-w-[32px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono-tabular text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-950/40"
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Live KaTeX preview */}
          {input.trim() && hasPreviewMath && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs">
              <div className="text-[11px] text-slate-400 mb-0.5">
                {lang === 'vi' ? 'Xem trước công thức:' : 'Formula preview:'}
              </div>
              <RichText text={previewText} />
            </div>
          )}

          <div className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input, false);
                }
              }}
              placeholder={
                lang === 'vi'
                  ? 'Nhập câu hỏi hoặc công thức (VD: logb(2, 8), ln(x), e^(t*r), $y = 2^x$)...'
                  : 'Type your question or math (e.g. logb(2, 8), ln(x), e^(t*r), $y = 2^x$)...'
              }
              className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 resize-none focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="button"
              disabled={!input.trim() || loading}
              onClick={() => sendMessage(input, false)}
              aria-label={lang === 'vi' ? 'Gửi' : 'Send'}
              className="px-4 py-2.5 min-h-[44px] rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-45 shrink-0 inline-flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{lang === 'vi' ? 'Gửi' : 'Send'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
