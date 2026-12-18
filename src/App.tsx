import React, { useEffect, useState } from 'react';
import { BookOpen, Globe, Moon, Sun, BookMarked } from 'lucide-react';
import { LESSON_META, UI_STRINGS, type SgkItem } from './data/lessonData';
import { TheoryTab } from './components/TheoryTab';
import { LabTab, type LabToolId } from './components/LabTab';
import { TextbookTab } from './components/TextbookTab';
import { PracticeTab } from './components/PracticeTab';
import { TutorTab } from './components/TutorTab';
import { FormulaDrawer } from './components/FormulaDrawer';
import { GlossaryDrawer } from './components/GlossaryDrawer';
import { runLatexToSpeechTestsInConsole } from './utils/speech';

type TabId = 'theory' | 'lab' | 'textbook' | 'practice' | 'tutor';

const LANG_KEY = 'toan11-bai20-lang';
const THEME_KEY = 'toan11-bai20-theme';
const FONT_SIZE_KEY = 'toan11-bai20-fontsize';

export default function App() {
  const [lang, setLang] = useState<'vi' | 'en'>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'en' ? 'en' : 'vi';
    } catch {
      return 'vi';
    }
  });

  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(FONT_SIZE_KEY));
      return saved >= 14 && saved <= 20 ? saved : 16;
    } catch {
      return 16;
    }
  });

  const [activeTab, setActiveTab] = useState<TabId>('theory');
  const [formulaDrawerOpen, setFormulaDrawerOpen] = useState(false);
  const [glossaryDrawerOpen, setGlossaryDrawerOpen] = useState(false);
  const [labFocusTool, setLabFocusTool] = useState<LabToolId | null>(null);
  const [pendingSgkItem, setPendingSgkItem] = useState<SgkItem | null>(null);

  useEffect(() => {
    runLatexToSpeechTestsInConsole();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang;
    if (lang === 'vi') setGlossaryDrawerOpen(false);
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem(FONT_SIZE_KEY, String(fontSize));
    } catch {
      // ignore
    }
    document.documentElement.style.setProperty('--app-font-size', `${fontSize}px`);
  }, [fontSize]);

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: 'theory', label: UI_STRINGS.tab1[lang] },
    { id: 'lab', label: UI_STRINGS.tab2[lang] },
    { id: 'textbook', label: UI_STRINGS.tab3[lang] },
    { id: 'practice', label: UI_STRINGS.tab4[lang] },
    { id: 'tutor', label: UI_STRINGS.tab5[lang] },
  ];

  const handleJumpToTheorySection = (sectionId: string) => {
    setActiveTab('theory');
    requestAnimationFrame(() => {
      const idx = sectionId.replace('muc-', '');
      const headings = document.querySelectorAll('article h3');
      const target = headings[Number(idx)];
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleJumpToDomainTool = () => {
    setLabFocusTool('domain');
    setActiveTab('lab');
  };

  const handleAskTutorAboutItem = (item: SgkItem) => {
    setPendingSgkItem(item);
    setActiveTab('tutor');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-900 dark:text-slate-100">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-3">
          <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {LESSON_META.title[lang]}
          </h1>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* VI | EN toggle */}
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'vi' ? 'en' : 'vi'))}
              aria-label={lang === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>{lang === 'vi' ? 'VI | EN' : 'EN | VI'}</span>
            </button>

            {/* Formula Sheet Drawer Button */}
            <button
              type="button"
              onClick={() => setFormulaDrawerOpen(true)}
              aria-label={UI_STRINGS.formulaSheet[lang]}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-xs font-semibold text-sky-800 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-900/50 whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{UI_STRINGS.formulaSheet[lang]}</span>
            </button>

            {/* Glossary Button (English mode only) */}
            {lang === 'en' && (
              <button
                type="button"
                onClick={() => setGlossaryDrawerOpen(true)}
                aria-label={UI_STRINGS.glossary.en}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 whitespace-nowrap shrink-0"
              >
                <BookMarked className="w-3.5 h-3.5" />
                <span>Glossary</span>
              </button>
            )}

            {/* Font size A- / A+ */}
            <div className="hidden xs:inline-flex sm:inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.max(14, s - 1))}
                aria-label={lang === 'vi' ? 'Giảm cỡ chữ' : 'Decrease font size'}
                className="px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.min(20, s + 1))}
                aria-label={lang === 'vi' ? 'Tăng cỡ chữ' : 'Increase font size'}
                className="px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                A+
              </button>
            </div>

            {/* Light / Dark mode */}
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label={dark ? 'Light mode' : 'Dark mode'}
              className="p-2 min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              {dark ? <Sun className="w-4 h-4 mx-auto" /> : <Moon className="w-4 h-4 mx-auto" />}
            </button>
          </div>
        </div>

        {/* 5 Main Tabs (scrollable horizontally on narrow phones) */}
        <nav
          aria-label="Main sections"
          className="max-w-6xl mx-auto px-3 sm:px-6 flex items-center gap-1 overflow-x-auto border-t border-slate-100 dark:border-slate-800/80"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 min-h-[42px] text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  active
                    ? 'border-sky-600 text-sky-700 dark:text-sky-400 font-semibold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-7">
        {activeTab === 'theory' && <TheoryTab lang={lang} />}
        {activeTab === 'lab' && <LabTab lang={lang} focusTool={labFocusTool} />}
        {activeTab === 'textbook' && (
          <TextbookTab
            lang={lang}
            onJumpToTheorySection={handleJumpToTheorySection}
            onJumpToDomainTool={handleJumpToDomainTool}
            onAskTutorAboutItem={handleAskTutorAboutItem}
          />
        )}
        {activeTab === 'practice' && <PracticeTab lang={lang} />}
        {activeTab === 'tutor' && (
          <TutorTab
            lang={lang}
            pendingSgkItem={pendingSgkItem}
            onClearPendingSgkItem={() => setPendingSgkItem(null)}
          />
        )}
      </main>

      {/* Slide-over Drawers */}
      <FormulaDrawer
        open={formulaDrawerOpen}
        onClose={() => setFormulaDrawerOpen(false)}
        lang={lang}
      />
      {lang === 'en' && (
        <GlossaryDrawer
          open={glossaryDrawerOpen}
          onClose={() => setGlossaryDrawerOpen(false)}
        />
      )}
    </div>
  );
}
