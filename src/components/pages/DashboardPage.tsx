import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Briefcase,
  CalendarDays,
  Check,
  CheckSquare,
  Compass,
  Crown,
  Edit3,
  FileText,
  Handshake,
  Layers,
  Lock,
  Megaphone,
  NotebookPen,
  Receipt,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { NAIROBI_WEEKLY_RHYTHM } from '../../data/executionSeeds';
import {
  addDaysISO,
  getMondayOfWeekISO,
  resolveWorkflowStage,
} from '../../data/weeklySocialSeeds';
import { DEFAULT_DASHBOARD_ORDER, starterDashboardBanners } from '../../data/seedData';
import { useGrowth } from '../../store/useGrowthStore';
import type { ProductArea } from '../../types/growth';
import { extractOptionalAnalyticsError } from '../../utils/analyticsErrors';
import {
  formatNairobiDateTime,
  formatRelativeTimestamp,
  formatShortDate,
  getNairobiWeekdayIndex,
  getTodayISO,
  isDueWithinDays,
  isOverdue,
} from '../../utils/dates';
import { BannerArtworkCard } from '../dashboard/BannerArtwork';
import { BannerManagerModal } from '../dashboard/BannerManagerModal';
import { Modal } from '../ui/Modal';
import {
  contentStatusTone,
  ExpandableDetails,
  FieldLabel,
  inputClass,
  KpiTile,
  partnerStageTone,
  PrimaryButton,
  ProgressBar,
  SecondaryButton,
  StatusText,
} from '../ui/Primitives';

const PRODUCT_AREAS: ProductArea[] = [
  'Discovery',
  'Social',
  'Events',
  'Spots',
  'Movies',
  'Radas',
  'Outings',
  'Groups',
  'Chat',
  'Dates',
  'Vault',
  'Business',
  'Experiences',
];

function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE')}`;
}

export function DashboardPage() {
  const {
    state,
    latestMetrics,
    analyticsLive,
    navigate,
    openContentHqTab,
    toggleTaskComplete,
    updateMetricSnapshot,
    addMetricSnapshot,
    updateTargets,
  } = useGrowth();

  const [bannerManagerOpen, setBannerManagerOpen] = useState(false);
  const [metricsModalOpen, setMetricsModalOpen] = useState(false);
  const [formIg, setFormIg] = useState('');
  const [formTt, setFormTt] = useState('');
  const [formX, setFormX] = useState('');
  const [formReg, setFormReg] = useState('');
  const [formMau, setFormMau] = useState('');
  const [formTargetIg, setFormTargetIg] = useState('');
  const [formTargetTt, setFormTargetTt] = useState('');
  const [formTargetX, setFormTargetX] = useState('');
  const [formTargetReg, setFormTargetReg] = useState('');
  const [metricsDate, setMetricsDate] = useState(getTodayISO());
  const [metricsError, setMetricsError] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);

  const openMetricsEditor = () => {
    setFormIg(String(latestMetrics.instagramFollowers));
    setFormTt(String(latestMetrics.tiktokFollowers));
    setFormX(String(latestMetrics.xFollowers));
    setFormReg(String(latestMetrics.appRegistrations));
    setFormMau(String(latestMetrics.mau ?? 0));
    setFormTargetIg(String(state.targets.instagram));
    setFormTargetTt(String(state.targets.tiktok));
    setFormTargetX(String(state.targets.x));
    setFormTargetReg(String(state.targets.registrations));
    setMetricsDate(getTodayISO());
    setMetricsError('');
    setMetricsModalOpen(true);
  };

  const handleSaveMetrics = (e: React.FormEvent) => {
    e.preventDefault();
    const ig = Number(formIg);
    const tt = Number(formTt);
    const x = Number(formX);
    const reg = Number(formReg);
    const mau = Number(formMau);
    const tIg = Number(formTargetIg);
    const tTt = Number(formTargetTt);
    const tX = Number(formTargetX);
    const tReg = Number(formTargetReg);
    if ([ig, tt, x, reg, mau, tIg, tTt, tX, tReg].some((n) => !Number.isFinite(n) || n < 0)) {
      setMetricsError('Please enter valid non-negative numbers.');
      return;
    }
    const existingSameDate = state.metrics.find((m) => m.date === metricsDate);
    if (existingSameDate) {
      updateMetricSnapshot(existingSameDate.id, {
        instagramFollowers: ig,
        tiktokFollowers: tt,
        xFollowers: x,
        appRegistrations: reg,
        mau,
      });
    } else {
      addMetricSnapshot({
        date: metricsDate,
        instagramFollowers: ig,
        tiktokFollowers: tt,
        xFollowers: x,
        appRegistrations: reg,
        mau,
        reach: 0,
        impressions: 0,
        engagement: 0,
        shares: 0,
        saves: 0,
        profileVisits: 0,
        linkClicks: 0,
        notes: 'Updated from Command Centre.',
      });
    }
    updateTargets({ instagram: tIg, tiktok: tTt, x: tX, registrations: tReg });
    setMetricsModalOpen(false);
  };

  const today = getTodayISO();

  const activeProjects = useMemo(
    () => state.projects.filter((p) => !p.archived && p.status !== 'Completed' && p.status !== 'Cancelled' && p.status !== 'Archived'),
    [state.projects]
  );

  const openTasks = useMemo(() => state.tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled'), [state.tasks]);

  const overdueCount = useMemo(
    () => openTasks.filter((t) => isOverdue(t.dueDate)).length,
    [openTasks]
  );

  const dueTodayOrSoon = useMemo(() => {
    const priorityScore = { High: 0, Medium: 1, Low: 2 };
    return [...openTasks]
      .sort((a, b) => {
        const aOver = isOverdue(a.dueDate) ? 0 : 1;
        const bOver = isOverdue(b.dueDate) ? 0 : 1;
        if (aOver !== bOver) return aOver - bOver;
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate && !b.dueDate) return -1;
        if (!a.dueDate && b.dueDate) return 1;
        return priorityScore[a.priority] - priorityScore[b.priority];
      })
      .slice(0, 6);
  }, [openTasks]);

  const todayScheduledContent = useMemo(
    () =>
      state.content.filter(
        (c) =>
          !c.archived &&
          (c.scheduledDate || c.plannedDate) === today &&
          resolveWorkflowStage(c) !== 'PUBLISHED' &&
          resolveWorkflowStage(c) !== 'REVIEWED'
      ),
    [state.content, today]
  );

  const awaitingProduction = useMemo(
    () =>
      state.content.filter((c) => {
        if (c.archived) return false;
        const ws = resolveWorkflowStage(c);
        return ws === 'IDEA' || ws === 'PLANNED' || ws === 'IN PRODUCTION' || ws === 'READY';
      }),
    [state.content]
  );

  const upcomingContent = useMemo(
    () =>
      state.content
        .filter((c) => {
          const d = c.scheduledDate || c.plannedDate;
          return !c.archived && d && d > today && c.status !== 'Published';
        })
        .sort((a, b) => (a.scheduledDate || a.plannedDate).localeCompare(b.scheduledDate || b.plannedDate))
        .slice(0, 4),
    [state.content, today]
  );

  const socialWeekStats = useMemo(() => {
    const mon = getMondayOfWeekISO(today);
    const sun = addDaysISO(mon, 6);
    const inWeek = (d?: string) => Boolean(d && d >= mon && d <= sun);
    const active = state.content.filter((c) => !c.archived);
    const feedWeek = active.filter((c) => inWeek(c.scheduledDate || c.plannedDate));
    const feedDone = feedWeek.filter((c) => {
      const ws = resolveWorkflowStage(c);
      return ws === 'PUBLISHED' || ws === 'REVIEWED';
    }).length;
    const stories = state.storySequences ?? [];
    const todayStories = stories.filter((s) => s.scheduledDate === today);
    const todayStoryFrames = todayStories.reduce((sum, s) => sum + s.frames.length, 0);
    const weekStories = stories.filter((s) => inWeek(s.scheduledDate));
    const weekStoriesDone = weekStories.filter((s) => s.status === 'Published' || s.status === 'Reviewed').length;
    return {
      feedTotal: feedWeek.length,
      feedDone,
      todayStoriesCount: todayStories.length,
      todayStoryFrames,
      weekStoriesTotal: weekStories.length,
      weekStoriesDone,
    };
  }, [state.content, state.storySequences, today]);

  const partnerFollowUps = useMemo(
    () =>
      state.partnerships
        .filter((p) => p.stage !== 'Declined' && p.stage !== 'Confirmed')
        .sort((a, b) => {
          if (a.nextFollowUp && b.nextFollowUp) return a.nextFollowUp.localeCompare(b.nextFollowUp);
          if (a.nextFollowUp) return -1;
          return 1;
        })
        .slice(0, 5),
    [state.partnerships]
  );

  const openBugsCount = useMemo(
    () => state.productBugs.filter((b) => b.status !== 'Resolved').length,
    [state.productBugs]
  );

  const areaStats = useMemo(() => {
    const core = new Set<ProductArea>(['Discovery', 'Social', 'Events', 'Radas', 'Business', 'Experiences']);
    return PRODUCT_AREAS.map((area) => {
      const items = state.productFeatures.filter((f) => f.area === area);
      const released = items.filter((f) => f.stage === 'Released').length;
      const active = items.filter((f) => f.stage === 'In development' || f.stage === 'Testing').length;
      return { area, total: items.length, released, active };
    }).filter((row) => row.total > 0 || core.has(row.area));
  }, [state.productFeatures]);

  const businessSummary = useMemo(() => {
    const actual = state.revenueStreams.reduce((sum, s) => sum + (s.actualTotal || 0), 0);
    const potentialMonthly = state.revenueStreams.reduce((sum, s) => sum + (s.potentialMonthly || 0), 0);
    const expenses = state.expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const activeStreams = state.revenueStreams.filter((s) => s.stage === 'Active' || s.stage === 'Testing').length;
    return { actual, potentialMonthly, expenses, activeStreams };
  }, [state.revenueStreams, state.expenses]);

  const chartData = useMemo(
    () => [
      { channel: 'Instagram', current: latestMetrics.instagramFollowers, target: state.targets.instagram },
      { channel: 'TikTok', current: latestMetrics.tiktokFollowers, target: state.targets.tiktok },
      { channel: 'X', current: latestMetrics.xFollowers, target: state.targets.x },
      { channel: 'Signups', current: latestMetrics.appRegistrations, target: state.targets.registrations },
    ],
    [latestMetrics, state.targets]
  );

  const hiddenSet = useMemo(() => new Set(state.brand.hiddenWidgets ?? []), [state.brand.hiddenWidgets]);
  const widgetOrder = useMemo(() => {
    const saved = Array.isArray(state.brand.dashboardOrder) && state.brand.dashboardOrder.length > 0
      ? state.brand.dashboardOrder
      : DEFAULT_DASHBOARD_ORDER;
    const missing = DEFAULT_DASHBOARD_ORDER.filter((id) => !saved.includes(id));
    return [...saved, ...missing];
  }, [state.brand.dashboardOrder]);

  const activeBanners = useMemo(
    () => (state.dashboardBanners ?? starterDashboardBanners).filter((b) => b.status === 'active'),
    [state.dashboardBanners]
  );

  const handleBannerScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const idx = Math.round(el.scrollLeft / Math.max(1, el.clientWidth * 0.85));
    setActiveSlide(Math.min(Math.max(0, activeBanners.length - 1), Math.max(0, idx)));
  };

  const renderWidget = (id: string) => {
    if (hiddenSet.has(id)) return null;

    switch (id) {
      case 'priorities':
        return (
          <section key={id} className="space-y-4">
            {/* Editable Featured Cards Carousel */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#6A707C]">
                  Featured ({activeBanners.length})
                </span>
                <button
                  type="button"
                  onClick={() => setBannerManagerOpen(true)}
                  className="min-h-[32px] px-2.5 rounded-lg bg-white border border-[#E3E6EB] hover:bg-[#F5F6FA] text-xs font-semibold text-[#111318] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
                  Manage cards
                </button>
              </div>

              {activeBanners.length === 0 ? (
                <div className="surface-card p-5 text-center space-y-2.5">
                  <div className="text-sm font-bold text-[#111318]">No active featured cards</div>
                  <p className="text-xs text-[#6A707C]">
                    Add a custom card or activate your saved cards from the Featured Cards manager.
                  </p>
                  <div>
                    <SecondaryButton onClick={() => setBannerManagerOpen(true)}>
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Manage featured cards
                    </SecondaryButton>
                  </div>
                </div>
              ) : (
                <>
                  <div
                    onScroll={handleBannerScroll}
                    className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3.5 px-3.5 sm:mx-0 sm:px-0"
                  >
                    {activeBanners.map((banner) => (
                      <div
                        key={banner.id}
                        className="w-[88%] sm:w-[70%] lg:w-[49%] shrink-0 snap-start"
                      >
                        <BannerArtworkCard
                          banner={banner}
                          onClick={() => navigate(banner.destinationSection)}
                        />
                      </div>
                    ))}
                  </div>
                  {activeBanners.length > 1 && (
                    <div className="flex items-center justify-center gap-1.5 mt-2.5 lg:hidden">
                      {activeBanners.map((b, i) => (
                        <span
                          key={b.id}
                          className={`h-1.5 rounded-full transition-all ${
                            activeSlide === i ? 'w-5 bg-[var(--brand-accent)]' : 'w-1.5 bg-[#CFD4DD]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* 4 Circular Quick Action Icons (exact Screenshot 1 row) */}
            <div className="surface-card px-3 py-4 sm:px-6">
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: 'Strategy', icon: Compass, well: 'bg-[#FFF0E8] text-[#E85000]', target: 'strategy' as const },
                  { label: 'Calendar', icon: CalendarDays, well: 'bg-[#FFF8E1] text-[#D97706]', target: 'planner' as const },
                  { label: 'Community', icon: Users, well: 'bg-[#E9F9EF] text-[#15803D]', target: 'community' as const },
                  { label: 'Insights', icon: BarChart3, well: 'bg-[#E8F4FD] text-[#0284C7]', target: 'analytics' as const },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => navigate(item.target)}
                      className="flex flex-col items-center gap-2 group cursor-pointer"
                    >
                      <span
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-transform group-active:scale-95 ${item.well}`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="text-[11px] sm:text-xs font-semibold text-[#111318] leading-tight">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Today's Nairobi Rhythm + Founder Focus (EAT) */}
            {(() => {
              const rhythm = NAIROBI_WEEKLY_RHYTHM[getNairobiWeekdayIndex(today)] ?? NAIROBI_WEEKLY_RHYTHM[0];
              const topPriorities = (state.founderRoutine?.topThreePriorities ?? []).filter((p) => p.trim());
              return (
                <div className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--brand-accent)]">
                      {rhythm.dayName} Nairobi Rhythm · {rhythm.platforms}
                    </div>
                    <div className="text-sm font-bold text-[#111318]">{rhythm.theme} — {rhythm.focus}</div>
                    {topPriorities.length > 0 && (
                      <div className="text-xs text-[#6A707C] truncate">
                        Today&apos;s Focus: {topPriorities.join(' · ')}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('notes')}
                    className="h-8 px-3 rounded-lg bg-[#F5F6FA] hover:bg-[#ECEEF2] text-xs font-semibold text-[#111318] shrink-0 self-start sm:self-center cursor-pointer"
                  >
                    Founder Cadence
                  </button>
                </div>
              );
            })()}
          </section>
        );

      case 'analyticsPreview': {
        const igReport = analyticsLive.payload?.sources?.instagram;
        const ttReport = analyticsLive.payload?.sources?.tiktok_organic;
        const igMetrics =
          igReport?.metrics && typeof igReport.metrics === 'object' && !Array.isArray(igReport.metrics)
            ? igReport.metrics
            : undefined;
        const ttMetrics =
          ttReport?.metrics && typeof ttReport.metrics === 'object' && !Array.isArray(ttReport.metrics)
            ? ttReport.metrics
            : undefined;
        const formatLiveCell = (val?: { status?: string; value?: number | null }) => {
          if (!analyticsLive.hasToken) return 'Locked';
          if (!val || typeof val !== 'object') return 'Not synced';
          if (val.status === 'value' && typeof val.value === 'number' && Number.isFinite(val.value)) {
            return val.value.toLocaleString();
          }
          if (val.status === 'zero') return '0';
          return 'Unavailable';
        };

        const analyticsLiveErrorText = extractOptionalAnalyticsError(analyticsLive.error);

        return (
          <section key={id} className="surface-card p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[var(--brand-accent)] shrink-0" />
                  <h2 className="text-[17px] font-bold text-[#111318] truncate">
                    Insights &amp; Analytics
                  </h2>
                </div>
                <p className="text-xs text-[#6A707C] mt-0.5 truncate">
                  {analyticsLive.hasToken && analyticsLive.payload
                    ? `Live Windsor (${analyticsLive.period.toUpperCase()}) synced ${formatNairobiDateTime(analyticsLive.payload.fetchedAt)}`
                    : 'Live Instagram & TikTok (Windsor.ai) · Separate from manual logs'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {analyticsLive.hasToken && (
                  <button
                    type="button"
                    onClick={() => {
                      void analyticsLive.fetchLive();
                    }}
                    disabled={analyticsLive.loading}
                    aria-label="Refresh live analytics"
                    className="w-9 h-9 rounded-lg border border-[#E3E6EB] bg-white hover:bg-[#F5F6FA] flex items-center justify-center text-[#111318] cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${analyticsLive.loading ? 'animate-spin' : ''}`}
                    />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('analytics')}
                  className="min-h-[36px] px-3 rounded-lg bg-[var(--brand-accent-soft)] text-[var(--brand-accent)] text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  Open Insights
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Live Windsor Strip */}
            <div className="rounded-xl bg-[#F8F9FA] border border-[#ECEEF2] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#111318]">Live connected social</span>
                <span
                  className={`font-semibold ${
                    analyticsLive.hasToken && !analyticsLiveErrorText
                      ? 'text-[#15803D]'
                      : analyticsLiveErrorText
                        ? 'text-[#B91C1C]'
                        : 'text-[#6A707C]'
                  }`}
                >
                  {analyticsLive.hasToken
                    ? analyticsLiveErrorText
                      ? 'Attention needed'
                      : 'Unlocked'
                    : 'Locked'}
                </span>
              </div>

              {!analyticsLive.hasToken ? (
                <div className="flex items-center justify-between gap-3 text-xs text-[#6A707C]">
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <Lock className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0" />
                    <span className="truncate">
                      Unlock with founder token in Insights to load @radaa_app &amp; @radaa.
                    </span>
                  </span>
                </div>
              ) : analyticsLiveErrorText && !analyticsLive.payload ? (
                <div className="text-xs text-[#B91C1C]">{analyticsLiveErrorText}</div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="bg-white rounded-lg border border-[#E6E8EE] px-2.5 py-2">
                    <div className="text-[10px] text-[#6A707C]">IG @radaa_app</div>
                    <div className="text-sm font-bold font-mono-num text-[#111318] mt-0.5">
                      {formatLiveCell(igMetrics?.followers_count)}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-[#E6E8EE] px-2.5 py-2">
                    <div className="text-[10px] text-[#6A707C]">IG Views ({analyticsLive.period})</div>
                    <div className="text-sm font-bold font-mono-num text-[#111318] mt-0.5">
                      {formatLiveCell(igMetrics?.views)}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-[#E6E8EE] px-2.5 py-2">
                    <div className="text-[10px] text-[#6A707C]">TikTok @radaa</div>
                    <div className="text-sm font-bold font-mono-num text-[#111318] mt-0.5">
                      {formatLiveCell(ttMetrics?.total_followers_count)}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg border border-[#E6E8EE] px-2.5 py-2">
                    <div className="text-[10px] text-[#6A707C]">TT Video views</div>
                    <div className="text-sm font-bold font-mono-num text-[#111318] mt-0.5">
                      {formatLiveCell(ttMetrics?.video_views)}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Separate Manual Baseline Summary */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6A707C] px-0.5">
              <span>
                Manual snapshot ({formatShortDate(latestMetrics.date)}):{' '}
                <strong className="text-[#111318] font-mono-num">
                  {latestMetrics.instagramFollowers} IG · {latestMetrics.tiktokFollowers} TT ·{' '}
                  {latestMetrics.appRegistrations} Signups
                </strong>
              </span>
              <button
                type="button"
                onClick={openMetricsEditor}
                className="font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
              >
                Update manual log
              </button>
            </div>
          </section>
        );
      }

      case 'operations':
        return (
          <section key={id} className="space-y-3">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h2 className="text-[17px] font-bold text-[#111318]">Explore RADAA HQ</h2>
              <button
                type="button"
                onClick={openMetricsEditor}
                className="text-xs font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Log Metrics
              </button>
            </div>

            {/* Asymmetric Bento Grid (EXACT Screenshot 1 layout) */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {/* Row 1: Wide left (2 cols) + Square right (1 col) */}
              <button
                type="button"
                onClick={() => navigate('strategy')}
                className="col-span-2 surface-card p-4 flex items-center justify-between gap-3 text-left min-h-[104px] hover:border-[#CFD4DD] active:bg-[#F5F6FA] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[15px] font-bold text-[#111318] leading-tight">Strategy</div>
                  <div className="text-xs text-[#6A707C] mt-1 leading-snug">
                    Vision, pillars &amp; 2026–2031 roadmap
                  </div>
                </div>
                <span className="w-12 h-12 rounded-2xl bg-[#FFF3EC] text-[#E85000] flex items-center justify-center shrink-0">
                  <Compass className="w-6 h-6" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('business')}
                className="col-span-1 surface-card p-3 flex flex-col items-center justify-center gap-2 text-center min-h-[104px] hover:border-[#CFD4DD] active:bg-[#F5F6FA] transition-colors cursor-pointer"
              >
                <span className="w-11 h-11 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </span>
                <span className="text-xs font-bold text-[#111318] leading-tight">Revenue</span>
              </button>

              {/* Row 2: Square left (1 col, crown accent) + Wide right (2 cols) */}
              <button
                type="button"
                onClick={() => navigate('partnerships')}
                className="relative col-span-1 surface-card p-3 flex flex-col items-center justify-center gap-2 text-center min-h-[104px] hover:border-[#CFD4DD] active:bg-[#F5F6FA] transition-colors cursor-pointer"
              >
                <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-md bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
                  <Crown className="w-3 h-3" />
                </span>
                <span className="w-11 h-11 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <Handshake className="w-5 h-5" />
                </span>
                <span className="text-xs font-bold text-[#111318] leading-tight">CRM Lite</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('product')}
                className="col-span-2 surface-card p-4 flex items-center justify-between gap-3 text-left min-h-[104px] hover:border-[#CFD4DD] active:bg-[#F5F6FA] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[15px] font-bold text-[#111318] leading-tight">Product Ecosystem</div>
                  <div className="text-xs text-[#6A707C] mt-1 leading-snug">
                    Discovery, Radas, Events &amp; {openBugsCount} bugs
                  </div>
                </div>
                <span className="w-12 h-12 rounded-2xl bg-[#F5F3FF] text-[#7C3AED] flex items-center justify-center shrink-0">
                  <Layers className="w-6 h-6" />
                </span>
              </button>

              {/* Row 3: Three equal square tiles */}
              {[
                { label: 'Content', icon: FileText, well: 'bg-[#FFF3EC] text-[#E85000]', target: 'content' as const, sub: `${state.content.length} ideas` },
                { label: 'Campaigns', icon: Megaphone, well: 'bg-[#FEF2F2] text-[#DC2626]', target: 'campaigns' as const, sub: `${state.campaigns.filter((c) => c.status === 'Active').length} active · ${state.campaigns.length} total` },
                { label: 'Workspace', icon: NotebookPen, well: 'bg-[#ECFEFF] text-[#0891B2]', target: 'notes' as const, sub: `${state.decisions.length} logs` },
              ].map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.label}
                    type="button"
                    onClick={() => navigate(tile.target)}
                    className="surface-card p-3 flex flex-col items-center justify-center gap-1.5 text-center min-h-[102px] hover:border-[#CFD4DD] active:bg-[#F5F6FA] transition-colors cursor-pointer"
                  >
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tile.well}`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-bold text-[#111318] leading-tight mt-0.5">{tile.label}</span>
                    <span className="text-[10px] text-[#6A707C] leading-none">{tile.sub}</span>
                  </button>
                );
              })}

              {/* Row 4: Compact Task + Settings bar */}
              <button
                type="button"
                onClick={() => navigate('tasks')}
                className="col-span-2 surface-card p-3.5 flex items-center justify-between gap-2 text-left hover:border-[#CFD4DD] active:bg-[#F5F6FA] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <CheckSquare className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#111318] leading-tight">Projects &amp; Tasks</div>
                    <div className="text-[11px] text-[#6A707C] mt-0.5 truncate">
                      {activeProjects.length} projects · {openTasks.length} open · {overdueCount} overdue
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#6A707C] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => navigate('settings')}
                className="col-span-1 surface-card p-3 flex flex-col items-center justify-center gap-1.5 text-center hover:border-[#CFD4DD] active:bg-[#F5F6FA] transition-colors cursor-pointer"
              >
                <Settings className="w-5 h-5 text-[#3E434E]" />
                <span className="text-xs font-bold text-[#111318] leading-tight">Settings</span>
              </button>
            </div>
          </section>
        );

      case 'metrics':
        return (
          <section key={id} className="space-y-3">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div>
                <h2 className="text-[17px] font-bold text-[#111318]">Growth Metrics</h2>
                <p className="text-xs text-[#6A707C] mt-0.5">
                  Snapshot {formatShortDate(latestMetrics.date)} · 30 Dec &amp; 90-day targets
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('community')}
                className="text-xs font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                View All
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              <KpiTile
                label="Instagram"
                value={latestMetrics.instagramFollowers.toLocaleString()}
                subtext={`Target ${state.targets.instagram.toLocaleString()} · 90d ${state.targets90d.instagram.toLocaleString()}`}
                icon={<Users className="w-4 h-4" />}
                tone="accent"
                onClick={openMetricsEditor}
              />
              <KpiTile
                label="TikTok"
                value={latestMetrics.tiktokFollowers.toLocaleString()}
                subtext={`Target ${state.targets.tiktok.toLocaleString()} · 90d ${state.targets90d.tiktok.toLocaleString()}`}
                icon={<TrendingUp className="w-4 h-4" />}
                tone="neutral"
                onClick={openMetricsEditor}
              />
              <KpiTile
                label="X (Twitter)"
                value={latestMetrics.xFollowers.toLocaleString()}
                subtext={`Target ${state.targets.x.toLocaleString()}`}
                icon={<Megaphone className="w-4 h-4" />}
                tone="warning"
                onClick={openMetricsEditor}
              />
              <KpiTile
                label="Registrations"
                value={latestMetrics.appRegistrations.toLocaleString()}
                subtext={`Target ${state.targets.registrations.toLocaleString()} · MAU ${latestMetrics.mau ?? 0}`}
                icon={<UserPlus className="w-4 h-4" />}
                tone="positive"
                onClick={openMetricsEditor}
              />
            </div>

            <div className="surface-card p-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'IG vs 30 Dec', value: latestMetrics.instagramFollowers, max: state.targets.instagram },
                { label: 'TikTok vs 30 Dec', value: latestMetrics.tiktokFollowers, max: state.targets.tiktok },
                { label: 'X vs 30 Dec', value: latestMetrics.xFollowers, max: state.targets.x },
                { label: 'Signups vs 30 Dec', value: latestMetrics.appRegistrations, max: state.targets.registrations },
              ].map((row) => {
                const pct = row.max > 0 ? Math.min(100, Math.round((row.value / row.max) * 100)) : 0;
                return (
                  <div key={row.label} className="min-w-0">
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                      <span className="font-medium text-[#3E434E] truncate">{row.label}</span>
                      <span className="font-bold text-[#111318] tabular-nums shrink-0">{pct}%</span>
                    </div>
                    <ProgressBar value={row.value} max={row.max} />
                  </div>
                );
              })}
            </div>
          </section>
        );

      case 'tasks':
        return (
          <section key={id} className="surface-card p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#111318]">Projects, OKRs &amp; Tasks</h2>
                <p className="text-xs text-[#6A707C] mt-0.5">
                  {activeProjects.length} active projects · {openTasks.length} open tasks · {overdueCount} overdue
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('tasks')}
                className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer whitespace-nowrap"
              >
                View All
              </button>
            </div>

            {activeProjects.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {activeProjects.slice(0, 3).map((proj) => {
                  const pTasks = state.tasks.filter((t) => t.projectId === proj.id);
                  const doneTasks = pTasks.filter((t) => t.status === 'Completed').length;
                  const doneMs = proj.milestones.filter((m) => m.done).length;
                  const totalUnits = pTasks.length + proj.milestones.length;
                  const pct = totalUnits > 0 ? Math.round(((doneTasks + doneMs) / totalUnits) * 100) : 0;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => navigate('tasks')}
                      className="text-left p-3 rounded-xl border border-[#ECEEF2] bg-[#FAFBFD] hover:bg-[#F1F4FA] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#6A707C]">
                        <span className="font-semibold text-[var(--brand-accent)] truncate">{proj.department}</span>
                        <span className="font-mono-num font-bold text-[#111318] shrink-0">{pct}%</span>
                      </div>
                      <div className="text-xs font-bold text-[#111318] mt-1 truncate">{proj.name}</div>
                      <div className="mt-2">
                        <ProgressBar value={pct} max={100} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {(state.strategy.objectives ?? []).length > 0 && (
              <div className="p-3 rounded-xl bg-[#F5F6FA] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#3E434E]">Strategic Objectives</span>
                  <button
                    type="button"
                    onClick={() => navigate('strategy')}
                    className="text-[11px] font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
                  >
                    Strategy
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(state.strategy.objectives ?? []).slice(0, 2).map((obj) => (
                    <div key={obj.id} className="bg-white border border-[#E6E8EE] rounded-lg px-3 py-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#111318] truncate">{obj.objective}</span>
                        <span className="font-mono-num font-bold text-[#111318] shrink-0">{obj.progress}%</span>
                      </div>
                      <div className="mt-1.5">
                        <ProgressBar value={obj.progress} max={100} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {dueTodayOrSoon.length === 0 ? (
              <p className="text-sm text-[#6A707C] py-2">No open tasks. Everything is clear.</p>
            ) : (
              <ul className="divide-y divide-[#ECEEF2]">
                {dueTodayOrSoon.map((task) => {
                  const overdue = isOverdue(task.dueDate);
                  const soon = isDueWithinDays(task.dueDate, 3);
                  return (
                    <li key={task.id} className="py-3 flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(task.id)}
                        aria-label={`Mark "${task.title}" complete`}
                        className="mt-0.5 w-5 h-5 rounded-md border border-[#CFD4DD] hover:border-[var(--brand-accent)] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        {task.status === 'Completed' && <Check className="w-3.5 h-3.5 text-[#15803D]" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[#111318] leading-snug">{task.title}</div>
                        <div className="text-xs text-[#6A707C] mt-0.5">
                          <span className={overdue ? 'text-[#DC2626] font-semibold' : soon ? 'text-[#D97706] font-medium' : ''}>
                            Due {formatShortDate(task.dueDate)}
                          </span>
                          {' · '}
                          <span>{task.project || 'General'}</span>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-1 rounded-md shrink-0 ${
                          task.status === 'Blocked'
                            ? 'bg-[#FEF2F2] text-[#DC2626]'
                            : task.status === 'In progress'
                              ? 'bg-[#EEF2FF] text-[#3730A3]'
                              : overdue
                                ? 'bg-[#FEF2F2] text-[#DC2626]'
                                : 'bg-[#F3F4F6] text-[#3E434E]'
                        }`}
                      >
                        {task.status === 'Blocked' ? 'Blocked' : task.status === 'In progress' ? 'In Progress' : overdue ? 'Overdue' : 'Not started'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );

      case 'content':
        return (
          <section key={id} className="surface-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <h2 className="text-[17px] font-bold text-[#111318]">Social Media Execution</h2>
                <p className="text-xs text-[#6A707C] mt-0.5">
                  Instagram (<strong>radaa.app</strong>) · TikTok (<strong>@radaa_app</strong>)
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openContentHqTab('stories')}
                  className="min-h-[34px] px-3 rounded-lg border border-[#E6E8EE] bg-white hover:bg-[#F5F6FA] text-xs font-semibold text-[#111318] cursor-pointer whitespace-nowrap"
                >
                  Stories
                </button>
                <button
                  type="button"
                  onClick={() => openContentHqTab('weekly')}
                  className="min-h-[34px] px-3 rounded-lg bg-[#111318] hover:bg-[#23262F] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  Weekly Calendar
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* TODAY */}
              <div className="rounded-xl bg-[#FAFBFD] border border-[#ECEEF2] p-3.5 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--brand-accent)]">
                  Today
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-white border border-[#E6E8EE] px-2.5 py-2">
                    <div className="text-[10px] text-[#6A707C]">Feed due</div>
                    <div className="text-lg font-extrabold font-mono-num text-[#111318]">
                      {todayScheduledContent.length}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-[#E6E8EE] px-2.5 py-2">
                    <div className="text-[10px] text-[#6A707C]">Stories</div>
                    <div className="text-lg font-extrabold font-mono-num text-[#2563EB]">
                      {socialWeekStats.todayStoryFrames}
                    </div>
                    <div className="text-[9px] text-[#6A707C]">
                      {socialWeekStats.todayStoriesCount} seq
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-[#E6E8EE] px-2.5 py-2">
                    <div className="text-[10px] text-[#6A707C]">Awaiting</div>
                    <div className="text-lg font-extrabold font-mono-num text-[#111318]">
                      {awaitingProduction.length}
                    </div>
                  </div>
                </div>
                {todayScheduledContent.length === 0 ? (
                  <p className="text-xs text-[#6A707C]">No feed posts left to publish today.</p>
                ) : (
                  <ul className="divide-y divide-[#ECEEF2]">
                    {todayScheduledContent.slice(0, 3).map((item) => (
                      <li key={item.id} className="py-1.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#111318] truncate">{item.title}</div>
                          <div className="text-[10px] text-[#6A707C]">
                            {item.platform} · {item.format}{item.scheduledTime ? ` · ${item.scheduledTime}` : ''}
                          </div>
                        </div>
                        <StatusText label={item.status} tone={contentStatusTone(item.status)} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* THIS WEEK */}
              <div className="rounded-xl bg-[#FAFBFD] border border-[#ECEEF2] p-3.5 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#3E434E]">
                  This Week
                </div>
                <div className="space-y-2.5">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-[#3E434E]">Feed &amp; video progress</span>
                      <span className="font-bold font-mono-num text-[#111318]">
                        {socialWeekStats.feedDone}/{socialWeekStats.feedTotal}
                      </span>
                    </div>
                    <ProgressBar value={socialWeekStats.feedDone} max={Math.max(1, socialWeekStats.feedTotal)} />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-[#3E434E]">Stories progress</span>
                      <span className="font-bold font-mono-num text-[#111318]">
                        {socialWeekStats.weekStoriesDone}/{socialWeekStats.weekStoriesTotal}
                      </span>
                    </div>
                    <ProgressBar value={socialWeekStats.weekStoriesDone} max={Math.max(1, socialWeekStats.weekStoriesTotal)} />
                  </div>
                </div>
                {upcomingContent.length === 0 ? (
                  <p className="text-xs text-[#6A707C]">Schedule upcoming posts in Weekly Calendar.</p>
                ) : (
                  <ul className="divide-y divide-[#ECEEF2]">
                    {upcomingContent.slice(0, 3).map((item) => (
                      <li key={item.id} className="py-1.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#111318] truncate">{item.title}</div>
                          <div className="text-[10px] text-[#6A707C]">
                            {item.platform} · {formatShortDate(item.scheduledDate || item.plannedDate)}
                          </div>
                        </div>
                        <StatusText label={item.status} tone={contentStatusTone(item.status)} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        );

      case 'campaigns':
        return (
          <section key={id} className="surface-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="text-[17px] font-bold text-[#111318]">Campaigns &amp; Concepts</h2>
              <button
                type="button"
                onClick={() => navigate('campaigns')}
                className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
              >
                View All
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {state.campaigns.slice(0, 6).map((camp) => (
                <button
                  key={camp.id}
                  type="button"
                  onClick={() => navigate('campaigns')}
                  className="text-left p-3.5 rounded-xl border border-[#ECEEF2] bg-[#FAFBFD] hover:bg-[#F1F4FA] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#6A707C]">
                      {camp.isSignature ? 'Signature concept' : 'Growth sprint'}
                    </span>
                    <StatusText
                      label={camp.status}
                      tone={camp.status === 'Active' ? 'positive' : camp.status === 'Planned' ? 'accent' : 'neutral'}
                    />
                  </div>
                  <div className="text-sm font-bold text-[#111318] mt-1 truncate">{camp.name}</div>
                  <div className="text-xs text-[#6A707C] mt-1 truncate">
                    {formatShortDate(camp.startDate)} – {formatShortDate(camp.endDate)}
                  </div>
                </button>
              ))}
            </div>
          </section>
        );

      case 'partnerships':
        return (
          <section key={id} className="surface-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="text-[17px] font-bold text-[#111318]">Partnership Follow-Ups</h2>
              <button
                type="button"
                onClick={() => navigate('partnerships')}
                className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
              >
                CRM
              </button>
            </div>
            <ul className="divide-y divide-[#ECEEF2]">
              {partnerFollowUps.map((p) => (
                <li key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#111318] truncate">{p.organization}</div>
                    <div className="text-xs text-[#6A707C] truncate mt-0.5">
                      {p.category} · Follow-up: {p.nextFollowUp ? formatShortDate(p.nextFollowUp) : 'Unscheduled'}
                    </div>
                  </div>
                  <StatusText label={p.stage} tone={partnerStageTone(p.stage)} />
                </li>
              ))}
            </ul>
          </section>
        );

      case 'product':
        return (
          <section key={id} className="surface-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="text-[17px] font-bold text-[#111318]">Product Ecosystem</h2>
              <button
                type="button"
                onClick={() => navigate('product')}
                className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
              >
                Open Board
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {areaStats.map((row) => (
                <div key={row.area} className="p-3 rounded-xl bg-[#F5F6FA]">
                  <div className="text-xs font-bold text-[#111318] truncate">{row.area}</div>
                  <div className="text-xl font-bold text-[#111318] tabular-nums mt-1">{row.total}</div>
                  <div className="text-[11px] text-[#6A707C] mt-0.5">
                    {row.active} active · {row.released} live
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'business':
        return (
          <section key={id} className="space-y-3">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h2 className="text-[17px] font-bold text-[#111318]">Revenue &amp; Cashbook</h2>
              <button
                type="button"
                onClick={() => navigate('business')}
                className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
              >
                Ledger
              </button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              <KpiTile
                label="Actual revenue"
                value={formatKes(businessSummary.actual)}
                subtext="Verified cash collected"
                icon={<Briefcase className="w-4 h-4" />}
                tone="positive"
                onClick={() => navigate('business')}
              />
              <KpiTile
                label="Potential / mo"
                value={formatKes(businessSummary.potentialMonthly)}
                subtext="Projected streams"
                icon={<TrendingUp className="w-4 h-4" />}
                tone="accent"
                onClick={() => navigate('business')}
              />
              <KpiTile
                label="Expenses"
                value={formatKes(businessSummary.expenses)}
                subtext={`${state.expenses.length} entries`}
                icon={<Receipt className="w-4 h-4" />}
                tone="danger"
                onClick={() => navigate('business')}
              />
              <KpiTile
                label="Streams"
                value={state.revenueStreams.length}
                subtext={`${businessSummary.activeStreams} active/testing`}
                icon={<BarChart3 className="w-4 h-4" />}
                tone="neutral"
                onClick={() => navigate('business')}
              />
            </div>
          </section>
        );

      case 'chart':
        return (
          <section key={id} className="surface-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-[17px] font-bold text-[#111318]">Channel Progress</h2>
                <p className="text-xs text-[#6A707C] mt-0.5">Actual vs 30 Dec 2026 target</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('analytics')}
                className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
              >
                Insights
              </button>
            </div>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF2" vertical={false} />
                  <XAxis dataKey="channel" tick={{ fontSize: 12, fill: '#6A707C' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#6A707C' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E6E8EE',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="current" name="Current" fill="var(--brand-accent)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="target" name="30 Dec Target" fill="#E6E8EE" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        );

      case 'activity':
        return (
          <section key={id} className="surface-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#6A707C]" />
                <h2 className="text-[17px] font-bold text-[#111318]">Recent Activity</h2>
              </div>
              <span className="text-xs text-[#6A707C]">{state.activity.length} logged</span>
            </div>
            {state.activity.length === 0 ? (
              <p className="text-sm text-[#6A707C] py-3">Changes across departments will appear here.</p>
            ) : (
              <ul className="divide-y divide-[#ECEEF2]">
                {state.activity.slice(0, 6).map((entry) => (
                  <li key={entry.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm text-[#111318]">
                        <span className="font-semibold">{entry.action}</span>{' '}
                        <span className="text-[#6A707C]">· {entry.entity}</span>
                      </div>
                      <div className="text-xs text-[#6A707C] truncate mt-0.5">{entry.detail}</div>
                    </div>
                    <span className="text-[11px] font-medium text-[#6A707C] shrink-0">
                      {formatRelativeTimestamp(entry.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-5">
      {widgetOrder.map((id) => renderWidget(id))}

      <Modal
        open={metricsModalOpen}
        onClose={() => setMetricsModalOpen(false)}
        title="Log growth snapshot"
        subtitle="Manual baseline kept separate from live Windsor metrics."
        footer={
          <>
            <SecondaryButton onClick={() => setMetricsModalOpen(false)}>Cancel</SecondaryButton>
            <PrimaryButton type="submit" form="dash-metrics-form">
              Save metrics
            </PrimaryButton>
          </>
        }
      >
        <form id="dash-metrics-form" onSubmit={handleSaveMetrics} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <FieldLabel htmlFor="qm-date" required>
                Snapshot date
              </FieldLabel>
              <input
                id="qm-date"
                type="date"
                value={metricsDate}
                onChange={(e) => setMetricsDate(e.target.value)}
                className={inputClass}
                required
              />
            </div>
            <div>
              <FieldLabel htmlFor="qm-ig">Instagram</FieldLabel>
              <input
                id="qm-ig"
                type="number"
                min="0"
                value={formIg}
                onChange={(e) => setFormIg(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="qm-tt">TikTok</FieldLabel>
              <input
                id="qm-tt"
                type="number"
                min="0"
                value={formTt}
                onChange={(e) => setFormTt(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="qm-x">X followers</FieldLabel>
              <input
                id="qm-x"
                type="number"
                min="0"
                value={formX}
                onChange={(e) => setFormX(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="qm-reg">App signups</FieldLabel>
              <input
                id="qm-reg"
                type="number"
                min="0"
                value={formReg}
                onChange={(e) => setFormReg(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <ExpandableDetails label="Add details" hint="MAU & 30 Dec targets">
            <div>
              <FieldLabel htmlFor="qm-mau">Monthly Active Users (MAU)</FieldLabel>
              <input
                id="qm-mau"
                type="number"
                min="0"
                value={formMau}
                onChange={(e) => setFormMau(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="qm-tig">IG target (30 Dec)</FieldLabel>
                <input
                  id="qm-tig"
                  type="number"
                  min="0"
                  value={formTargetIg}
                  onChange={(e) => setFormTargetIg(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="qm-ttt">TikTok target (30 Dec)</FieldLabel>
                <input
                  id="qm-ttt"
                  type="number"
                  min="0"
                  value={formTargetTt}
                  onChange={(e) => setFormTargetTt(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="qm-tx">X target (30 Dec)</FieldLabel>
                <input
                  id="qm-tx"
                  type="number"
                  min="0"
                  value={formTargetX}
                  onChange={(e) => setFormTargetX(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="qm-treg">Signups target (30 Dec)</FieldLabel>
                <input
                  id="qm-treg"
                  type="number"
                  min="0"
                  value={formTargetReg}
                  onChange={(e) => setFormTargetReg(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </ExpandableDetails>

          {metricsError && <p className="text-xs font-medium text-red-600">{metricsError}</p>}
        </form>
      </Modal>

      <BannerManagerModal
        open={bannerManagerOpen}
        onClose={() => setBannerManagerOpen(false)}
      />
    </div>
  );
}
