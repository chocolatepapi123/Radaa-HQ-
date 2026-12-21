import React from 'react';
import {
  AlertTriangle,
  Lock,
  RefreshCw,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DEFAULT_INTEGRATION_SLOTS, type GateState } from '../../hooks/useAnalyticsIntegrations';
import type {
  AnalyticsPeriod,
  LiveConnectorId,
  LiveDailyPoint,
  LiveMetricValue,
  LiveSourceReport,
} from '../../types/analyticsIntegrations';
import { extractOptionalAnalyticsError, safeText } from '../../utils/analyticsErrors';
import { formatNairobiDateTime, formatShortDate } from '../../utils/dates';
import { SecondaryButton, StatusText } from '../ui/Primitives';

function renderMetricStateLabel(metric: LiveMetricValue): {
  display: string;
  badge: string;
  tone: 'positive' | 'neutral' | 'warning';
} {
  if (metric.status === 'value' && typeof metric.value === 'number' && Number.isFinite(metric.value)) {
    return { display: metric.value.toLocaleString(), badge: 'Live', tone: 'positive' };
  }
  if (metric.status === 'zero') {
    return { display: '0', badge: 'Reported 0', tone: 'neutral' };
  }
  if (metric.status === 'unsupported') {
    return { display: 'Unsupported', badge: 'Unsupported', tone: 'warning' };
  }
  return { display: 'Unavailable', badge: 'Unavailable', tone: 'neutral' };
}

export function SourceDetailPanel({
  selectedSource,
  onSelectSource,
  period,
  onChangePeriod,
  liveSources,
  gateState,
  hasToken,
  loading,
  onRefresh,
  onRequestUnlock,
}: {
  selectedSource: 'instagram' | 'tiktok_organic' | 'radaa_product';
  onSelectSource: (src: 'instagram' | 'tiktok_organic' | 'radaa_product') => void;
  period: AnalyticsPeriod;
  onChangePeriod: (p: AnalyticsPeriod) => void;
  liveSources?: Partial<Record<LiveConnectorId, LiveSourceReport>>;
  gateState: GateState;
  hasToken: boolean;
  loading: boolean;
  onRefresh: () => void;
  onRequestUnlock: () => void;
}) {
  const productSlot = DEFAULT_INTEGRATION_SLOTS.find((s) => s.id === 'radaa_product_analytics');

  const activeReport =
    selectedSource === 'instagram'
      ? liveSources?.instagram
      : selectedSource === 'tiktok_organic'
        ? liveSources?.tiktok_organic
        : undefined;

  const isSocial = selectedSource === 'instagram' || selectedSource === 'tiktok_organic';
  const activeErrorText = extractOptionalAnalyticsError(activeReport?.errorMessage);

  const timeseries: LiveDailyPoint[] = Array.isArray(activeReport?.timeseries)
    ? activeReport.timeseries.filter(
        (pt): pt is LiveDailyPoint => Boolean(pt && typeof pt === 'object')
      )
    : [];

  const metricEntries: LiveMetricValue[] =
    activeReport?.metrics &&
    typeof activeReport.metrics === 'object' &&
    !Array.isArray(activeReport.metrics)
      ? Object.values(activeReport.metrics).filter(
          (m): m is LiveMetricValue =>
            Boolean(m && typeof m === 'object' && typeof m.key === 'string')
        )
      : [];

  const followerChartData = timeseries
    .filter(
      (pt) => typeof pt.followersCount === 'number' && Number.isFinite(pt.followersCount)
    )
    .map((pt) => ({
      dateLabel: typeof pt.date === 'string' && pt.date ? formatShortDate(pt.date) : '—',
      Followers: pt.followersCount as number,
    }));

  const activityChartData = timeseries.map((pt) => ({
    dateLabel: typeof pt.date === 'string' && pt.date ? formatShortDate(pt.date) : '—',
    Views: typeof pt.views === 'number' && Number.isFinite(pt.views) ? pt.views : null,
    Reach: typeof pt.reach1d === 'number' && Number.isFinite(pt.reach1d) ? pt.reach1d : null,
    ProfileViews:
      typeof pt.profileViews === 'number' && Number.isFinite(pt.profileViews)
        ? pt.profileViews
        : null,
    Engagement:
      typeof pt.engagement === 'number' && Number.isFinite(pt.engagement) ? pt.engagement : null,
  }));

  return (
    <div className="space-y-5">
      {/* Selector Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl overflow-x-auto max-w-full">
          {[
            { id: 'instagram' as const, label: 'Instagram · @radaa_app' },
            { id: 'tiktok_organic' as const, label: 'TikTok · @radaa' },
            { id: 'radaa_product' as const, label: 'Radaa Product Telemetry' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectSource(opt.id)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedSource === opt.id
                  ? 'bg-white text-[#111318] shadow-sm'
                  : 'text-[#3E434E] hover:text-[#111318]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {isSocial && (
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl">
              {(['7d', '30d', '90d'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    void onChangePeriod(p);
                  }}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    period === p
                      ? 'bg-white text-[#111318] shadow-sm'
                      : 'text-[#3E434E] hover:text-[#111318]'
                  }`}
                >
                  {p.toUpperCase()}
                </button>
              ))}
            </div>
            {hasToken ? (
              <SecondaryButton onClick={onRefresh} disabled={loading}>
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </SecondaryButton>
            ) : (
              <SecondaryButton onClick={onRequestUnlock}>
                <Lock className="w-4 h-4" />
                Unlock
              </SecondaryButton>
            )}
          </div>
        )}
      </div>

      {/* Product Analytics Planned View */}
      {selectedSource === 'radaa_product' && (
        <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#ECEEF2]">
            <div>
              <h2 className="text-base font-bold text-[#0C0D0F]">Radaa First-Party Product Analytics</h2>
              <p className="text-xs text-[#626975] mt-0.5">
                Prepared consumer app event schema. No live product events are fabricated or claimed until connected.
              </p>
            </div>
            <StatusText label="Not yet connected" tone="neutral" />
          </div>

          <div className="rounded-xl bg-[#F8F9FA] border border-[#ECEEF2] p-3.5 text-xs text-[#3F444D]">
            {safeText(productSlot?.setupGuidance)}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E3E6EB] bg-[#F8F9FA] text-xs font-semibold text-[#626975]">
                  <th className="py-2.5 px-4">Event name</th>
                  <th className="py-2.5 px-3">Funnel stage</th>
                  <th className="py-2.5 px-3">Definition</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF2]">
                {(Array.isArray(productSlot?.plannedEvents) ? productSlot.plannedEvents : []).map((evt) => (
                  <tr key={safeText(evt.name)}>
                    <td className="py-3 px-4 font-mono-num text-xs font-semibold text-[#0C0D0F] whitespace-nowrap">
                      {safeText(evt.name)}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#3F444D] whitespace-nowrap">{safeText(evt.category)}</td>
                    <td className="py-3 px-3 text-xs text-[#626975]">{safeText(evt.description)}</td>
                    <td className="py-3 px-4 text-right text-xs text-[#626975] whitespace-nowrap">
                      Not yet tracked
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Social Source Detail (Instagram or TikTok) */}
      {isSocial && !hasToken && (
        <section className="bg-white border border-[#E3E6EB] rounded-xl p-6 text-center space-y-3">
          <Lock className="w-6 h-6 text-[#626975] mx-auto" />
          <h3 className="text-base font-bold text-[#0C0D0F]">
            Founder session locked — live social feeds paused
          </h3>
          <p className="text-xs text-[#626975] max-w-md mx-auto leading-relaxed">
            {gateState === 'unconfigured'
              ? 'Configure RADAA_HQ_ACCESS_TOKEN and WINDSOR_API_KEY in server environment variables before unlocking live analytics.'
              : `Instagram (@radaa_app) and TikTok (@radaa) share the same founder-session access token gate. ${selectedSource === 'instagram' ? 'Instagram' : 'TikTok'} is not flagged as disconnected — unlock in Live Overview to fetch each source's actual response.`}
          </p>
          <div className="pt-1">
            <SecondaryButton onClick={onRequestUnlock}>Unlock in Overview</SecondaryButton>
          </div>
        </section>
      )}

      {isSocial && hasToken && !activeReport && (
        <section className="bg-white border border-[#E3E6EB] rounded-xl p-6 text-center space-y-3">
          <h3 className="text-base font-bold text-[#0C0D0F]">
            {loading
              ? 'Loading source metrics...'
              : `No ${selectedSource === 'instagram' ? 'Instagram' : 'TikTok'} report returned yet`}
          </h3>
          <p className="text-xs text-[#626975] max-w-lg mx-auto leading-relaxed">
            Click Refresh to query Windsor.ai for this reporting period ({period.toUpperCase()}, Africa/Nairobi).
            If this source remains absent after unlock, inspect{' '}
            <span className="font-mono-num text-[#0C0D0F]">payload.sources.{selectedSource}</span>, the Windsor
            source mapping, and available connector fields.
          </p>
          <SecondaryButton onClick={onRefresh} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Fetch source data
          </SecondaryButton>
        </section>
      )}

      {isSocial && hasToken && activeReport && (
        <>
          <section className="bg-white border border-[#E3E6EB] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#ECEEF2]">
              <div>
                <div className="text-xs text-[#626975]">
                  Live source via Windsor.ai · Connector {safeText(activeReport.connector)} · ID {safeText(activeReport.accountId)}
                </div>
                <h2 className="text-base font-bold text-[#0C0D0F] mt-0.5">
                  {safeText(activeReport.platformName)} (@{safeText(activeReport.accountName)})
                </h2>
                <div className="text-xs text-[#626975] mt-1 font-mono-num">
                  Window: {safeText(activeReport.dateFrom)} to {safeText(activeReport.dateTo)} ({safeText(activeReport.timezone, 'Africa/Nairobi')}) · Last sync:{' '}
                  {formatNairobiDateTime(safeText(activeReport.fetchedAt))}
                </div>
              </div>
              <StatusText
                label={
                  activeReport.status === 'connected'
                    ? 'Connected'
                    : activeReport.status === 'empty'
                      ? 'No rows returned'
                      : 'API Error'
                }
                tone={
                  activeReport.status === 'connected'
                    ? 'positive'
                    : activeReport.status === 'empty'
                      ? 'warning'
                      : 'danger'
                }
              />
            </div>

            {activeReport.status === 'error' && activeErrorText && (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 text-xs text-[#B91C1C] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{activeErrorText}</span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {metricEntries.length === 0 ? (
                <div className="col-span-full rounded-xl border border-[#ECEEF2] bg-[#F8F9FA] p-4 text-xs text-[#626975]">
                  No summary metric fields were returned for this source.
                </div>
              ) : (
                metricEntries.map((metric) => {
                  const state = renderMetricStateLabel(metric);
                  const hasDelta = typeof metric.delta === 'number' && Number.isFinite(metric.delta);
                  return (
                    <div
                      key={safeText(metric.key)}
                      className="rounded-xl border border-[#ECEEF2] bg-[#F8F9FA] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#3F444D] truncate">{safeText(metric.label, safeText(metric.key))}</span>
                        <StatusText label={state.badge} tone={state.tone} />
                      </div>
                      <div className="text-lg font-bold font-mono-num text-[#0C0D0F]">
                        {state.display}
                        {hasDelta && metric.delta !== null && metric.delta !== undefined && (
                          <span
                            className={`ml-2 text-xs font-semibold ${
                              metric.delta >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {metric.delta >= 0 ? `+${metric.delta.toLocaleString()}` : metric.delta.toLocaleString()}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#626975]">
                        {metric.aggregation === 'current_snapshot'
                          ? 'Current snapshot (not historical)'
                          : metric.aggregation === 'latest_snapshot'
                            ? 'Snapshot (latest)'
                            : metric.aggregation === 'derived_sum'
                              ? 'Derived sum'
                              : metric.aggregation === 'property_total'
                                ? 'Property total'
                                : 'Period sum'}
                        {safeText(metric.note) ? ` · ${safeText(metric.note)}` : ''}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Charts */}
          {timeseries.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section className="bg-white border border-[#E3E6EB] rounded-xl p-5">
                <h3 className="text-sm font-bold text-[#0C0D0F]">Daily Activity &amp; Engagement</h3>
                <p className="text-xs text-[#626975] mt-0.5 mb-4">
                  Source-dated daily rows ({activeReport.timezone})
                </p>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={activityChartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF2" />
                      <XAxis dataKey="dateLabel" tick={{ fill: '#3F444D', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#626975', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E3E6EB', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line type="monotone" dataKey="Views" stroke="#E85000" strokeWidth={2.2} dot={{ r: 2.5 }} connectNulls={false} />
                      {selectedSource === 'instagram' ? (
                        <Line type="monotone" dataKey="Reach" name="Daily Reach" stroke="#0C0D0F" strokeWidth={2} dot={{ r: 2.5 }} connectNulls={false} />
                      ) : (
                        <Line type="monotone" dataKey="ProfileViews" name="Profile Views" stroke="#0C0D0F" strokeWidth={2} dot={{ r: 2.5 }} connectNulls={false} />
                      )}
                      <Line type="monotone" dataKey="Engagement" stroke="#15803D" strokeWidth={2} dot={{ r: 2.5 }} connectNulls={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="bg-white border border-[#E3E6EB] rounded-xl p-5">
                <h3 className="text-sm font-bold text-[#0C0D0F]">Follower Snapshot History</h3>
                <p className="text-xs text-[#626975] mt-0.5 mb-4">
                  Non-additive follower snapshots per available day
                </p>
                {followerChartData.length >= 2 ? (
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={followerChartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF2" />
                        <XAxis dataKey="dateLabel" tick={{ fill: '#3F444D', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis domain={['auto', 'auto']} tick={{ fill: '#626975', fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E3E6EB', fontSize: '12px' }} />
                        <Line type="monotone" dataKey="Followers" stroke="#E85000" strokeWidth={2.4} dot={{ r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-60 rounded-xl bg-[#F8F9FA] border border-[#ECEEF2] flex items-center justify-center p-6 text-center text-xs text-[#626975]">
                    {selectedSource === 'instagram'
                      ? activeReport.profileSnapshot?.followersCount !== null &&
                        activeReport.profileSnapshot?.followersCount !== undefined
                        ? `Current Instagram profile snapshot: ${activeReport.profileSnapshot.followersCount.toLocaleString()} followers. Windsor queries follower counts as a current profile snapshot rather than a historical daily series.`
                        : 'Instagram follower count is retrieved as a current profile snapshot (not historical). No snapshot was returned in this session.'
                      : followerChartData.length === 1
                        ? `Single follower snapshot returned (${followerChartData[0].Followers?.toLocaleString()}). At least 2 dated snapshots are required to plot follower growth.`
                        : 'No dated follower snapshots were returned by Windsor for this reporting window.'}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* Daily Breakdown Table */}
          <section className="bg-white border border-[#E3E6EB] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#ECEEF2] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0C0D0F]">Daily Breakdown ({timeseries.length} day(s))</h3>
              <span className="text-xs text-[#626975]">{safeText(activeReport.timezone, 'Africa/Nairobi')}</span>
            </div>
            {timeseries.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#626975]">
                No daily rows returned for {safeText(activeReport.dateFrom)} to {safeText(activeReport.dateTo)}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E3E6EB] bg-[#F8F9FA] text-[#626975] font-semibold">
                      <th className="py-2.5 px-4">Date</th>
                      {selectedSource !== 'instagram' && (
                        <th className="py-2.5 px-3 text-right">Followers (snapshot)</th>
                      )}
                      <th className="py-2.5 px-3 text-right">Views</th>
                      <th className="py-2.5 px-3 text-right">
                        {selectedSource === 'instagram' ? 'Reach (1d)' : 'Profile views'}
                      </th>
                      <th className="py-2.5 px-3 text-right">Likes</th>
                      <th className="py-2.5 px-3 text-right">Comments</th>
                      <th className="py-2.5 px-3 text-right">Shares</th>
                      {selectedSource === 'instagram' && (
                        <th className="py-2.5 px-4 text-right">Interactions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEEF2]">
                    {[...timeseries].reverse().map((row, idx) => {
                      const fmt = (n: number | null | undefined) =>
                        typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString() : 'Unavailable';
                      const rowDate = typeof row.date === 'string' && row.date ? row.date : `row-${idx}`;
                      return (
                        <tr key={rowDate} className="hover:bg-[#F8F9FA]">
                          <td className="py-2.5 px-4 font-mono-num text-[#0C0D0F] whitespace-nowrap">{rowDate}</td>
                          {selectedSource !== 'instagram' && (
                            <td className="py-2.5 px-3 text-right font-mono-num text-[#0C0D0F] font-semibold">{fmt(row.followersCount)}</td>
                          )}
                          <td className="py-2.5 px-3 text-right font-mono-num">{fmt(row.views)}</td>
                          <td className="py-2.5 px-3 text-right font-mono-num">
                            {selectedSource === 'instagram' ? fmt(row.reach1d) : fmt(row.profileViews)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-num">{fmt(row.likes)}</td>
                          <td className="py-2.5 px-3 text-right font-mono-num">{fmt(row.comments)}</td>
                          <td className="py-2.5 px-3 text-right font-mono-num">{fmt(row.shares)}</td>
                          {selectedSource === 'instagram' && (
                            <td className="py-2.5 px-4 text-right font-mono-num font-semibold text-[#0C0D0F]">{fmt(row.totalInteractions)}</td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
