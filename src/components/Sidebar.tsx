import React, { useState } from 'react';
import {
  BarChart3,
  BookCheck,
  BookMarked,
  Bot,
  Briefcase,
  CalendarDays,
  FileEdit,
  Flame,
  Headphones,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map,
  Menu,
  MessageSquare,
  Mic,
  NotebookPen,
  Presentation,
  Settings,
  Swords,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import type { PageId } from '../types/progress';
import { AuthModal } from './AuthModal';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_GROUPS: { group: string; items: NavItem[] }[] = [
  {
    group: 'Core Path',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'training', label: "Today's Training", icon: CalendarDays },
      { id: 'roadmap', label: '100-Level Roadmap', icon: Map },
      { id: 'ai-coach', label: 'AI Personal Coach', icon: Bot },
    ],
  },
  {
    group: 'AI Speaking Arenas',
    items: [
      { id: 'speaking', label: 'Speaking Studio', icon: Mic },
      { id: 'ai-conversation', label: 'AI Conversation', icon: MessageSquare },
      { id: 'mock-interview', label: 'AI Mock Interview', icon: Briefcase },
      { id: 'gd-simulator', label: 'GD Simulator', icon: Users },
      { id: 'public-speaking', label: 'Public Speaking', icon: Presentation },
      { id: 'debate-battle', label: 'Debate Battle', icon: Swords },
      { id: 'body-language', label: 'Body Language', icon: Video },
    ],
  },
  {
    group: 'Skill Labs',
    items: [
      { id: 'vocabulary', label: 'Vocabulary Builder', icon: BookMarked },
      { id: 'grammar-lab', label: 'Grammar Lab', icon: BookCheck },
      { id: 'listening-lab', label: 'Listening Lab', icon: Headphones },
      { id: 'soft-skills', label: 'Situation & Soft Skills', icon: Users },
      { id: 'speech-creator', label: 'Speech Creator', icon: FileEdit },
    ],
  },
  {
    group: 'Insights & Account',
    items: [
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'journal', label: 'Daily Journal', icon: NotebookPen },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activePage, setActivePage, state, dbSyncStatus, authUser, logoutAccount } =
    useProgress();
  const [authOpen, setAuthOpen] = useState(false);

  const completedDays = Object.values(state.days).filter((d) => d.completed).length;

  const handleSelect = (id: PageId) => {
    setActivePage(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white px-3.5 py-4 dark:bg-slate-900">
      <div>
        <div className="mb-4 flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white shadow-xs">
              S100
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                SkillRise 100
              </h1>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                AI Communication Pro
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-4">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.group}>
              <p className="mb-1 px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {grp.group}
              </p>
              <div className="space-y-0.5">
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-5 space-y-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Level {state.currentDay} / 100</span>
            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
              <Flame className="h-3.5 w-3.5" />
              {state.streak.current}d
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${completedDays}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {completedDays}/100 levels • {state.gamification.xp} XP
          </p>
          <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold">
            <span
              className={`h-2 w-2 rounded-full ${
                dbSyncStatus === 'synced'
                  ? 'bg-emerald-500'
                  : dbSyncStatus === 'syncing'
                  ? 'bg-amber-500'
                  : 'bg-slate-400'
              }`}
            />
            <span className="text-slate-500 dark:text-slate-400">
              {dbSyncStatus === 'synced'
                ? 'Neon DB Synced'
                : dbSyncStatus === 'syncing'
                ? 'Syncing to Neon...'
                : 'Local Storage Mode'}
            </span>
          </div>
        </div>

        {authUser ? (
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
            <span className="truncate font-semibold text-slate-700 dark:text-slate-200">
              {authUser.displayName}
            </span>
            <button
              type="button"
              onClick={() => void logoutAccount()}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline dark:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300"
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign In / Sync Account
          </button>
        )}
      </div>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block dark:border-slate-800">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-50 h-full w-68 overflow-y-auto border-r border-slate-200 dark:border-slate-800">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
};

export const MobileHeader: React.FC<{ onOpenMobile: () => void }> = ({ onOpenMobile }) => {
  const { state, activePage, setActivePage } = useProgress();
  const title = ALL_NAV_ITEMS.find((i) => i.id === activePage)?.label ?? 'SkillRise 100';

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-xs lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
      </div>
      <button
        type="button"
        onClick={() => setActivePage('training')}
        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
      >
        Level {state.currentDay}
      </button>
    </header>
  );
};
