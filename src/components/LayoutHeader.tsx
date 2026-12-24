import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import type { AppScreen } from '../types/study.ts';

interface LayoutHeaderProps {
  currentScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  hasLesson: boolean;
  hasQuizResults: boolean;
  hasRevision: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
}

interface NavItem {
  id: AppScreen;
  label: string;
  enabled: boolean;
}

export function LayoutHeader({
  currentScreen,
  onNavigate,
  hasLesson,
  hasQuizResults,
  hasRevision,
  isDark,
  onToggleTheme,
}: LayoutHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: NavItem[] = [
    { id: 'home', label: 'Home', enabled: true },
    { id: 'upload', label: 'Import', enabled: true },
    { id: 'summary', label: 'Summary', enabled: hasLesson },
    { id: 'quiz-config', label: 'Quiz', enabled: hasLesson },
    { id: 'revision', label: 'Revision', enabled: hasRevision || hasQuizResults },
  ];

  const isActive = (id: AppScreen) => {
    if (id === 'quiz-config') {
      return currentScreen === 'quiz-config' || currentScreen === 'quiz' || currentScreen === 'results';
    }
    return currentScreen === id;
  };

  const handleSelect = (item: NavItem) => {
    if (!item.enabled) return;
    setMobileMenuOpen(false);
    onNavigate(item.id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B1120]/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onNavigate('home');
          }}
          className="cursor-pointer whitespace-nowrap shrink-0 font-display text-lg font-bold tracking-tight text-slate-900 transition-colors hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md dark:text-white dark:hover:text-indigo-400"
        >
          AI Study Assistant
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = isActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.enabled}
                onClick={() => handleSelect(item)}
                className={`whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-sm ${
                  active
                    ? 'border-indigo-600 text-indigo-700 dark:border-indigo-400 dark:text-indigo-300'
                    : item.enabled
                      ? 'cursor-pointer border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      : 'cursor-not-allowed border-transparent text-slate-300 dark:text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme toggle + primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigate('upload');
            }}
            className="hidden sm:inline-flex cursor-pointer whitespace-nowrap shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:focus-visible:ring-offset-[#0B1120]"
          >
            {hasLesson ? 'New Lesson' : 'Start Learning'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex md:hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation dropdown */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden dark:border-slate-800 dark:bg-[#0B1120]">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navItems.map((item) => {
              const active = isActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!item.enabled}
                  onClick={() => handleSelect(item)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : item.enabled
                        ? 'cursor-pointer text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-900'
                        : 'cursor-not-allowed text-slate-300 dark:text-slate-600'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('upload');
              }}
              className="mt-2 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              {hasLesson ? 'New Lesson' : 'Start Learning'}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
