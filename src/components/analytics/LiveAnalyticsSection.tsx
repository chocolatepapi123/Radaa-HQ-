import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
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
import type { GateState } from '../../hooks/useAnalyticsIntegrations';
import type {
  AnalyticsPeriod,
  LiveConnectorId,
  LiveMetricValue,
  LiveSourceReport,
  WindsorAnalyticsPayload,
} from '../../types/analyticsIntegrations';
import { extractOptionalAnalyticsError, safeText } from '../../utils/analyticsErrors';
import { formatNairobiDateTime, formatShortDate, getNairobiDateRange } from '../../utils/dates';
import { inputClass, PrimaryButton, SecondaryButton, StatusText } from '../ui/Primitives';

function MetricDisplayCell({
  label,
  metric,
  locked,
  aggregationTag,
}: {
  label: string;
  metric?: LiveMetricValue;
  locked: boolean;
  aggregationTag?: string;
}) {
  let display = 'Not synced';
  let subnote = aggregationTag ?? '';
  let valueClass = 'text-[#626975] text-sm font-medium';

  if (locked) {
    display = 'Session locked';
    subnote = 'Shared founder gate';
  } else if (metric && typeof metric === 'object') {
    const hasNumericValue = typeof metric.value === 'number' && Number.isFinite(metric.value);
    const hasNumericDelta = typeof metric.delta === 'number' && Number.isFinite(metric.delta);
    if (metric.status === 'value' && hasNumericValue && metric.value !== null) {
      display = metric.value.toLocaleString();
      valueClass = 'text-[#0C0D0F] text-lg font-bold';
      if (hasNumericDelta && metric.delta !== null && metric.delta !== undefined) {
        subnote = `${aggregationTag ? `${aggregationTag} · ` : ''}${metric.delta >= 0 ? '+' : ''}${metric.delta.toLocaleString()} change`;
      }
    } else if (metric.status === 'zero') {
      display = '0';
      valueClass = 'text-[#0C0D0F] text-lg font-bold';
      subnote = `${aggregationTag ? `${aggregationTag} · ` : ''}Reported 0`;
    } else if (metric.status === 'unsupported') {
      display = 'Unsupported';
      valueClass = 'text-[#B45309] text-sm font-semibold';
      subnote = 'Not supported by connector';
    } else {
      display = 'Unavailable';
      valueClass = 'text-[#626975] text-sm font-semibold';
      subnote = safeText(metric.note, 'No value returned') || 'No value returned';
    }
  }

  return (
    <div className="rounded-xl bg-[#F8F9FA] border border-[#ECEEF2] p-3">
      <div className="text-[11px] font-medium text-[#626975] truncate">{safeText(label)}</div>
      <div className={`font-mono-num mt-1 leading-tight ${valueClass}`}>{display}</div>
      {subnote && <div className="text-[10px] text-[#626975] mt-1 truncate">{safeText(subnote)}</div>}
    </div>
  );
}

function PlatformLiveCard({
  title,
  handle,
  accountId,
  report,
  locked,
  onInspect,
  fields,
}: {
  title: string;
  handle: string;
  accountId: string;
  report?: LiveSourceReport;
  locked: boolean;
  onInspect: () => void;
  fields: ReadonlyArray<{ key: string; label: string; tag: string }>;
}) {
  const hasValidMetrics =
    Boolean(report?.metrics) &&
    typeof report?.metrics === 'object' &&
    !Array.isArray(report?.metrics);

  const reportErrorText = extractOptionalAnalyticsError(report?.errorMessage);

  const hasProfileSnapshot = Boolean(report?.profileSnapshot?.status === 'connected');
  const dailyRows = typeof report?.dailyRowsCount === 'number' ? report.dailyRowsCount : report?.timeseries?.length ?? 0;

  const statusInfo = locked
    ? { label: 'Session locked', tone: 'neutral' as const }
    : !report
      ? { label: 'No response yet', tone: 'neutral' as const }
      : report.status === 'connected'
        ? hasProfileSnapshot && dailyRows === 0
          ? { label: 'Profile live · 0 daily rows', tone: 'warning' as const }
          : { label: 'Live · Connected', tone: 'positive' as const }
        : report.status === 'empty'
          ? { label: 'Connected · 0 rows', tone: 'warning' as const }
          : { label: 'API Error', tone: 'danger' as const };

  return (
    <article className="bg-white border border-[#E3E6EB] rounded-xl p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#626975]">
              Live connected data · Windsor.ai
            </div>
            <h3 className="text-base font-bold text-[#0C0D0F] mt-0.5">
              {safeText(title)} <span className="font-normal text-[#626975]">({safeText(handle)})</span>
            </h3>
            <div className="text-[11px] font-mono-num text-[#626975] mt-0.5 truncate">
              Account ID: {safeText(accountId)}
            </div>
          </div>
          <StatusText label={statusInfo.label} tone={statusInfo.tone} />
        </div>

        {report?.status === 'error' && reportErrorText && (
          <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs text-[#B91C1C] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{reportErrorText}</span>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {fields.map((f) => (
            <MetricDisplayCell
              key={f.key}
              label={f.label}
              metric={hasValidMetrics ? report?.metrics?.[f.key] : undefined}
              locked={locked}
              aggregationTag={f.tag}
            />
          ))}
        </div>
      </div>

      <div className="pt-3 border-t border-[#ECEEF2] flex items-center justify-between gap-2 text-xs">
        <span className="text-[#626975] font-mono-num truncate">
          {locked
            ? 'Unlock session to fetch this feed (does not indicate disconnect)'
            : report
              ? `Synced ${formatNairobiDateTime(typeof report.fetchedAt === 'string' ? report.fetchedAt : '')}`
              : `No report returned yet — check payload.sources.${handle === '@radaa_app' ? 'instagram' : 'tiktok_organic'}`}
        </span>
        <button
          type="button"
          onClick={onInspect}
          className="text-xs font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
        >
          Source detail
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
}

export function LiveAnalyticsOverview({
  period,
  gateState,
  hasToken,
  loading,
  error,
  payload,
  onUnlock,
  onRefresh,
  onChangePeriod,
  onLock,
  onOpenSourceDetail,
  onOpenConnections,
}: {
  period: AnalyticsPeriod;
  gateState: GateState;
  hasToken: boolean;
  loading: boolean;
  error: string | null;
  payload: WindsorAnalyticsPayload | null;
  onUnlock: (token: string) => Promise<boolean>;
  onRefresh: () => void;
  onChangePeriod: (period: AnalyticsPeriod) => void;
  onLock: () => void;
  onOpenSourceDetail: (source: LiveConnectorId) => void;
  onOpenConnections: () => void;
}) {
  const [tokenInput, setTokenInput] = useState('');
  const [chartSource, setChartSource] = useState<LiveConnectorId>('instagram');

  const daysNum = period === '7d' ? 7 : period === '90d' ? 90 : 30;
  const fallbackWindow = getNairobiDateRange(daysNum);
  const windowLabel = `${safeText(payload?.dateFrom, fallbackWindow.dateFrom) || fallbackWindow.dateFrom} to ${safeText(payload?.dateTo, fallbackWindow.dateTo) || fallbackWindow.dateTo}`;
  const errorText = extractOptionalAnalyticsError(error);

  const handleSubmitToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    const ok = await onUnlock(tokenInput);
    if (ok) {
      setTokenInput('');
    }
  };

  const chartReport = payload?.sources?.[chartSource];
  const chartErrorText = extractOptionalAnalyticsError(chartReport?.errorMessage);
  const rawTimeseries = Array.isArray(chartReport?.timeseries) ? chartReport.timeseries : [];
  const chartRows = rawTimeseries
    .filter((pt): pt is NonNullable<typeof pt> => Boolean(pt && typeof pt === 'object'))
    .map((pt) => ({
      dateLabel: typeof pt.date === 'string' && pt.date ? formatShortDate(pt.date) : '—',
      Views: typeof pt.views === 'number' && Number.isFinite(pt.views) ? pt.views : null,
      Reach: typeof pt.reach1d === 'number' && Number.isFinite(pt.reach1d) ? pt.reach1d : null,
      ProfileViews: typeof pt.profileViews === 'number' && Number.isFinite(pt.profileViews) ? pt.profileViews : null,
      Engagement: typeof pt.engagement === 'number' && Number.isFinite(pt.engagement) ? pt.engagement : null,
    }));

  return (
    <section className="space-y-4">
      {/* Live Section Toolbar */}
      <div className="bg-white border border-[#E3E6EB] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[#626975]">
              Live connected data · Windsor.ai · Africa/Nairobi ({windowLabel})
            </div>
            <h2 className="text-base font-bold text-[#0C0D0F] mt-0.5">
              Live Social Channel Performance
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl">
              {(['7d', '30d', '90d'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onChangePeriod(p)}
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

            {hasToken && (
              <>
                <SecondaryButton onClick={onRefresh} disabled={loading}>
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </SecondaryButton>
                <SecondaryButton onClick={onLock} title="Clear session access token from memory">
                  <LogOut className="w-4 h-4" />
                  Lock
                </SecondaryButton>
              </>
            )}

            <SecondaryButton onClick={onOpenConnections}>Connections</SecondaryButton>
          </div>
        </div>

        {/* Access Gate Form (session memory only, never persisted) */}
        {!hasToken && (
          <div className="rounded-xl bg-[#F8F9FA] border border-[#E3E6EB] p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[var(--brand-accent)] shrink-0 mt-0.5" />
              <div className="text-xs text-[#3F444D] space-y-1">
                <div className="font-bold text-[#0C0D0F]">Founder Access Gate (Read-Only Live Analytics)</div>
                <p className="text-[#626975]">
                  <strong>Instagram (@radaa_app)</strong>, <strong>TikTok (@radaa)</strong>, and <strong>Website GA4 (570771466)</strong> share this single founder-session gate via{' '}
                  <span className="font-mono-num font-semibold text-[#0C0D0F]">RADAA_HQ_ACCESS_TOKEN</span>.
                  A locked session only pauses live fetches — it does not mean any source is disconnected.
                  Your token stays in React session memory only and is cleared on page reload or Lock.
                </p>
              </div>
            </div>

            <form onSubmit={(e) => { void handleSubmitToken(e); }} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="password"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Enter RADAA_HQ_ACCESS_TOKEN"
                aria-label="Founder access token"
                autoComplete="off"
                className={inputClass}
              />
              <PrimaryButton type="submit" disabled={loading || !tokenInput.trim()}>
                <ShieldCheck className="w-4 h-4" />
                {loading ? 'Verifying...' : 'Unlock live data'}
              </PrimaryButton>
            </form>
          </div>
        )}

        {errorText && (
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 text-xs text-[#B91C1C] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">{errorText}</div>
              {gateState === 'unconfigured' && (
                <div className="mt-1 text-[#7F1D1D]">
                  Vercel environment variables required: WINDSOR_API_KEY and RADAA_HQ_ACCESS_TOKEN.
                </div>
              )}
            </div>
          </div>
        )}

        {hasToken && payload && (
          <div className="text-xs text-[#626975] flex flex-wrap items-center justify-between gap-2 pt-1">
            <span>
              Reporting period: <strong className="text-[#0C0D0F] font-mono-num">{windowLabel}</strong> (Africa/Nairobi)
            </span>
            <span className="font-mono-num">
              Last successful refresh: <strong className="text-[#0C0D0F]">{formatNairobiDateTime(safeText(payload.fetchedAt))}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Platform Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PlatformLiveCard
          title="Instagram"
          handle="@radaa_app"
          accountId="17841435685147620"
          report={payload?.sources?.instagram}
          locked={!hasToken}
          onInspect={() => onOpenSourceDetail('instagram')}
          fields={[
            { key: 'followers_count', label: 'Followers', tag: 'Current snapshot' },
            { key: 'reach_1d', label: 'Daily reach (sum)', tag: 'Sum of daily reach' },
            { key: 'views', label: 'Views', tag: 'Period sum' },
            { key: 'total_interactions', label: 'Total interactions', tag: 'Period sum' },
            { key: 'likes', label: 'Likes', tag: 'Period sum' },
            { key: 'shares', label: 'Shares', tag: 'Period sum' },
          ]}
        />

        <PlatformLiveCard
          title="TikTok"
          handle="@radaa"
          accountId="_000LlZ5MSgy8m6HTG471Gad0HHT8fLVE56b"
          report={payload?.sources?.tiktok_organic}
          locked={!hasToken}
          onInspect={() => onOpenSourceDetail('tiktok_organic')}
          fields={[
            { key: 'total_followers_count', label: 'Followers', tag: 'Snapshot' },
            { key: 'video_views', label: 'Video views', tag: 'Period sum' },
            { key: 'profile_views', label: 'Profile views', tag: 'Period sum' },
            { key: 'likes', label: 'Likes', tag: 'Period sum' },
            { key: 'comments', label: 'Comments', tag: 'Period sum' },
            { key: 'shares', label: 'Shares', tag: 'Period sum' },
          ]}
        />
      </div>

      {/* Live Daily Trend Chart (only shown when authenticated and rows exist) */}
      {hasToken && payload && (
        <section className="bg-white border border-[#E3E6EB] rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#0C0D0F]">Live Daily Trend ({period.toUpperCase()})</h3>
              <p className="text-xs text-[#626975] mt-0.5">
                Dated daily observations from Windsor.ai · Never merged with manual logs
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-[#E9ECF1] rounded-xl">
              <button
                type="button"
                onClick={() => setChartSource('instagram')}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                  chartSource === 'instagram' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3E434E]'
                }`}
              >
                Instagram
              </button>
              <button
                type="button"
                onClick={() => setChartSource('tiktok_organic')}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                  chartSource === 'tiktok_organic' ? 'bg-white text-[#111318] shadow-sm' : 'text-[#3E434E]'
                }`}
              >
                TikTok
              </button>
            </div>
          </div>

          {chartRows.length === 0 ? (
            <div className="h-44 rounded-xl bg-[#F8F9FA] border border-[#ECEEF2] flex items-center justify-center p-4 text-center text-xs text-[#626975]">
              {chartReport?.status === 'error'
                ? chartErrorText || 'Could not load trend data for this connector.'
                : 'No dated rows were returned by Windsor for this platform and reporting period.'}
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartRows} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF2" />
                  <XAxis dataKey="dateLabel" tick={{ fill: '#3F444D', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#626975', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E3E6EB', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="Views" stroke="#E85000" strokeWidth={2.2} dot={{ r: 2.5 }} connectNulls={false} />
                  {chartSource === 'instagram' ? (
                    <Line type="monotone" dataKey="Reach" name="Daily Reach" stroke="#0C0D0F" strokeWidth={2} dot={{ r: 2.5 }} connectNulls={false} />
                  ) : (
                    <Line type="monotone" dataKey="ProfileViews" name="Profile Views" stroke="#0C0D0F" strokeWidth={2} dot={{ r: 2.5 }} connectNulls={false} />
                  )}
                  <Line type="monotone" dataKey="Engagement" stroke="#15803D" strokeWidth={2} dot={{ r: 2.5 }} connectNulls={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      )}
    </section>
  );
}
