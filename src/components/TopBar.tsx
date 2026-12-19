import React from 'react';
import { Moon, Search, Sun } from 'lucide-react';
import { ViewTab } from '../simulation/types';

interface TopBarProps {
  activeTab: ViewTab;
  onSelectTab: (tab: ViewTab) => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
}

const NAV_ITEMS: { id: ViewTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'docks', label: 'Docks & Yard' },
  { id: 'fleet', label: 'Fleet' },
  { id: 'queue', label: 'Queue' },
  { id: 'analytics', label: 'Analytics' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  darkMode,
  onToggleTheme,
  onOpenSearch,
}) => {
  return (
    <header className="glass-surface pointer-events-auto flex h-14 w-full items-center justify-between gap-6 rounded-2xl px-5">
      {/* Zone 1: Single-element display wordmark */}
      <button
        type="button"
        onClick={() => onSelectTab('overview')}
        className="font-display shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-slate-900 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-slate-100"
      >
        Stowbay
      </button>

      {/* Zone 2: Clean single-line navigation tabs */}
      <nav aria-label="Dashboard views" className="hidden items-center gap-1 md:flex">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                isActive
                  ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Command Search + Light/Dark switch */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg border border-slate-900/10 bg-slate-900/5 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-900/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="font-mono-num hidden rounded border border-slate-900/15 px-1.5 py-0.5 text-[10px] text-slate-500 sm:inline dark:border-white/15 dark:text-slate-400">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Switch to daylight view' : 'Switch to night operations'}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-900/10 bg-slate-900/5 text-slate-700 transition-colors hover:bg-slate-900/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
};

export const MobileTabBar: React.FC<{
  activeTab: ViewTab;
  onSelectTab: (tab: ViewTab) => void;
}> = ({ activeTab, onSelectTab }) => (
  <div className="glass-surface pointer-events-auto flex items-center gap-1 overflow-x-auto rounded-xl p-1 md:hidden">
    {NAV_ITEMS.map((item) => {
      const isActive = activeTab === item.id;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelectTab(item.id)}
          className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            isActive
              ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {item.label}
        </button>
      );
    })}
  </div>
);
