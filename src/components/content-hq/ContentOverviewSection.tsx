import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Lightbulb,
  Megaphone,
  Plus,
  SearchCheck,
} from 'lucide-react';
import {
  CONTENT_OBJECTIVES,
  EDITORIAL_SERIES_LIST,
  getItemPlatforms,
  isAwaitingResearch,
  PRODUCTION_STAGES,
  resolveContentStage,
} from '../../data/contentHqSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type { ContentItem } from '../../types/growth';
import { formatRelativeTimestamp, formatShortDate, getTodayISO } from '../../utils/dates';
import { EmptyState, KpiTile, PrimaryButton, SecondaryButton } from '../ui/Primitives';

interface ContentOverviewSectionProps {
  onNewIdea: () => void;
  onNewEditorial: () => void;
  onEditItem: (item: ContentItem) => void;
  onSwitchTab: (tab: 'overview' | 'spots' | 'ideas' | 'board' | 'library' | 'guidelines') => void;
}

type PerfGroupBy = 'platform' | 'series' | 'objective' | 'period';

export function ContentOverviewSection({
  onNewIdea,
  onNewEditorial,
  onEditItem,
  onSwitchTab,
}: ContentOverviewSectionProps) {
  const { state, navigate, openQuickCreate, analyticsLive } = useGrowth();
  const [perfGroup, setPerfGroup] = useState<PerfGroupBy>('platform');

  const activeItems = useMemo(() => state.content.filter((c) => !c.archived), [state.content]);
  const todayIso = getTodayISO();

  const stats = useMemo(() => {
    const totalIdeas = activeItems.filter((c) => resolveContentStage(c) === 'Idea').length;
    const awaitingResearch = activeItems.filter(isAwaitingResearch).length;
    const inProduction = activeItems.filter((c) => {
      const s = resolveContentStage(c);
      return s === 'Research' || s === 'Verification' || s === 'Design' || s === 'Review';
    }).length;
    const scheduled = activeItems.filter((c) => resolveContentStage(c) === 'Scheduled').length;
    const published = activeItems.filter((c) => resolveContentStage(c) === 'Published').length;
    return { totalIdeas, awaitingResearch, inProduction, scheduled, published };
  }, [activeItems]);

  const upcomingSchedule = useMemo(() => {
    return activeItems
      .filter((c) => {
        const st = resolveContentStage(c);
        const dt = c.scheduledDate || c.plannedDate;
        return st === 'Scheduled' || (dt && dt >= todayIso && st !== 'Published');
      })
      .sort((a, b) => (a.scheduledDate || a.plannedDate || '9999').localeCompare(b.scheduledDate || b.plannedDate || '9999'))
      .slice(0, 6);
  }, [activeItems, todayIso]);

  const recentlyUpdated = useMemo(() => {
    return [...state.content]
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
      .slice(0, 6);
  }, [state.content]);

  const pipelineCounts = useMemo(() => {
    return PRODUCTION_STAGES.map((stage) => ({
      stage,
      count: activeItems.filter((c) => resolveContentStage(c) === stage).length,
    }));
  }, [activeItems]);

  const maxPipeline = Math.max(1, ...pipelineCounts.map((p) => p.count));

  const platformCounts = useMemo(() => {
    const map = new Map<string, number>();
    activeItems.forEach((c) => {
      getItemPlatforms(c).forEach((p) => {
        map.set(p, (map.get(p) ?? 0) + 1);
      });
    });
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [activeItems]);

  const maxPlatform = Math.max(1, ...platformCounts.map(([, c]) => c));

  // Manual performance roll-up (strictly non-fabricated: only sums recorded numbers)
  const perfSummary = useMemo(() => {
    type Bucket = {
      key: string;
      count: number;
      withData: number;
      views: number;
      reach: number;
      engagement: number;
      shares: number;
      saves: number;
      clicks: number;
      conversions: number;
    };
    const buckets = new Map<string, Bucket>();
    const ensure = (k: string): Bucket => {
      let b = buckets.get(k);
      if (!b) {
        b = { key: k, count: 0, withData: 0, views: 0, reach: 0, engagement: 0, shares: 0, saves: 0, clicks: 0, conversions: 0 };
        buckets.set(k, b);
      }
      return b;
    };

    const publishedOrMeasured = state.content.filter((c) => {
      const p = c.performance;
      return (
        c.status === 'Published' ||
        (p.views ?? 0) > 0 ||
        p.reach > 0 ||
        p.engagement > 0 ||
        p.saves > 0 ||
        p.shares > 0 ||
        p.linkClicks > 0 ||
        (p.appConversions ?? 0) > 0
      );
    });

    publishedOrMeasured.forEach((c) => {
      const p = c.performance;
      const hasNum =
        (p.views ?? 0) > 0 ||
        p.reach > 0 ||
        p.engagement > 0 ||
        p.saves > 0 ||
        p.shares > 0 ||
        p.linkClicks > 0 ||
        (p.appConversions ?? 0) > 0;
      const keys =
        perfGroup === 'platform'
          ? getItemPlatforms(c)
          : perfGroup === 'series'
            ? [c.editorialSeries || c.show || 'General']
            : perfGroup === 'objective'
              ? [c.objective || 'Unassigned']
              : [(c.publishedDate || c.scheduledDate || c.plannedDate || '').slice(0, 7) || 'Undated'];
      keys.forEach((k) => {
        const b = ensure(k);
        b.count += 1;
        if (hasNum) b.withData += 1;
        b.views += p.views ?? 0;
        b.reach += p.reach;
        b.engagement += p.engagement;
        b.shares += p.shares;
        b.saves += p.saves;
        b.clicks += p.linkClicks;
        b.conversions += p.appConversions ?? 0;
      });
    });

    if (perfGroup === 'series') {
      EDITORIAL_SERIES_LIST.forEach((s) => ensure(s));
    } else if (perfGroup === 'objective') {
      CONTENT_OBJECTIVES.forEach((o) => ensure(o));
    }

    return [...buckets.values()].sort((a, b) => b.reach + b.views - (a.reach + a.views) || b.count - a.count);
  }, [state.content, perfGroup]);

  const igLive = analyticsLive.payload?.sources?.instagram;
  const ttLive = analyticsLive.payload?.sources?.tiktok_organic;

  return (
    <div className="space-y-6">
      {/* Quick Actions Bar */}
      <div className="bg-white border border-[#E3E6EB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#0C0D0F]">Editorial &amp; Content Operations</h2>
          <p className="text-xs text-[#626975] mt-0.5">
            {activeItems.length} active records · {state.venues?.length ?? 0} tracked venues · Linked directly to Content Calendar
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SecondaryButton onClick={() => openQuickCreate('campaign')}>
            <Megaphone className="w-4 h-4" /> Campaign
          </SecondaryButton>
          <SecondaryButton onClick={onNewEditorial}>
            <SearchCheck className="w-4 h-4" /> Editorial feature
          </SecondaryButton>
          <PrimaryButton onClick={onNewIdea}>
            <Plus className="w-4 h-4" /> New idea
          </PrimaryButton>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <KpiTile
          label="Content ideas"
          value={stats.totalIdeas}
          subtext="Stage: Idea"
          icon={<Lightbulb className="w-4 h-4" />}
          onClick={() => onSwitchTab('ideas')}
        />
        <KpiTile
          label="Awaiting research"
          value={stats.awaitingResearch}
          subtext="Needs verification"
          icon={<SearchCheck className="w-4 h-4" />}
          tone={stats.awaitingResearch > 0 ? 'warning' : 'neutral'}
          onClick={() => onSwitchTab('spots')}
        />
        <KpiTile
          label="In production"
          value={stats.inProduction}
          subtext="Research to Review"
          icon={<FileText className="w-4 h-4" />}
          tone="accent"
          onClick={() => onSwitchTab('board')}
        />
        <KpiTile
          label="Scheduled"
          value={stats.scheduled}
          subtext="Synced to Calendar"
          icon={<CalendarDays className="w-4 h-4" />}
          onClick={() => navigate('planner')}
        />
        <KpiTile
          label="Published"
          value={stats.published}
          subtext="Logged releases"
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone={stats.published > 0 ? 'positive' : 'neutral'}
          onClick={() => onSwitchTab('library')}
        />
      </div>

      {/* Pipeline Overview & Platform Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#0C0D0F]">Content Pipeline</h3>
              <p className="text-xs text-[#626975]">Active items by production stage</p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchTab('board')}
              className="text-xs font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Open board <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-3 mt-auto">
            {pipelineCounts.map(({ stage, count }) => (
              <div key={stage} className="grid grid-cols-[100px_1fr_32px] items-center gap-3 text-xs">
                <span className="font-medium text-[#3F444D] truncate">{stage}</span>
                <div className="h-2 rounded-full bg-[#ECEEF2] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: count === 0 ? '0%' : `${Math.max(4, Math.round((count / maxPipeline) * 100))}%`,
                      backgroundColor:
                        stage === 'Published'
                          ? '#15803D'
                          : stage === 'Scheduled'
                            ? 'var(--brand-accent)'
                            : '#3F444D',
                    }}
                  />
                </div>
                <span className="font-mono-num font-semibold text-[#0C0D0F] text-right">{count}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#0C0D0F]">Platform Distribution</h3>
              <p className="text-xs text-[#626975]">Includes multi-platform content targets</p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchTab('library')}
              className="text-xs font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Library <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {platformCounts.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#626975]">No content records yet.</div>
          ) : (
            <div className="space-y-3 mt-auto">
              {platformCounts.map(([plat, count]) => (
                <div key={plat} className="grid grid-cols-[100px_1fr_32px] items-center gap-3 text-xs">
                  <span className="font-medium text-[#3F444D] truncate">{plat}</span>
                  <div className="h-2 rounded-full bg-[#ECEEF2] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--brand-accent)] transition-all duration-300"
                      style={{ width: `${Math.max(4, Math.round((count / maxPlatform) * 100))}%` }}
                    />
                  </div>
                  <span className="font-mono-num font-semibold text-[#0C0D0F] text-right">{count}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Upcoming Publishing Schedule & Recently Updated */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white border border-[#E3E6EB] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#ECEEF2] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0C0D0F]">Upcoming Publishing Schedule</h3>
              <p className="text-xs text-[#626975]">Scheduled &amp; upcoming dated items</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('planner')}
              className="text-xs font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              Calendar <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {upcomingSchedule.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-xs text-[#626975]">
                No upcoming scheduled posts yet. Move an item to Scheduled on the Production Board to place it on the calendar.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#ECEEF2]">
              {upcomingSchedule.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onEditItem(item)}
                  className="w-full px-5 py-3 text-left hover:bg-[#F8F9FA] flex items-start justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0C0D0F] truncate">{item.title}</div>
                    <div className="text-xs text-[#626975] mt-0.5 flex flex-wrap items-center gap-x-1.5">
                      <span>{getItemPlatforms(item).join(', ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{resolveContentStage(item)}</span>
                      {item.editorialSeries && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--brand-accent)] font-medium">{item.editorialSeries}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="text-xs font-mono-num font-medium text-[#3F444D] shrink-0 whitespace-nowrap">
                    {formatShortDate(item.scheduledDate || item.plannedDate)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-[#E3E6EB] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#ECEEF2] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0C0D0F]">Recently Updated</h3>
              <p className="text-xs text-[#626975]">Latest edits across ideas, research &amp; drafts</p>
            </div>
            <Clock className="w-4 h-4 text-[#626975] shrink-0" />
          </div>
          {recentlyUpdated.length === 0 ? (
            <EmptyState
              title="No content yet"
              description="Capture your first idea or editorial feature to start building the pipeline."
              action={<PrimaryButton onClick={onNewIdea}>Create first idea</PrimaryButton>}
            />
          ) : (
            <div className="divide-y divide-[#ECEEF2]">
              {recentlyUpdated.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onEditItem(item)}
                  className="w-full px-5 py-3 text-left hover:bg-[#F8F9FA] flex items-start justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0C0D0F] truncate">{item.title}</div>
                    <div className="text-xs text-[#626975] mt-0.5 flex flex-wrap items-center gap-x-1.5">
                      <span>{resolveContentStage(item)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.platform}</span>
                      {item.editorialSeries && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.editorialSeries}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono-num text-[#626975] shrink-0 whitespace-nowrap">
                    {formatRelativeTimestamp(item.updatedAt)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Performance & Measurement (Manual Post Logs vs Connected Analytics) */}
      <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0C0D0F]">Performance &amp; Measurement</h3>
            <p className="text-xs text-[#626975] mt-0.5">
              Manually logged post metrics (kept separate from live Windsor.ai / GA4 analytics). Missing values are never fabricated.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 bg-[#ECEEF2] rounded-lg">
              {([
                ['platform', 'Platform'],
                ['series', 'Series'],
                ['objective', 'Objective'],
                ['period', 'Period'],
              ] as Array<[PerfGroupBy, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPerfGroup(id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    perfGroup === id ? 'bg-white text-[#0C0D0F] shadow-sm' : 'text-[#3F444D] hover:text-[#0C0D0F]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <SecondaryButton onClick={() => navigate('analytics')}>
              <BarChart3 className="w-4 h-4" /> Full analytics
            </SecondaryButton>
          </div>
        </div>

        {/* Connected Live Snapshot (read-only reference, clearly separated from manual post logs) */}
        <div className="rounded-lg bg-[#F5F6FA] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#3F444D]">
          <span>
            <strong className="text-[#0C0D0F]">Connected analytics (Windsor.ai):</strong>{' '}
            {analyticsLive.hasToken ? (
              <>
                IG {igLive?.status === 'connected' ? 'live' : 'pending'} · TikTok{' '}
                {ttLive?.status === 'connected' ? 'live' : 'pending'} · GA4{' '}
                {analyticsLive.ga4Report?.status === 'connected' ? 'live' : 'pending'}
              </>
            ) : (
              'Locked — enter founder token in Insights & Analytics to inspect live channel data.'
            )}
          </span>
          <button
            type="button"
            onClick={() => navigate('analytics')}
            className="font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer whitespace-nowrap"
          >
            Open live analytics
          </button>
        </div>

        {perfSummary.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#626975]">
            No published posts or logged performance figures yet. When you publish content and record metrics inside a post, roll-ups will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E3E6EB] text-[#626975]">
                  <th className="py-2 pr-3 font-semibold">{perfGroup === 'platform' ? 'Platform' : perfGroup === 'series' ? 'Editorial series' : perfGroup === 'objective' ? 'Objective' : 'Month'}</th>
                  <th className="py-2 px-2 font-semibold text-right">Posts</th>
                  <th className="py-2 px-2 font-semibold text-right">Views</th>
                  <th className="py-2 px-2 font-semibold text-right">Reach</th>
                  <th className="py-2 px-2 font-semibold text-right">Engagement</th>
                  <th className="py-2 px-2 font-semibold text-right">Shares</th>
                  <th className="py-2 px-2 font-semibold text-right">Saves</th>
                  <th className="py-2 px-2 font-semibold text-right">Clicks</th>
                  <th className="py-2 pl-2 font-semibold text-right">Conv.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF2] font-mono-num">
                {perfSummary.map((row) => (
                  <tr key={row.key} className="hover:bg-[#F8F9FA]">
                    <td className="py-2.5 pr-3 font-sans font-medium text-[#0C0D0F] whitespace-nowrap">{row.key}</td>
                    <td className="py-2.5 px-2 text-right text-[#3F444D]">{row.count}</td>
                    <td className="py-2.5 px-2 text-right text-[#0C0D0F]">{row.withData > 0 ? row.views.toLocaleString() : '—'}</td>
                    <td className="py-2.5 px-2 text-right text-[#0C0D0F]">{row.withData > 0 ? row.reach.toLocaleString() : '—'}</td>
                    <td className="py-2.5 px-2 text-right text-[#0C0D0F]">{row.withData > 0 ? row.engagement.toLocaleString() : '—'}</td>
                    <td className="py-2.5 px-2 text-right text-[#3F444D]">{row.withData > 0 ? row.shares.toLocaleString() : '—'}</td>
                    <td className="py-2.5 px-2 text-right text-[#3F444D]">{row.withData > 0 ? row.saves.toLocaleString() : '—'}</td>
                    <td className="py-2.5 px-2 text-right text-[#3F444D]">{row.withData > 0 ? row.clicks.toLocaleString() : '—'}</td>
                    <td className="py-2.5 pl-2 text-right text-[#3F444D]">{row.withData > 0 ? row.conversions.toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
