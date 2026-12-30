import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Layers,
  TrendingUp,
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
import {
  addDaysISO,
  formatWeekRangeLabel,
  getMondayOfWeekISO,
  getWeekDatesISO,
  inferRecurringSeries,
  RECURRING_SERIES_LIST,
  resolveWorkflowStage,
} from '../../data/weeklySocialSeeds';
import { useGrowth } from '../../store/useGrowthStore';
import type { ContentItem, StorySequence } from '../../types/growth';
import { formatShortDate, getTodayISO } from '../../utils/dates';
import { ProgressBar, SecondaryButton } from '../ui/Primitives';

interface WeeklyPerformanceSectionProps {
  onEditFeed: (item: ContentItem) => void;
  onEditStory: (seq: StorySequence) => void;
}

export function WeeklyPerformanceSection({ onEditFeed, onEditStory }: WeeklyPerformanceSectionProps) {
  const { state, analyticsLive, navigate } = useGrowth();
  const today = getTodayISO();
  const [weekMonday, setWeekMonday] = useState(() => getMondayOfWeekISO(today));
  const weekDates = useMemo(() => getWeekDatesISO(weekMonday), [weekMonday]);
  const weekEnd = weekDates[6];

  const isInWeek = (d?: string) => Boolean(d && d >= weekMonday && d <= weekEnd);

  const weeklyMetrics = useMemo(() => {
    const active = state.content.filter((c) => !c.archived);
    const stories = state.storySequences ?? [];

    const plannedFeed = active.filter((c) => isInWeek(c.scheduledDate || c.plannedDate));
    const publishedFeed = active.filter((c) => {
      const ws = resolveWorkflowStage(c);
      return (ws === 'PUBLISHED' || ws === 'REVIEWED') && isInWeek(c.publishedDate || c.scheduledDate || c.plannedDate);
    });

    const plannedStories = stories.filter((s) => isInWeek(s.scheduledDate));
    const publishedStories = stories.filter(
      (s) => (s.status === 'Published' || s.status === 'Reviewed') && isInWeek(s.publishedDate || s.scheduledDate)
    );

    const igPosts = publishedFeed.filter((c) => c.platform === 'Instagram').length;
    const ttPosts = publishedFeed.filter((c) => c.platform === 'TikTok').length;

    const scoreItem = (c: ContentItem) =>
      (c.performance.views ?? 0) + c.performance.reach + c.performance.engagement * 3 + c.performance.saves * 4 + c.performance.shares * 4;

    const allWithPerf = active.filter(
      (c) =>
        (c.performance.views ?? 0) > 0 ||
        c.performance.reach > 0 ||
        c.performance.engagement > 0 ||
        c.performance.saves > 0 ||
        c.performance.shares > 0
    );

    const bestPost = [...allWithPerf].sort((a, b) => scoreItem(b) - scoreItem(a))[0] ?? null;

    // Pillar engagement summary
    const pillarTotals = new Map<string, { pillar: string; engagement: number; views: number; posts: number }>();
    RECURRING_SERIES_LIST.forEach((p) => pillarTotals.set(p, { pillar: p, engagement: 0, views: 0, posts: 0 }));
    active.forEach((c) => {
      const p = inferRecurringSeries(c);
      if (!p) return;
      const entry = pillarTotals.get(p) ?? { pillar: p, engagement: 0, views: 0, posts: 0 };
      entry.posts += 1;
      entry.engagement += c.performance.engagement + c.performance.saves + c.performance.shares;
      entry.views += (c.performance.views ?? 0) + c.performance.reach;
      pillarTotals.set(p, entry);
    });
    const bestPillar = [...pillarTotals.values()]
      .filter((p) => p.engagement > 0 || p.views > 0)
      .sort((a, b) => b.engagement - a.engagement || b.views - a.views)[0] ?? null;

    // 4-week trend (manual logs only)
    const trendData = [-3, -2, -1, 0].map((offset) => {
      const mon = addDaysISO(weekMonday, offset * 7);
      const sun = addDaysISO(mon, 6);
      const feedPub = active.filter((c) => {
        const d = c.publishedDate || c.scheduledDate || c.plannedDate;
        const ws = resolveWorkflowStage(c);
        return Boolean(d && d >= mon && d <= sun && (ws === 'PUBLISHED' || ws === 'REVIEWED'));
      });
      const storyPub = stories.filter((s) => {
        const d = s.publishedDate || s.scheduledDate;
        return Boolean(d && d >= mon && d <= sun && (s.status === 'Published' || s.status === 'Reviewed'));
      });
      const views =
        feedPub.reduce((sum, c) => sum + (c.performance.views ?? 0) + c.performance.reach, 0) +
        storyPub.reduce((sum, s) => sum + s.performance.views, 0);
      return {
        week: formatShortDate(mon),
        published: feedPub.length + storyPub.length,
        views,
      };
    });

    const storyViews = publishedStories.reduce((s, seq) => s + seq.performance.views, 0);
    const storyReplies = publishedStories.reduce((s, seq) => s + seq.performance.replies, 0);

    return {
      plannedFeedCount: plannedFeed.length,
      publishedFeedCount: publishedFeed.length,
      plannedStoriesCount: plannedStories.length,
      publishedStoriesCount: publishedStories.length,
      igPosts,
      ttPosts,
      bestPost,
      bestPillar,
      trendData,
      storyViews,
      storyReplies,
      publishedFeed,
      publishedStories,
    };
  }, [state.content, state.storySequences, weekMonday, weekEnd]);

  const igLive = analyticsLive.payload?.sources?.instagram;
  const ttLive = analyticsLive.payload?.sources?.tiktok_organic;

  return (
    <div className="space-y-5">
      {/* Header + Week Switcher */}
      <section className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 bg-[#F1F4FA] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setWeekMonday(addDaysISO(weekMonday, -7))}
              aria-label="Previous week"
              className="w-8 h-8 rounded-lg hover:bg-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekMonday(getMondayOfWeekISO(today))}
              className="px-3 h-8 rounded-lg bg-white text-xs font-bold text-[#111318] shadow-sm cursor-pointer"
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => setWeekMonday(addDaysISO(weekMonday, 7))}
              aria-label="Next week"
              className="w-8 h-8 rounded-lg hover:bg-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div>
            <div className="text-sm font-bold text-[#111318]">{formatWeekRangeLabel(weekMonday)}</div>
            <div className="text-[11px] text-[#6A707C]">Manually logged post &amp; Story results · Never fabricated</div>
          </div>
        </div>

        <SecondaryButton onClick={() => navigate('analytics')}>
          <BarChart3 className="w-4 h-4" /> Connected live analytics
        </SecondaryButton>
      </section>

      {/* Distinction Banner: Live vs Manual */}
      <div className="rounded-xl border border-[#E6E8EE] bg-[#F5F6FA] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#3E434E]">
        <span>
          <strong className="text-[#111318]">Verified live integrations (Windsor.ai):</strong>{' '}
          {analyticsLive.hasToken
            ? `IG ${igLive?.status === 'connected' ? 'connected' : 'pending'} · TikTok ${ttLive?.status === 'connected' ? 'connected' : 'pending'} · GA4 ${analyticsLive.ga4Report?.status === 'connected' ? 'connected' : 'pending'}`
            : 'Locked — enter founder token in Insights & Analytics. Below metrics are manual entries only.'}
        </span>
        <button
          type="button"
          onClick={() => navigate('analytics')}
          className="font-bold text-[var(--brand-accent)] inline-flex items-center gap-1 hover:underline cursor-pointer"
        >
          Insights <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Weekly KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="surface-card p-4 space-y-2">
          <div className="text-[11px] font-semibold text-[#6A707C]">Feed posts published</div>
          <div className="text-2xl font-extrabold font-mono-num text-[#111318]">
            {weeklyMetrics.publishedFeedCount}
            <span className="text-sm font-semibold text-[#6A707C]"> / {weeklyMetrics.plannedFeedCount}</span>
          </div>
          <ProgressBar value={weeklyMetrics.publishedFeedCount} max={Math.max(1, weeklyMetrics.plannedFeedCount)} />
        </div>

        <div className="surface-card p-4 space-y-2">
          <div className="text-[11px] font-semibold text-[#6A707C]">Stories published</div>
          <div className="text-2xl font-extrabold font-mono-num text-[#111318]">
            {weeklyMetrics.publishedStoriesCount}
            <span className="text-sm font-semibold text-[#6A707C]"> / {weeklyMetrics.plannedStoriesCount}</span>
          </div>
          <ProgressBar value={weeklyMetrics.publishedStoriesCount} max={Math.max(1, weeklyMetrics.plannedStoriesCount)} />
        </div>

        <div className="surface-card p-4 space-y-1">
          <div className="text-[11px] font-semibold text-[#6A707C]">Platform activity</div>
          <div className="text-sm font-bold text-[#111318] pt-1">
            Instagram: <span className="font-mono-num">{weeklyMetrics.igPosts}</span> posts
          </div>
          <div className="text-sm font-bold text-[#111318]">
            TikTok: <span className="font-mono-num">{weeklyMetrics.ttPosts}</span> posts
          </div>
          <div className="text-[11px] text-[#6A707C]">
            Story views logged: {weeklyMetrics.storyViews.toLocaleString()} · {weeklyMetrics.storyReplies} replies
          </div>
        </div>

        <div className="surface-card p-4 space-y-1">
          <div className="text-[11px] font-semibold text-[#6A707C]">Best pillar (logged)</div>
          <div className="text-sm font-bold text-[#111318] pt-1 truncate">
            {weeklyMetrics.bestPillar ? weeklyMetrics.bestPillar.pillar : 'No results logged yet'}
          </div>
          <div className="text-[11px] text-[#6A707C]">
            {weeklyMetrics.bestPillar
              ? `${weeklyMetrics.bestPillar.engagement.toLocaleString()} eng/saves/shares`
              : 'Record metrics on published posts'}
          </div>
        </div>
      </div>

      {/* Best Post + 4-Week Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="surface-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[var(--brand-accent)]" />
            <h3 className="text-sm font-bold text-[#111318]">4-Week Published Trend (Manual)</h3>
          </div>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyMetrics.trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF2" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#6A707C' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6A707C' }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="published" name="Published items" fill="#E85000" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-card p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#111318]">Best-Performing Content (Manual Logs)</h3>
          {weeklyMetrics.bestPost ? (
            <div className="rounded-xl border border-[#E6E8EE] bg-[#FAFBFD] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[var(--brand-accent)]">{weeklyMetrics.bestPost.platform} · {weeklyMetrics.bestPost.format}</span>
                <button
                  type="button"
                  onClick={() => onEditFeed(weeklyMetrics.bestPost!)}
                  className="font-semibold text-[#111318] hover:text-[var(--brand-accent)] cursor-pointer"
                >
                  Open post
                </button>
              </div>
              <div className="text-sm font-bold text-[#111318]">{weeklyMetrics.bestPost.title}</div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#ECEEF2] text-xs font-mono-num">
                <div>
                  <div className="text-[10px] font-sans text-[#6A707C]">Views / Reach</div>
                  <div className="font-bold text-[#111318]">
                    {((weeklyMetrics.bestPost.performance.views ?? 0) + weeklyMetrics.bestPost.performance.reach).toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-sans text-[#6A707C]">Saves</div>
                  <div className="font-bold text-[#111318]">{weeklyMetrics.bestPost.performance.saves.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-[10px] font-sans text-[#6A707C]">Shares</div>
                  <div className="font-bold text-[#111318]">{weeklyMetrics.bestPost.performance.shares.toLocaleString()}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-[#6A707C]">
              No manual performance results logged yet. Click any published post or Story below to record views, likes, shares, saves, replies, or link clicks.
            </div>
          )}

          {/* Published items ready for manual metric logging */}
          <div className="space-y-2 pt-2 border-t border-[#ECEEF2]">
            <div className="text-[11px] font-bold uppercase tracking-wide text-[#6A707C]">
              This week&apos;s published posts &amp; Stories
            </div>
            {weeklyMetrics.publishedFeed.length === 0 && weeklyMetrics.publishedStories.length === 0 ? (
              <p className="text-xs text-[#6A707C]">Nothing marked published in this week yet.</p>
            ) : (
              <ul className="divide-y divide-[#ECEEF2]">
                {weeklyMetrics.publishedFeed.map((post) => (
                  <li key={post.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#111318] truncate">{post.title}</div>
                      <div className="text-[10px] text-[#6A707C]">{post.platform} · {post.performance.views || post.performance.reach} views/reach</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditFeed(post)}
                      className="text-[11px] font-semibold text-[var(--brand-accent)] shrink-0 cursor-pointer"
                    >
                      Log results
                    </button>
                  </li>
                ))}
                {weeklyMetrics.publishedStories.map((seq) => (
                  <li key={seq.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#111318] truncate inline-flex items-center gap-1">
                        <Layers className="w-3 h-3 text-[#2563EB]" /> {seq.title}
                      </div>
                      <div className="text-[10px] text-[#6A707C]">{seq.performance.views} views · {seq.performance.replies} replies</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditStory(seq)}
                      className="text-[11px] font-semibold text-[var(--brand-accent)] shrink-0 cursor-pointer"
                    >
                      Log results
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
