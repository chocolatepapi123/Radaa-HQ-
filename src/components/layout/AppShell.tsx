import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Briefcase,
  Bug,
  CalendarDays,
  CheckSquare,
  ClipboardCheck,
  Compass,
  FileText,
  FolderKanban,
  GitCommit,
  Handshake,
  Home,
  Layers,
  LayoutGrid,
  Megaphone,
  NotebookPen,
  Plus,
  Receipt,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useBackHandler } from '../../hooks/useBackHandler';
import { useGrowth, type QuickCreateTarget } from '../../store/useGrowthStore';
import type { NavSection } from '../../types/growth';
import { formatRelativeTimestamp } from '../../utils/dates';
import { GlobalQuickAddModal } from '../quickadd/GlobalQuickAddModal';
import { BrandMark } from '../ui/BrandMark';
import { OfflineIndicator, PWAInstallButton } from '../ui/PWAComponents';

interface NavItem {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  iconWell: string;
  group: 'Overview' | 'Growth & Marketing' | 'Company & Product' | 'Operations & System';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Home', shortLabel: 'Home', icon: Home, iconWell: 'bg-[#FFF3EC] text-[#E85000]', group: 'Overview' },
  { id: 'strategy', label: 'Strategy & Vision', shortLabel: 'Strategy', icon: Compass, iconWell: 'bg-[#FFF3EC] text-[#E85000]', group: 'Overview' },
  { id: 'community', label: 'Community & Growth', shortLabel: 'Community', icon: Users, iconWell: 'bg-[#ECFDF5] text-[#059669]', group: 'Growth & Marketing' },
  { id: 'content', label: 'Content Studio', shortLabel: 'Content', icon: FileText, iconWell: 'bg-[#EFF6FF] text-[#2563EB]', group: 'Growth & Marketing' },
  { id: 'planner', label: 'Content Calendar', shortLabel: 'Calendar', icon: CalendarDays, iconWell: 'bg-[#FFFBEB] text-[#D97706]', group: 'Growth & Marketing' },
  { id: 'campaigns', label: 'Campaigns', shortLabel: 'Campaigns', icon: Megaphone, iconWell: 'bg-[#FEF2F2] text-[#DC2626]', group: 'Growth & Marketing' },
  { id: 'partnerships', label: 'Partnerships CRM', shortLabel: 'Partners', icon: Handshake, iconWell: 'bg-[#ECFDF5] text-[#059669]', group: 'Growth & Marketing' },
  { id: 'product', label: 'Product & Tech', shortLabel: 'Product', icon: Layers, iconWell: 'bg-[#F5F3FF] text-[#7C3AED]', group: 'Company & Product' },
  { id: 'business', label: 'Business & Revenue', shortLabel: 'Revenue', icon: Briefcase, iconWell: 'bg-[#FFFBEB] text-[#D97706]', group: 'Company & Product' },
  { id: 'tasks', label: 'Projects & Tasks', shortLabel: 'Tasks', icon: CheckSquare, iconWell: 'bg-[#EFF6FF] text-[#2563EB]', group: 'Operations & System' },
  { id: 'analytics', label: 'Insights & Analytics', shortLabel: 'Insights', icon: BarChart3, iconWell: 'bg-[#ECFEFF] text-[#0891B2]', group: 'Operations & System' },
  { id: 'notes', label: 'Founder Workspace', shortLabel: 'Workspace', icon: NotebookPen, iconWell: 'bg-[#F5F3FF] text-[#7C3AED]', group: 'Operations & System' },
  { id: 'settings', label: 'Settings & Data', shortLabel: 'Settings', icon: Settings, iconWell: 'bg-[#F3F4F6] text-[#374151]', group: 'Operations & System' },
];

const QUICK_CREATE_OPTIONS: Array<{
  target: QuickCreateTarget;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  well: string;
}> = [
  { target: 'note', label: 'Founder Note', hint: 'Quick thought', icon: NotebookPen, well: 'bg-[#F3F4F6] text-[#374151]' },
  { target: 'content', label: 'Content Idea', hint: 'Post or reel', icon: FileText, well: 'bg-[#EFF6FF] text-[#2563EB]' },
  { target: 'task', label: 'New Task', hint: 'Action item', icon: CheckSquare, well: 'bg-[#ECFDF5] text-[#059669]' },
  { target: 'project', label: 'New Project', hint: 'Milestones & ops', icon: FolderKanban, well: 'bg-[#EEF2FF] text-[#3730A3]' },
  { target: 'campaign', label: 'Campaign', hint: 'Sprint or event', icon: Megaphone, well: 'bg-[#FEF2F2] text-[#DC2626]' },
  { target: 'partnership', label: 'Partner Lead', hint: 'CRM prospect', icon: Handshake, well: 'bg-[#FFF3EC] text-[#E85000]' },
  { target: 'feature', label: 'Product Idea', hint: 'App roadmap', icon: Layers, well: 'bg-[#F5F3FF] text-[#7C3AED]' },
  { target: 'bug', label: 'Bug Report', hint: 'Issue tracker', icon: Bug, well: 'bg-[#FEF2F2] text-[#B91C1C]' },
  { target: 'decision', label: 'Decision', hint: 'Founder log', icon: GitCommit, well: 'bg-[#ECFEFF] text-[#0891B2]' },
  { target: 'review', label: 'Review', hint: 'Weekly check-in', icon: ClipboardCheck, well: 'bg-[#F0FDF4] text-[#15803D]' },
  { target: 'expense', label: 'Expense', hint: 'KES ledger', icon: Receipt, well: 'bg-[#FFFBEB] text-[#D97706]' },
  { target: 'metric', label: 'Log Metrics', hint: 'Growth numbers', icon: BarChart3, well: 'bg-[#E8F4FD] text-[#0284C7]' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { activeSection, navigate, goBack, openQuickCreate, toast, dismissToast, state } = useGrowth();
  const [moreOpen, setMoreOpen] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const createMenuRef = useRef<HTMLDivElement | null>(null);
  const mobileCreateSheetRef = useRef<HTMLDivElement | null>(null);

  useBackHandler(createMenuOpen, () => setCreateMenuOpen(false));
  useBackHandler(moreOpen, () => setMoreOpen(false));
  useBackHandler(activityOpen, () => setActivityOpen(false));

  useEffect(() => {
    if (!createMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      const insideDesktopMenu = Boolean(createMenuRef.current && createMenuRef.current.contains(target));
      const insideMobileSheet = Boolean(mobileCreateSheetRef.current && mobileCreateSheetRef.current.contains(target));
      if (!insideDesktopMenu && !insideMobileSheet) {
        setCreateMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreateMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [createMenuOpen]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];
  const secondarySections: NavSection[] = [
    'analytics',
    'strategy',
    'community',
    'content',
    'campaigns',
    'partnerships',
    'product',
    'business',
    'notes',
    'settings',
  ];
  const isSecondaryActive = secondarySections.includes(activeSection);

  const openTaskCount = state.tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled').length;
  const openBugCount = state.productBugs.filter((b) => b.status !== 'Resolved').length;
  const recentCount = Math.min(9, state.activity.length);

  const groups: Array<NavItem['group']> = [
    'Overview',
    'Growth & Marketing',
    'Company & Product',
    'Operations & System',
  ];

  const handleQuickCreate = (target: QuickCreateTarget) => {
    setCreateMenuOpen(false);
    setMoreOpen(false);
    openQuickCreate(target);
  };

  return (
    <div className="min-h-dvh bg-[#F5F6FA] text-[#111318] flex overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-[254px] lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E6E8EE] z-30"
        aria-label="Primary navigation"
      >
        <div className="h-16 px-5 flex items-center border-b border-[#E6E8EE] shrink-0">
          <BrandMark />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((group) => {
            const items = NAV_ITEMS.filter((i) => i.group === group);
            return (
              <div key={group}>
                <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#6A707C]">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    const count =
                      item.id === 'tasks'
                        ? openTaskCount
                        : item.id === 'product'
                          ? openBugCount
                          : 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigate(item.id)}
                        className={`w-full min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 text-sm font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[var(--brand-accent-soft)] text-[var(--brand-accent)] font-semibold'
                            : 'text-[#3E434E] hover:bg-[#F5F6FA] hover:text-[#111318]'
                        }`}
                        aria-current={active ? 'page' : undefined}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-[17px] h-[17px] shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {count > 0 && (
                          <span
                            className={`text-[11px] font-semibold tabular-nums shrink-0 ${
                              active ? 'text-[var(--brand-accent)]' : 'text-[#6A707C]'
                            }`}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-[#E6E8EE] space-y-2.5 shrink-0">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={() => navigate('settings')}
            className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[#F5F6FA] transition-colors cursor-pointer"
          >
            <div className="text-xs font-bold text-[#111318] truncate">
              {state.brand.founderName} · {state.brand.brandName}
            </div>
            <div className="text-[11px] text-[#6A707C] mt-0.5 truncate">
              Official logo · Local backup ready
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[254px]">
        {/* Mobile Top Bar (matches App Features header) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-[#F1F4FA]/95 backdrop-blur-md flex items-center justify-between gap-2.5">
          {activeSection === 'dashboard' ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-9 w-9 rounded-xl overflow-hidden bg-[#FF5B00] shrink-0 ring-1 ring-black/10">
                <img
                  src={state.brand.logoDataUrl || '/assets/aistudio/1000087216_02c475ca.jpg'}
                  alt="Radaa"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.06]"
                />
              </span>
              <div className="min-w-0">
                <div className="text-[15px] font-bold text-[#111318] leading-tight truncate">
                  {state.brand.founderName}
                </div>
                <div className="text-[11px] font-medium text-[#6A707C] leading-tight truncate">
                  Founder · RADAA HQ
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={goBack}
                aria-label="Go back"
                className="w-9 h-9 rounded-full bg-white border border-[#E6E8EE] flex items-center justify-center text-[#111318] active:bg-[#ECEEF3] shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="text-[14px] font-bold text-[#111318] leading-tight truncate">
                  {currentNav.label}
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#6A707C] leading-tight truncate">
                  RADAA HQ
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton variant="compact" />
            {activeSection !== 'analytics' && (
              <button
                type="button"
                onClick={() => navigate('analytics')}
                className="h-9 px-3 rounded-full bg-[#E8F4FD] border border-[#CBE6FA] text-[#0C0D0F] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5 text-[#0284C7]" />
                Insights
              </button>
            )}
            <button
              type="button"
              onClick={() => setActivityOpen(true)}
              aria-label="Recent activity"
              className="relative w-9 h-9 rounded-full bg-white border border-[#E6E8EE] flex items-center justify-center text-[#111318] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {recentCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EF4444] text-white text-[9px] font-bold flex items-center justify-center leading-none">
                  +{recentCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Desktop Top Bar */}
        <header className="hidden lg:flex sticky top-0 z-20 h-16 px-8 bg-white/95 backdrop-blur-sm border-b border-[#E6E8EE] items-center justify-between gap-8">
          <div className="text-sm text-[#6A707C] flex items-center gap-2 min-w-0">
            <span className="font-bold text-[#111318] truncate">RADAA HQ</span>
            <span aria-hidden="true">/</span>
            <span className="truncate">{currentNav.label}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => setActivityOpen(true)}
              aria-label="Recent activity"
              className="relative w-10 h-10 rounded-full bg-[#F5F6FA] hover:bg-[#ECEEF3] flex items-center justify-center text-[#111318] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {recentCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EF4444] text-white text-[9px] font-bold flex items-center justify-center leading-none">
                  +{recentCount}
                </span>
              )}
            </button>

            <div className="relative" ref={createMenuRef}>
              <button
                type="button"
                onClick={() => setCreateMenuOpen((v) => !v)}
                className="min-h-[40px] px-4 rounded-xl bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Quick Add
              </button>
              {createMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-[380px] max-h-[75dvh] overflow-y-auto bg-white border border-[#E6E8EE] rounded-2xl shadow-xl p-2 z-50 grid grid-cols-2 gap-1"
                  role="menu"
                >
                  {QUICK_CREATE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.target}
                        type="button"
                        role="menuitem"
                        onClick={() => handleQuickCreate(opt.target)}
                        className="w-full px-2.5 py-2 rounded-xl text-left hover:bg-[#F5F6FA] flex items-center gap-2.5 transition-colors cursor-pointer"
                      >
                        <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${opt.well}`}>
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-[#111318] truncate">{opt.label}</span>
                          <span className="block text-[11px] text-[#6A707C] truncate">{opt.hint}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Active Page Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 pb-28 lg:py-7 min-w-0">
          {children}
        </main>
      </div>

      {/* Mobile Floating Pill Bottom Nav with Raised Center Quick Add (matches Screenshot 1) */}
      <div className="lg:hidden fixed bottom-3 left-0 right-0 z-40 px-4 flex justify-center pointer-events-none pb-safe">
        <nav
          aria-label="Mobile navigation"
          className="pointer-events-auto floating-nav-pill rounded-full px-3 h-[62px] w-full max-w-[360px] grid grid-cols-5 items-center relative"
        >
          {(
            [
              { id: 'dashboard', label: 'Home', icon: Home },
              { id: 'planner', label: 'Calendar', icon: CalendarDays },
            ] as Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }>
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  navigate(tab.id);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
                  active ? 'text-[#111318]' : 'text-[#6A707C]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="w-[19px] h-[19px]" />
                <span className={`text-[10px] leading-none whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}

          {/* Raised Center Quick Add Button */}
          <div className="flex flex-col items-center justify-end h-full pb-1.5 relative">
            <button
              type="button"
              onClick={() => setCreateMenuOpen(true)}
              aria-label="Quick Add"
              className="absolute -top-4 w-12 h-12 rounded-full bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] text-white flex items-center justify-center shadow-[0_6px_18px_rgba(232,80,0,0.38)] ring-4 ring-white transition-transform active:scale-95 cursor-pointer"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
            <span className="text-[10px] font-semibold text-[#111318] leading-none whitespace-nowrap mt-auto">
              Quick Add
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              navigate('tasks');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
              activeSection === 'tasks' ? 'text-[#111318]' : 'text-[#6A707C]'
            }`}
            aria-current={activeSection === 'tasks' ? 'page' : undefined}
          >
            <CheckSquare className="w-[19px] h-[19px]" />
            <span className={`text-[10px] leading-none whitespace-nowrap ${activeSection === 'tasks' ? 'font-bold' : 'font-medium'}`}>
              Tasks
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
              isSecondaryActive || moreOpen ? 'text-[var(--brand-accent)]' : 'text-[#6A707C]'
            }`}
            aria-expanded={moreOpen}
            aria-label="More departments"
          >
            <LayoutGrid className="w-[19px] h-[19px]" />
            <span className={`text-[10px] leading-none whitespace-nowrap ${isSecondaryActive || moreOpen ? 'font-bold' : 'font-medium'}`}>
              More
            </span>
          </button>
        </nav>
      </div>

      {/* Quick Add Sheet on Mobile (CRM Lite 3-column tile grid from Screenshot 2) */}
      {createMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateMenuOpen(false);
          }}
        >
          <div
            ref={mobileCreateSheetRef}
            className="w-full bg-white rounded-t-[28px] px-5 pt-3 pb-7 pb-safe max-h-[82dvh] overflow-y-auto shadow-2xl animate-sheet-up"
          >
            <div className="w-10 h-1 rounded-full bg-[#D1D5DB] mx-auto mb-3" aria-hidden="true" />
            <div className="flex items-center justify-between mb-4">
              <div className="w-10" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#111318]">Quick Add</h2>
              <button
                type="button"
                onClick={() => setCreateMenuOpen(false)}
                aria-label="Close Quick Add"
                className="min-w-[44px] min-h-[44px] rounded-full bg-[#F5F6FA] flex items-center justify-center text-[#6A707C] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {QUICK_CREATE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.target}
                    type="button"
                    onClick={() => handleQuickCreate(opt.target)}
                    className="min-h-[88px] p-2.5 rounded-2xl border border-[#ECEEF2] bg-white crm-tile-shadow flex flex-col items-center justify-center gap-1.5 text-center active:bg-[#F5F6FA] cursor-pointer"
                  >
                    <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${opt.well}`}>
                      <Icon className="w-[18px] h-[18px]" />
                    </span>
                    <span className="text-[11px] font-bold text-[#111318] leading-tight">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile "More" Sheet (CRM Lite 3-column tile grid from Screenshot 2) */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreOpen(false);
          }}
        >
          <div className="w-full bg-white rounded-t-[28px] px-5 pt-3 pb-7 pb-safe max-h-[86dvh] overflow-y-auto shadow-2xl animate-sheet-up">
            <div className="w-10 h-1 rounded-full bg-[#D1D5DB] mx-auto mb-3" aria-hidden="true" />
            <div className="flex items-center justify-between mb-4">
              <div className="w-10" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#111318]">RADAA HQ</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close navigation menu"
                className="min-w-[44px] min-h-[44px] rounded-full bg-[#F5F6FA] flex items-center justify-center text-[#6A707C] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {secondarySections.map((secId) => {
                const item = NAV_ITEMS.find((n) => n.id === secId);
                if (!item) return null;
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      navigate(item.id);
                    }}
                    className={`min-h-[96px] p-3 rounded-2xl border crm-tile-shadow flex flex-col items-center justify-center gap-1.5 text-center transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--brand-accent-border)] bg-[var(--brand-accent-soft)] text-[var(--brand-accent)]'
                        : item.id === 'analytics'
                          ? 'border-[#CBE6FA] bg-[#F4FAFF] text-[#111318] active:bg-[#E8F4FD]'
                          : 'border-[#ECEEF2] bg-white text-[#111318] active:bg-[#F5F6FA]'
                    }`}
                  >
                    <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${item.iconWell}`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-bold leading-tight">{item.shortLabel}</span>
                    {item.id === 'analytics' && (
                      <span className="text-[10px] font-medium text-[#0284C7] leading-none">
                        Live + Manual
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Activity Bell Drawer */}
      {activityOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActivityOpen(false);
          }}
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-2xl p-5 pb-safe max-h-[82dvh] flex flex-col shadow-2xl animate-sheet-up">
            <div className="sm:hidden w-10 h-1 rounded-full bg-[#D1D5DB] mx-auto mb-3" aria-hidden="true" />
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#111318]">Recent Activity</h2>
              <button
                type="button"
                onClick={() => setActivityOpen(false)}
                aria-label="Close activity"
                className="w-8 h-8 rounded-full bg-[#F5F6FA] flex items-center justify-center text-[#6A707C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto divide-y divide-[#ECEEF2]">
              {state.activity.length === 0 ? (
                <p className="text-sm text-[#6A707C] py-6 text-center">No recent activity yet.</p>
              ) : (
                state.activity.slice(0, 15).map((entry) => (
                  <div key={entry.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#111318]">{entry.action}</div>
                      <div className="text-xs text-[#6A707C] truncate mt-0.5">
                        {entry.entity} · {entry.detail}
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#6A707C] shrink-0">
                      {formatRelativeTimestamp(entry.timestamp)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed z-50 left-4 right-4 sm:left-auto sm:right-6 sm:w-auto sm:max-w-sm bottom-[88px] lg:bottom-6 rounded-2xl px-4 py-3 shadow-xl border flex items-center justify-between gap-3 text-sm font-medium ${
            toast.kind === 'error'
              ? 'bg-red-950 text-white border-red-800'
              : 'bg-[#111318] text-white border-[#2B2F36]'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss message"
            className="text-zinc-300 hover:text-white shrink-0 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      <OfflineIndicator />
      <GlobalQuickAddModal />
    </div>
  );
}
