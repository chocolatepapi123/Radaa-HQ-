import type {
  AnalyticsPeriod,
  LiveMetricValue,
  WebsiteAnalyticsReport,
  WebsiteDailyPoint,
  WebsiteEventRow,
  WebsiteSectionStatus,
  WebsiteTopPageRow,
  WebsiteTrafficSourceRow,
} from '../../src/types/analyticsIntegrations.js';
import { createRequestId, logServerError } from './security.js';
import {
  extractDateISO,
  getNairobiDateRange,
  queryWindsorUpstream,
  toNumericOrNull,
} from './windsor.js';

export const GA4_CONNECTOR_ID = 'googleanalytics4' as const;
export const GA4_PROPERTY_ID = '570771466' as const;
export const GA4_LINK_ID = 'link_6b2364652b7081918daeac8eb8c90b3c' as const;
export const GA4_PROPERTY_NAME = 'Radaa Website (GA4)' as const;

const GA4_TOTALS_FIELDS = [
  'active_users',
  'newusers',
  'sessions',
  'event_count',
  'conversions',
] as const;

const GA4_DAILY_FIELDS = [
  'date',
  'active_users',
  'newusers',
  'sessions',
  'event_count',
  'conversions',
] as const;

const GA4_SOURCE_FIELDS = [
  'session_source_medium',
  'active_users',
  'newusers',
  'sessions',
  'conversions',
] as const;

const GA4_PAGE_FIELDS = [
  'unified_page_path_screen',
  'active_users',
  'newusers',
  'sessions',
  'event_count',
  'conversions',
] as const;

const GA4_EVENT_FIELDS = [
  'event_name',
  'event_count',
  'conversions',
] as const;

const SIGNUP_EVENT_NAMES = new Set([
  'sign_up',
  'signup',
  'user_signed_up',
  'registration_complete',
  'complete_registration',
  'account_created',
  'register',
  'registered',
]);

function rowBelongsToProperty(row: Record<string, unknown>): boolean {
  const candidates = [row.account_id, row.property_id, row.account];
  for (const raw of candidates) {
    if (typeof raw === 'string' && raw.trim()) {
      const cleaned = raw.trim().replace(/^properties\//i, '');
      if (/^\d+$/.test(cleaned)) {
        return cleaned === GA4_PROPERTY_ID;
      }
    }
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      return String(raw) === GA4_PROPERTY_ID;
    }
  }
  return true;
}

function makeMetric(opts: {
  key: string;
  label: string;
  value: number | null;
  aggregation: LiveMetricValue['aggregation'];
  note: string;
}): LiveMetricValue {
  if (opts.value === null || !Number.isFinite(opts.value)) {
    return {
      key: opts.key,
      label: opts.label,
      value: null,
      status: 'unavailable',
      aggregation: opts.aggregation,
      note: opts.note,
    };
  }
  return {
    key: opts.key,
    label: opts.label,
    value: opts.value,
    status: opts.value === 0 ? 'zero' : 'value',
    aggregation: opts.aggregation,
    note: opts.note,
  };
}

function unavailableTotals(note: string): WebsiteAnalyticsReport['totals'] {
  return {
    activeUsers: makeMetric({
      key: 'active_users',
      label: 'Active users',
      value: null,
      aggregation: 'property_total',
      note,
    }),
    newUsers: makeMetric({
      key: 'newusers',
      label: 'New users',
      value: null,
      aggregation: 'property_total',
      note,
    }),
    sessions: makeMetric({
      key: 'sessions',
      label: 'Sessions',
      value: null,
      aggregation: 'property_total',
      note,
    }),
    eventCount: makeMetric({
      key: 'event_count',
      label: 'Event count',
      value: null,
      aggregation: 'period_sum',
      note,
    }),
    conversions: makeMetric({
      key: 'conversions',
      label: 'Key events / conversions',
      value: null,
      aggregation: 'period_sum',
      note,
    }),
  };
}

function extractStringField(row: Record<string, unknown>, key: string): string {
  const val = row[key];
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  return '';
}

function isSignupEventName(name: string): boolean {
  const normalized = name.trim().toLowerCase().replace(/[\s-]+/g, '_');
  return SIGNUP_EVENT_NAMES.has(normalized);
}

/**
 * Fetches GA4 website analytics via Windsor.ai using strictly separate requests:
 *   1. Unbroken aggregate totals (never summed from source/page breakdowns)
 *   2. Daily traffic trend (real returned dates only, no gap fabrication)
 *   3. Traffic sources (session_source_medium)
 *   4. Top pages (unified_page_path_screen)
 *   5. Events & conversions (event_name, event_count, conversions)
 */
export async function fetchGa4WebsiteReport(opts: {
  period: AnalyticsPeriod;
  apiKey: string;
}): Promise<WebsiteAnalyticsReport> {
  const { dateFrom, dateTo } = getNairobiDateRange(opts.period);
  const fetchedAt = new Date().toISOString();

  try {
    const [totalsRes, dailyRes, sourcesRes, pagesRes, eventsRes] = await Promise.all([
      queryWindsorUpstream({
        connector: GA4_CONNECTOR_ID,
        accountId: GA4_PROPERTY_ID,
        fields: GA4_TOTALS_FIELDS,
        dateFrom,
        dateTo,
        apiKey: opts.apiKey,
      }),
      queryWindsorUpstream({
        connector: GA4_CONNECTOR_ID,
        accountId: GA4_PROPERTY_ID,
        fields: GA4_DAILY_FIELDS,
        dateFrom,
        dateTo,
        apiKey: opts.apiKey,
      }),
      queryWindsorUpstream({
        connector: GA4_CONNECTOR_ID,
        accountId: GA4_PROPERTY_ID,
        fields: GA4_SOURCE_FIELDS,
        dateFrom,
        dateTo,
        apiKey: opts.apiKey,
      }),
      queryWindsorUpstream({
        connector: GA4_CONNECTOR_ID,
        accountId: GA4_PROPERTY_ID,
        fields: GA4_PAGE_FIELDS,
        dateFrom,
        dateTo,
        apiKey: opts.apiKey,
      }),
      queryWindsorUpstream({
        connector: GA4_CONNECTOR_ID,
        accountId: GA4_PROPERTY_ID,
        fields: GA4_EVENT_FIELDS,
        dateFrom,
        dateTo,
        apiKey: opts.apiKey,
      }),
    ]);

    // 1. Headline Totals (unbroken aggregate query — never sum active_users/sessions across rows/breakdowns)
    let totals = unavailableTotals('No rows returned for selected period');
    let totalsStatus: WebsiteSectionStatus;
    if (!totalsRes.ok) {
      totalsStatus = { status: 'error', rowsCount: 0, errorMessage: totalsRes.message };
      totals = unavailableTotals(totalsRes.message);
    } else {
      const scoped = totalsRes.rows.filter(rowBelongsToProperty);
      if (scoped.length === 0) {
        totalsStatus = { status: 'empty', rowsCount: 0 };
      } else if (scoped.length === 1) {
        const row = scoped[0];
        totals = {
          activeUsers: makeMetric({
            key: 'active_users',
            label: 'Active users',
            value: toNumericOrNull(row.active_users),
            aggregation: 'property_total',
            note: 'Unbroken period total (non-additive across breakdowns)',
          }),
          newUsers: makeMetric({
            key: 'newusers',
            label: 'New users',
            value: toNumericOrNull(row.newusers),
            aggregation: 'property_total',
            note: 'Unbroken period total (field: newusers)',
          }),
          sessions: makeMetric({
            key: 'sessions',
            label: 'Sessions',
            value: toNumericOrNull(row.sessions),
            aggregation: 'property_total',
            note: 'Unbroken period total (non-additive across breakdowns)',
          }),
          eventCount: makeMetric({
            key: 'event_count',
            label: 'Event count',
            value: toNumericOrNull(row.event_count),
            aggregation: 'period_sum',
            note: 'Total GA4 event_count in period',
          }),
          conversions: makeMetric({
            key: 'conversions',
            label: 'Key events / conversions',
            value: toNumericOrNull(row.conversions),
            aggregation: 'period_sum',
            note: 'Reported GA4 conversions / key events',
          }),
        };
        totalsStatus = { status: 'connected', rowsCount: 1 };
      } else {
        // Guard against unexpected multi-row response: never sum non-additive active_users/sessions
        const eventNums = scoped.map((r) => toNumericOrNull(r.event_count)).filter((n): n is number => n !== null);
        const convNums = scoped.map((r) => toNumericOrNull(r.conversions)).filter((n): n is number => n !== null);
        totals = {
          activeUsers: makeMetric({
            key: 'active_users',
            label: 'Active users',
            value: null,
            aggregation: 'property_total',
            note: `Multiple rows (${scoped.length}) returned; non-additive metric not summed`,
          }),
          newUsers: makeMetric({
            key: 'newusers',
            label: 'New users',
            value: null,
            aggregation: 'property_total',
            note: `Multiple rows (${scoped.length}) returned; aggregate total ambiguous`,
          }),
          sessions: makeMetric({
            key: 'sessions',
            label: 'Sessions',
            value: null,
            aggregation: 'property_total',
            note: `Multiple rows (${scoped.length}) returned; non-additive metric not summed`,
          }),
          eventCount: makeMetric({
            key: 'event_count',
            label: 'Event count',
            value: eventNums.length > 0 ? eventNums.reduce((a, b) => a + b, 0) : null,
            aggregation: 'period_sum',
            note: 'Summed event_count across returned rows',
          }),
          conversions: makeMetric({
            key: 'conversions',
            label: 'Key events / conversions',
            value: convNums.length > 0 ? convNums.reduce((a, b) => a + b, 0) : null,
            aggregation: 'period_sum',
            note: 'Summed conversions across returned rows',
          }),
        };
        totalsStatus = { status: 'connected', rowsCount: scoped.length };
      }
    }

    // 2. Daily Traffic Trend (only actual dates returned — never fabricate missing dates)
    let timeseries: WebsiteDailyPoint[] = [];
    let dailyStatus: WebsiteSectionStatus;
    if (!dailyRes.ok) {
      dailyStatus = { status: 'error', rowsCount: 0, errorMessage: dailyRes.message };
    } else {
      const scoped = dailyRes.rows.filter(rowBelongsToProperty);
      const byDate = new Map<string, Record<string, unknown>[]>();
      for (const row of scoped) {
        const iso = extractDateISO(row);
        if (!iso) continue;
        const list = byDate.get(iso) ?? [];
        list.push(row);
        byDate.set(iso, list);
      }

      const sortedDates = [...byDate.keys()].sort((a, b) => a.localeCompare(b));
      timeseries = sortedDates.map((iso) => {
        const rowsForDay = byDate.get(iso)!;
        if (rowsForDay.length === 1) {
          const r = rowsForDay[0];
          return {
            date: iso,
            activeUsers: toNumericOrNull(r.active_users),
            newUsers: toNumericOrNull(r.newusers),
            sessions: toNumericOrNull(r.sessions),
            eventCount: toNumericOrNull(r.event_count),
            conversions: toNumericOrNull(r.conversions),
          };
        }
        // If duplicate date rows occur, do not blindly double-count activeUsers/sessions
        const evNums = rowsForDay.map((r) => toNumericOrNull(r.event_count)).filter((n): n is number => n !== null);
        const cvNums = rowsForDay.map((r) => toNumericOrNull(r.conversions)).filter((n): n is number => n !== null);
        return {
          date: iso,
          activeUsers: null,
          newUsers: null,
          sessions: null,
          eventCount: evNums.length > 0 ? evNums.reduce((a, b) => a + b, 0) : null,
          conversions: cvNums.length > 0 ? cvNums.reduce((a, b) => a + b, 0) : null,
        };
      });

      dailyStatus = {
        status: timeseries.length > 0 ? 'connected' : 'empty',
        rowsCount: timeseries.length,
      };
    }

    // 3. Traffic Sources (session_source_medium) — kept strictly separate from headline totals
    let trafficSources: WebsiteTrafficSourceRow[] = [];
    let sourcesStatus: WebsiteSectionStatus;
    if (!sourcesRes.ok) {
      sourcesStatus = { status: 'error', rowsCount: 0, errorMessage: sourcesRes.message };
    } else {
      const scoped = sourcesRes.rows.filter(rowBelongsToProperty);
      trafficSources = scoped
        .map((r) => ({
          sourceMedium: extractStringField(r, 'session_source_medium') || '(not set)',
          activeUsers: toNumericOrNull(r.active_users),
          newUsers: toNumericOrNull(r.newusers),
          sessions: toNumericOrNull(r.sessions),
          conversions: toNumericOrNull(r.conversions),
        }))
        .sort((a, b) => (b.sessions ?? b.activeUsers ?? -1) - (a.sessions ?? a.activeUsers ?? -1));

      sourcesStatus = {
        status: trafficSources.length > 0 ? 'connected' : 'empty',
        rowsCount: trafficSources.length,
      };
    }

    // 4. Top Pages (unified_page_path_screen)
    let topPages: WebsiteTopPageRow[] = [];
    let pagesStatus: WebsiteSectionStatus;
    if (!pagesRes.ok) {
      pagesStatus = { status: 'error', rowsCount: 0, errorMessage: pagesRes.message };
    } else {
      const scoped = pagesRes.rows.filter(rowBelongsToProperty);
      topPages = scoped
        .map((r) => ({
          pagePath: extractStringField(r, 'unified_page_path_screen') || '(not set)',
          activeUsers: toNumericOrNull(r.active_users),
          newUsers: toNumericOrNull(r.newusers),
          sessions: toNumericOrNull(r.sessions),
          eventCount: toNumericOrNull(r.event_count),
          conversions: toNumericOrNull(r.conversions),
        }))
        .sort((a, b) => (b.sessions ?? b.activeUsers ?? b.eventCount ?? -1) - (a.sessions ?? a.activeUsers ?? a.eventCount ?? -1));

      pagesStatus = {
        status: topPages.length > 0 ? 'connected' : 'empty',
        rowsCount: topPages.length,
      };
    }

    // 5. Events & Key Events / Conversions (event_count is additive per event name)
    let events: WebsiteEventRow[] = [];
    let eventsStatus: WebsiteSectionStatus;
    if (!eventsRes.ok) {
      eventsStatus = { status: 'error', rowsCount: 0, errorMessage: eventsRes.message };
    } else {
      const scoped = eventsRes.rows.filter(rowBelongsToProperty);
      const byName = new Map<string, { eventCount: number | null; conversions: number | null }>();
      for (const r of scoped) {
        const name = extractStringField(r, 'event_name') || '(unnamed)';
        const prev = byName.get(name) ?? { eventCount: null, conversions: null };
        const ec = toNumericOrNull(r.event_count);
        const cv = toNumericOrNull(r.conversions);
        if (ec !== null) prev.eventCount = (prev.eventCount ?? 0) + ec;
        if (cv !== null) prev.conversions = (prev.conversions ?? 0) + cv;
        byName.set(name, prev);
      }

      events = [...byName.entries()]
        .map(([eventName, vals]) => ({
          eventName,
          eventCount: vals.eventCount,
          conversions: vals.conversions,
        }))
        .sort((a, b) => (b.eventCount ?? -1) - (a.eventCount ?? -1));

      eventsStatus = {
        status: events.length > 0 ? 'connected' : 'empty',
        rowsCount: events.length,
      };
    }

    const detectedRegistrationEvents = events.filter(
      (ev) => isSignupEventName(ev.eventName) && (ev.eventCount ?? 0) > 0
    );
    const registrationsVerified = detectedRegistrationEvents.length > 0;

    const allStatuses = [totalsStatus, dailyStatus, sourcesStatus, pagesStatus, eventsStatus];
    const anyConnected = allStatuses.some((s) => s.status === 'connected');
    const allErrors = allStatuses.every((s) => s.status === 'error');

    const status: WebsiteAnalyticsReport['status'] = allErrors
      ? 'error'
      : anyConnected
        ? 'connected'
        : 'empty';

    const errorMessage = allErrors
      ? totalsStatus.errorMessage || dailyStatus.errorMessage || 'All GA4 queries failed.'
      : undefined;

    const availableDateRange = {
      firstDate: timeseries.length > 0 ? timeseries[0].date : null,
      lastDate: timeseries.length > 0 ? timeseries[timeseries.length - 1].date : null,
      daysCount: timeseries.length,
    };

    return {
      ok: true,
      connector: GA4_CONNECTOR_ID,
      propertyName: GA4_PROPERTY_NAME,
      propertyId: GA4_PROPERTY_ID,
      linkId: GA4_LINK_ID,
      period: opts.period,
      timezone: 'Africa/Nairobi',
      dateFrom,
      dateTo,
      fetchedAt,
      status,
      errorMessage,
      availableDateRange,
      totals,
      timeseries,
      trafficSources,
      topPages,
      events,
      registrationsVerified,
      detectedRegistrationEvents,
      sectionStatuses: {
        totals: totalsStatus,
        daily: dailyStatus,
        sources: sourcesStatus,
        pages: pagesStatus,
        events: eventsStatus,
      },
    };
  } catch (err) {
    const requestId = createRequestId();
    logServerError('fetchGa4WebsiteReport', requestId, err, [opts.apiKey]);
    const msg = `Unable to process GA4 website report (ref ${requestId}).`;
    return {
      ok: false,
      connector: GA4_CONNECTOR_ID,
      propertyName: GA4_PROPERTY_NAME,
      propertyId: GA4_PROPERTY_ID,
      linkId: GA4_LINK_ID,
      period: opts.period,
      timezone: 'Africa/Nairobi',
      dateFrom,
      dateTo,
      fetchedAt,
      status: 'error',
      errorMessage: msg,
      availableDateRange: { firstDate: null, lastDate: null, daysCount: 0 },
      totals: unavailableTotals(msg),
      timeseries: [],
      trafficSources: [],
      topPages: [],
      events: [],
      registrationsVerified: false,
      detectedRegistrationEvents: [],
      sectionStatuses: {
        totals: { status: 'error', rowsCount: 0, errorMessage: msg },
        daily: { status: 'error', rowsCount: 0, errorMessage: msg },
        sources: { status: 'error', rowsCount: 0, errorMessage: msg },
        pages: { status: 'error', rowsCount: 0, errorMessage: msg },
        events: { status: 'error', rowsCount: 0, errorMessage: msg },
      },
    };
  }
}
