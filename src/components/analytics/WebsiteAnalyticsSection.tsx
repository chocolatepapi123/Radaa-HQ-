import React from 'react';
import {
  AlertTriangle,
  Globe,
  Info,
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
import type { GateState } from '../../hooks/useAnalyticsIntegrations';
import type {
  AnalyticsPeriod,
  LiveMetricValue,
  WebsiteAnalyticsReport,
} from '../../types/analyticsIntegrations';
import { extractOptionalAnalyticsError, safeText } from '../../utils/analyticsErrors';
import { formatNairobiDateTime, formatShortDate, getNairobiDateRange } from '../../utils/dates';
import { SecondaryButton, StatusText } from '../ui/Primitives';

function WebsiteMetricCard({
  metric,
  locked,
  subnoteFallback,
}: {
  metric?: LiveMetricValue;
  locked: boolean;
  subnoteFallback: string;
}) {
  let display = 'Unavailable';
  let subnote = subnoteFallback;
  let valueClass = 'text-[#626975] text-sm font-semibold';

  if (locked) {
    display = 'Session locked';
    subnote = 'Shared founder gate';
  } else if (metric && typeof metric === 'object') {
    const hasNum = typeof metric.value === 'number' && Number.isFinite(metric.value);
    if (metric.status === 'value' && hasNum && metric.value !== null) {
      display = metric.value.toLocaleString();
      valueClass = 'text-[#0C0D0F] text-lg font-bold';
      subnote = safeText(metric.note, subnoteFallback);
    } else if (metric.status === 'zero') {
      display = '0';
      valueClass = 'text-[#0C0D0F] text-lg font-bold';
      subnote = safeText(metric.note, 'Reported 0');
    } else if (metric.status === 'unsupported') {
      display = 'Unsupported';
      valueClass = 'text-[#B45309] text-sm font-semibold';
      subnote = safeText(metric.note, 'Not supported by connector');
    } else {
      display = 'Unavailable';
      valueClass = 'text-[#626975] text-sm font-semibold';
      subnote = safeText(metric.note, 'No value returned');
    }
  }

  return (
    <div className="rounded-xl bg-[#F8F9FA] border border-[#ECEEF2] p-3.5">
      <div className="text-[11px] font-medium text-[#626975] truncate">
        {safeText(metric?.label, subnoteFallback)}
      </div>
      <div className={`font-mono-num mt-1 leading-tight ${valueClass}`}>{display}</div>
      <div className="text-[10px] text-[#626975] mt-1 leading-snug">{safeText(subnote)}</div>
    </div>
  );
}

function fmtNum(val: number | null | undefined): string {
  return typeof val === 'number' && Number.isFinite(val) ? val.toLocaleString() : '—';
}

export function WebsiteAnalyticsSection({
  period,
  gateState,
  hasToken,
  loading,
  error,
  report,
  onChangePeriod,
  onRefresh,
  onRequestUnlock,
  showPeriodControls = true,
}: {
  period: AnalyticsPeriod;
  gateState: GateState;
  hasToken: boolean;
  loading: boolean;
  error: string | null;
  report: WebsiteAnalyticsReport | null;
  onChangePeriod: (period: AnalyticsPeriod) => void;
  onRefresh: () => void;
  onRequestUnlock?: () => void;
  showPeriodControls?: boolean;
}) {
  const daysNum = period === '7d' ? 7 : period === '90d' ? 90 : 30;
  const fallbackWindow = getNairobiDateRange(daysNum);
  const windowLabel = `${safeText(report?.dateFrom, fallbackWindow.dateFrom) || fallbackWindow.dateFrom} to ${safeText(report?.dateTo, fallbackWindow.dateTo) || fallbackWindow.dateTo}`;
  const errorText = extractOptionalAnalyticsError(error ?? report?.errorMessage);

  const statusBadge = !hasToken
    ? { label: 'Session locked', tone: 'neutral' as const }
    : loading && !report
      ? { label: 'Loading GA4...', tone: 'neutral' as const }
      : !report
        ? { label: 'No response yet', tone: 'neutral' as const }
        : report.status === 'connected'
          ? { label: 'Live · Connected', tone: 'positive' as const }
          : report.status === 'empty'
            ? { label: 'Connected · 0 rows', tone: 'warning' as const }
            : { label: 'API Error', tone: 'danger' as const };

  const timeseries = Array.isArray(report?.timeseries) ? report.timeseries : [];
  const trafficSources = Array.isArray(report?.trafficSources) ? report.trafficSources : [];
  const topPages = Array.isArray(report?.topPages) ? report.topPages : [];
  const events = Array.isArray(report?.events) ? report.events : [];

  const chartRows = timeseries.map((pt) => ({
    dateLabel: pt.date ? formatShortDate(pt.date) : '—',
    ActiveUsers: typeof pt.activeUsers === 'number' && Number.isFinite(pt.activeUsers) ? pt.activeUsers : null,
    NewUsers: typeof pt.newUsers === 'number' && Number.isFinite(pt.newUsers) ? pt.newUsers : null,
    Sessions: typeof pt.sessions === 'number' && Number.isFinite(pt.sessions) ? pt.sessions : null,
  }));

  const rangeDaysCount = report?.availableDateRange?.daysCount ?? timeseries.length;
  const firstDate = report?.availableDateRange?.firstDate ?? null;
  const lastDate = report?.availableDateRange?.lastDate ?? null;
  const hasLimitedHistory = Boolean(
    hasToken && report && rangeDaysCount > 0 && rangeDaysCount < daysNum
  );

  return (
    <section className="space-y-4">
      {/* Header Toolbar */}
      <div className="bg-white border border-[#E3E6EB] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#626975] flex flex-wrap items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0" />
              <span>Live website data · Windsor.ai · GA4 Property 570771466 · Africa/Nairobi ({windowLabel})</span>
            </div>
            <h2 className="text-base font-bold text-[#0C0D0F] mt-0.5">
              Website Analytics (Google Analytics 4)
            </h2>
            <p className="text-xs text-[#626975] mt-0.5">
              Separate from social channels and manual logs. Headline totals use an unbroken aggregate query — never summed from source or page breakdowns.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <StatusText label={statusBadge.label} tone={statusBadge.tone} />
            {showPeriodControls && (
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
            )}
            {hasToken ? (
              <SecondaryButton onClick={onRefresh} disabled={loading}>
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </SecondaryButton>
            ) : onRequestUnlock ? (
              <SecondaryButton onClick={onRequestUnlock}>
                <Lock className="w-4 h-4" />
                Unlock
              </SecondaryButton>
            ) : null}
          </div>
        </div>

        {/* Locked state */}
        {!hasToken && (
          <div className="rounded-xl bg-[#F8F9FA] border border-[#E3E6EB] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-[#626975]">
              <Lock className="w-4 h-4 text-[var(--brand-accent)] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[#0C0D0F]">Founder session locked — GA4 live website queries paused</div>
                <p className="mt-0.5 leading-relaxed">
                  {gateState === 'unconfigured'
                    ? 'Configure RADAA_HQ_ACCESS_TOKEN and WINDSOR_API_KEY in server environment variables before unlocking.'
                    : 'Google Analytics 4 shares the same in-memory founder-session unlock as Instagram and TikTok. Enter RADAA_HQ_ACCESS_TOKEN in Live Overview to load live website data.'}
                </p>
              </div>
            </div>
            {onRequestUnlock && (
              <SecondaryButton onClick={onRequestUnlock}>Unlock in Overview</SecondaryButton>
            )}
          </div>
        )}

        {/* Error Banner */}
        {hasToken && errorText && (
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 text-xs text-[#B91C1C] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorText}</span>
          </div>
        )}

        {/* Metadata Bar */}
        {hasToken && report && (
          <div className="text-xs text-[#626975] flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#ECEEF2]">
            <span>
              Reporting period: <strong className="text-[#0C0D0F] font-mono-num">{windowLabel}</strong> (Africa/Nairobi)
              {firstDate && lastDate ? (
                <>
                  {' '}· Daily data returned: <strong className="text-[#0C0D0F] font-mono-num">{firstDate} to {lastDate}</strong> ({rangeDaysCount} day{rangeDaysCount === 1 ? '' : 's'})
                </>
              ) : null}
            </span>
            <span className="font-mono-num">
              Last successful refresh: <strong className="text-[#0C0D0F]">{formatNairobiDateTime(safeText(report.fetchedAt))}</strong>
            </span>
          </div>
        )}

        {/* Honest History Limitation Banner */}
        {hasLimitedHistory && (
          <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-xs text-[#92400E] flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              GA4 currently returned daily rows only for <strong className="font-mono-num">{firstDate} to {lastDate}</strong> ({rangeDaysCount} of {daysNum} requested days). Earlier dates are unavailable from GA4 and are not filled or fabricated.
            </span>
          </div>
        )}

        {/* Headline Metric Cards (from unbroken aggregate query) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          <WebsiteMetricCard
            metric={report?.totals?.activeUsers}
            locked={!hasToken}
            subnoteFallback="Active users"
          />
          <WebsiteMetricCard
            metric={report?.totals?.newUsers}
            locked={!hasToken}
            subnoteFallback="New users (newusers)"
          />
          <WebsiteMetricCard
            metric={report?.totals?.sessions}
            locked={!hasToken}
            subnoteFallback="Sessions"
          />
          <WebsiteMetricCard
            metric={report?.totals?.eventCount}
            locked={!hasToken}
            subnoteFallback="Event count"
          />
          <WebsiteMetricCard
            metric={report?.totals?.conversions}
            locked={!hasToken}
            subnoteFallback="Key events / conversions"
          />
        </div>
      </div>

      {/* Detailed GA4 Charts & Breakdowns (when authenticated and report exists) */}
      {hasToken && report && (
        <>
          {/* Daily Traffic Trend */}
          <section className="bg-white border border-[#E3E6EB] rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#0C0D0F]">Daily Website Traffic Trend ({period.toUpperCase()})</h3>
                <p className="text-xs text-[#626975] mt-0.5">
                  Returned GA4 daily rows only (Africa/Nairobi) · Missing dates are never fabricated
                </p>
              </div>
              {report.sectionStatuses.daily.status === 'error' && report.sectionStatuses.daily.errorMessage && (
                <StatusText label="Query error" tone="danger" />
              )}
            </div>

            {report.sectionStatuses.daily.status === 'error' ? (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-xs text-[#B91C1C]">
                {safeText(report.sectionStatuses.daily.errorMessage, 'Failed to load daily traffic rows from GA4.')}
              </div>
            ) : chartRows.length === 0 ? (
              <div className="h-44 rounded-xl bg-[#F8F9FA] border border-[#ECEEF2] flex items-center justify-center p-4 text-center text-xs text-[#626975]">
                No daily GA4 rows were returned for {windowLabel}.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartRows} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF2" />
                    <XAxis dataKey="dateLabel" tick={{ fill: '#3F444D', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#626975', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #E3E6EB', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line type="monotone" dataKey="Sessions" stroke="#E85000" strokeWidth={2.2} dot={{ r: 3 }} connectNulls={false} />
                    <Line type="monotone" dataKey="ActiveUsers" name="Active users" stroke="#0C0D0F" strokeWidth={2} dot={{ r: 3 }} connectNulls={false} />
                    <Line type="monotone" dataKey="NewUsers" name="New users" stroke="#15803D" strokeWidth={2} dot={{ r: 3 }} connectNulls={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Traffic Sources & Top Pages */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Traffic Sources */}
            <section className="bg-white border border-[#E3E6EB] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#ECEEF2] flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0C0D0F]">Traffic Sources (source / medium)</h3>
                  <p className="text-[11px] text-[#626975] mt-0.5">
                    Non-additive breakdown — do not sum Active users or Sessions across rows.
                  </p>
                </div>
                <span className="text-[11px] text-[#626975] font-mono-num shrink-0">{trafficSources.length} row(s)</span>
              </div>
              {report.sectionStatuses.sources.status === 'error' ? (
                <div className="p-4 text-xs text-[#B91C1C]">
                  {safeText(report.sectionStatuses.sources.errorMessage, 'Failed to load traffic sources.')}
                </div>
              ) : trafficSources.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#626975]">
                  No traffic source rows returned for this window.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E3E6EB] bg-[#F8F9FA] text-[#626975] font-semibold">
                        <th className="py-2.5 px-4">Source / Medium</th>
                        <th className="py-2.5 px-3 text-right">Active users</th>
                        <th className="py-2.5 px-3 text-right">New users</th>
                        <th className="py-2.5 px-3 text-right">Sessions</th>
                        <th className="py-2.5 px-4 text-right">Conv.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEEF2]">
                      {trafficSources.slice(0, 20).map((row, i) => (
                        <tr key={`${row.sourceMedium}-${i}`} className="hover:bg-[#F8F9FA]">
                          <td className="py-2.5 px-4 text-[#0C0D0F] font-medium max-w-[200px] truncate" title={row.sourceMedium}>
                            {row.sourceMedium}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-num">{fmtNum(row.activeUsers)}</td>
                          <td className="py-2.5 px-3 text-right font-mono-num">{fmtNum(row.newUsers)}</td>
                          <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#0C0D0F]">{fmtNum(row.sessions)}</td>
                          <td className="py-2.5 px-4 text-right font-mono-num">{fmtNum(row.conversions)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Top Pages */}
            <section className="bg-white border border-[#E3E6EB] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#ECEEF2] flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0C0D0F]">Top Pages</h3>
                  <p className="text-[11px] text-[#626975] mt-0.5">
                    By unified_page_path_screen · Non-additive across rows.
                  </p>
                </div>
                <span className="text-[11px] text-[#626975] font-mono-num shrink-0">{topPages.length} row(s)</span>
              </div>
              {report.sectionStatuses.pages.status === 'error' ? (
                <div className="p-4 text-xs text-[#B91C1C]">
                  {safeText(report.sectionStatuses.pages.errorMessage, 'Failed to load top pages.')}
                </div>
              ) : topPages.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#626975]">
                  No page rows returned for this window.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E3E6EB] bg-[#F8F9FA] text-[#626975] font-semibold">
                        <th className="py-2.5 px-4">Page path</th>
                        <th className="py-2.5 px-3 text-right">Users</th>
                        <th className="py-2.5 px-3 text-right">Sessions</th>
                        <th className="py-2.5 px-3 text-right">Events</th>
                        <th className="py-2.5 px-4 text-right">Conv.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEEF2]">
                      {topPages.slice(0, 20).map((row, i) => (
                        <tr key={`${row.pagePath}-${i}`} className="hover:bg-[#F8F9FA]">
                          <td className="py-2.5 px-4 font-mono-num text-[#0C0D0F] max-w-[220px] truncate" title={row.pagePath}>
                            {row.pagePath}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-num">{fmtNum(row.activeUsers)}</td>
                          <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#0C0D0F]">{fmtNum(row.sessions)}</td>
                          <td className="py-2.5 px-3 text-right font-mono-num">{fmtNum(row.eventCount)}</td>
                          <td className="py-2.5 px-4 text-right font-mono-num">{fmtNum(row.conversions)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Events & Key Events / Conversions */}
          <section className="bg-white border border-[#E3E6EB] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#ECEEF2] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#0C0D0F]">Events &amp; Key Events / Conversions</h3>
                <p className="text-[11px] text-[#626975] mt-0.5">
                  Additive totals using event_count per GA4 event_name.
                </p>
              </div>
              <StatusText
                label={
                  report.registrationsVerified
                    ? 'Signup event detected'
                    : 'Registrations not yet verified'
                }
                tone={report.registrationsVerified ? 'positive' : 'warning'}
              />
            </div>

            <div className="px-5 py-2.5 bg-[#F8F9FA] border-b border-[#ECEEF2] text-xs text-[#626975]">
              {report.registrationsVerified ? (
                <span>
                  Detected signup event(s):{' '}
                  <strong className="text-[#0C0D0F] font-mono-num">
                    {report.detectedRegistrationEvents
                      .map((e) => `${e.eventName} (${fmtNum(e.eventCount)})`)
                      .join(', ')}
                  </strong>
                  .
                </span>
              ) : (
                <span>
                  No verified signup/registration event (e.g. <span className="font-mono-num">sign_up</span>, <span className="font-mono-num">user_signed_up</span>) was detected in GA4 for this period. Do not report registrations as verified from website metrics alone.
                </span>
              )}
            </div>

            {report.sectionStatuses.events.status === 'error' ? (
              <div className="p-4 text-xs text-[#B91C1C]">
                {safeText(report.sectionStatuses.events.errorMessage, 'Failed to load GA4 events.')}
              </div>
            ) : events.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#626975]">
                No event rows returned for this window.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E3E6EB] bg-[#F8F9FA] text-[#626975] font-semibold">
                      <th className="py-2.5 px-4">Event name</th>
                      <th className="py-2.5 px-3 text-right">Event count</th>
                      <th className="py-2.5 px-4 text-right">Key events / conversions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEEF2]">
                    {events.slice(0, 30).map((row) => (
                      <tr key={row.eventName} className="hover:bg-[#F8F9FA]">
                        <td className="py-2.5 px-4 font-mono-num font-semibold text-[#0C0D0F]">{row.eventName}</td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#0C0D0F]">{fmtNum(row.eventCount)}</td>
                        <td className="py-2.5 px-4 text-right font-mono-num">{fmtNum(row.conversions)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}
