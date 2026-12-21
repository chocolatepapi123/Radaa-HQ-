import type {
  AnalyticsPeriod,
  InstagramProfileSnapshot,
  IntegrationConnectionStatus,
  IntegrationSlotInfo,
  LiveConnectorId,
  LiveDailyPoint,
  LiveMetricValue,
  LiveSourceReport,
  MetricAggregation,
  MetricValueStatus,
  SourcesStatusResponse,
  WebsiteAnalyticsReport,
  WebsiteDailyPoint,
  WebsiteEventRow,
  WebsiteSectionStatus,
  WebsiteTopPageRow,
  WebsiteTrafficSourceRow,
  WindsorAnalyticsPayload,
} from '../types/analyticsIntegrations';

export const DEFAULT_ANALYTICS_ERROR = 'An unexpected analytics error occurred.';

function redactSensitiveText(text: string): string {
  return text
    .replace(/Bearer\s+[A-Za-z0-9._\-+/=]+/gi, 'Bearer [REDACTED]')
    .replace(/(api[_-]?key|token|secret|password|authorization)\s*[:=]\s*[^\s,;]+/gi, '$1=[REDACTED]');
}

/**
 * Safely normalizes any error payload (`string`, `Error`, `{ code, message }`,
 * `{ code, error }`, `{ error: { code, message } }`, etc.) into a plain string
 * so raw objects are never rendered as React children.
 */
export function formatAnalyticsError(
  value: unknown,
  fallback = DEFAULT_ANALYTICS_ERROR
): string {
  if (value === null || value === undefined) return fallback;

  if (typeof value === 'string') {
    const trimmed = redactSensitiveText(value.trim());
    return trimmed || fallback;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (value instanceof Error) {
    const trimmed = redactSensitiveText(value.message.trim());
    return trimmed || fallback;
  }

  if (typeof value === 'object' && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>;

    if (typeof rec.message === 'string' && rec.message.trim()) {
      return redactSensitiveText(rec.message.trim());
    }

    if (typeof rec.error === 'string' && rec.error.trim()) {
      return redactSensitiveText(rec.error.trim());
    }

    if (rec.error && typeof rec.error === 'object' && !Array.isArray(rec.error)) {
      const nested = rec.error as Record<string, unknown>;
      if (typeof nested.message === 'string' && nested.message.trim()) {
        return redactSensitiveText(nested.message.trim());
      }
      if (typeof nested.error === 'string' && nested.error.trim()) {
        return redactSensitiveText(nested.error.trim());
      }
      if (typeof nested.code === 'string' && nested.code.trim()) {
        return `${fallback} (${nested.code.trim()})`;
      }
    }

    if (typeof rec.detail === 'string' && rec.detail.trim()) {
      return redactSensitiveText(rec.detail.trim());
    }

    if (typeof rec.code === 'string' && rec.code.trim()) {
      return `${fallback} (${rec.code.trim()})`;
    }
  }

  return fallback;
}

export function extractOptionalAnalyticsError(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' && !value.trim()) return null;
  return formatAnalyticsError(value);
}

export function extractAnalyticsErrorCode(value: unknown): string | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const rec = value as Record<string, unknown>;
  if (typeof rec.code === 'string' && rec.code.trim()) {
    return rec.code.trim();
  }
  if (rec.error && typeof rec.error === 'object' && !Array.isArray(rec.error)) {
    const nested = rec.error as Record<string, unknown>;
    if (typeof nested.code === 'string' && nested.code.trim()) {
      return nested.code.trim();
    }
  }
  return undefined;
}

export function extractAnalyticsRequestId(value: unknown): string | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const rec = value as Record<string, unknown>;
  if (typeof rec.requestId === 'string' && rec.requestId.trim()) {
    return redactSensitiveText(rec.requestId.trim());
  }
  if (rec.error && typeof rec.error === 'object' && !Array.isArray(rec.error)) {
    const nested = rec.error as Record<string, unknown>;
    if (typeof nested.requestId === 'string' && nested.requestId.trim()) {
      return redactSensitiveText(nested.requestId.trim());
    }
  }
  return undefined;
}

function defaultHttpErrorMessage(status: number): string {
  if (status === 500) return 'Live analytics server returned an internal error (HTTP 500).';
  if (status === 502) return 'Bad gateway (HTTP 502) from analytics server or Windsor.ai.';
  if (status === 503) return 'Live analytics service is temporarily unavailable (HTTP 503).';
  if (status === 504) return 'Live analytics request timed out (HTTP 504).';
  if (status === 401) return 'Invalid or missing founder access token.';
  return `Live analytics request failed (HTTP ${status}).`;
}

function summarizeNonJsonResponse(rawText: string, status: number): string {
  const base = defaultHttpErrorMessage(status);
  const trimmed = rawText.trim();
  if (!trimmed) return base;
  if (/^\s*(?:<!doctype|<html)/i.test(trimmed)) {
    return `${base} Server returned an HTML page instead of JSON.`;
  }
  const cleanSnippet = redactSensitiveText(trimmed.replace(/\s+/g, ' ')).slice(0, 140);
  return cleanSnippet ? `${base} (${cleanSnippet})` : base;
}

export interface ParsedAnalyticsResponse {
  isJson: boolean;
  json: unknown;
  code?: string;
  requestId?: string;
  errorMessage: string | null;
}

export function parseAnalyticsResponseBody(
  rawText: string,
  status: number
): ParsedAnalyticsResponse {
  const trimmed = typeof rawText === 'string' ? rawText.trim() : '';

  if (!trimmed) {
    return {
      isJson: false,
      json: null,
      errorMessage: status >= 400 ? defaultHttpErrorMessage(status) : 'Empty response from analytics server.',
    };
  }

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      isJson: false,
      json: null,
      errorMessage:
        status >= 400
          ? summarizeNonJsonResponse(trimmed, status)
          : summarizeNonJsonResponse(trimmed, 502),
    };
  }

  const code = extractAnalyticsErrorCode(parsed);
  const requestId = extractAnalyticsRequestId(parsed);
  const isFailurePayload =
    status >= 400 ||
    (Boolean(parsed) &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      (parsed as Record<string, unknown>).ok === false);

  if (!isFailurePayload) {
    return {
      isJson: true,
      json: parsed,
      code,
      requestId,
      errorMessage: null,
    };
  }

  const baseMessage = formatAnalyticsError(parsed, defaultHttpErrorMessage(status));
  const withRef =
    requestId && !baseMessage.includes(requestId)
      ? `${baseMessage} (Ref: ${requestId})`
      : baseMessage;

  return {
    isJson: true,
    json: parsed,
    code,
    requestId,
    errorMessage: withRef,
  };
}

export function safeText(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return redactSensitiveText(value);
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'boolean') return String(value);
  if (value && typeof value === 'object') {
    const extracted = extractOptionalAnalyticsError(value);
    if (extracted && extracted !== DEFAULT_ANALYTICS_ERROR) {
      return extracted;
    }
  }
  return fallback;
}

const VALID_PERIODS = new Set<AnalyticsPeriod>(['7d', '30d', '90d']);
const VALID_METRIC_STATUSES = new Set<MetricValueStatus>([
  'value',
  'zero',
  'unavailable',
  'unsupported',
]);
const VALID_AGGREGATIONS = new Set<MetricAggregation>([
  'latest_snapshot',
  'current_snapshot',
  'period_sum',
  'derived_sum',
  'property_total',
]);
const VALID_REPORT_STATUSES = new Set(['connected', 'empty', 'error']);
const VALID_SLOT_STATUSES = new Set<IntegrationConnectionStatus>([
  'connected',
  'ready',
  'error',
  'pending',
  'parked',
  'not_implemented',
]);

function asFiniteNumberOrNull(val: unknown): number | null {
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

function normalizeMetricValue(key: string, raw: unknown): LiveMetricValue | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const metricKey = safeText(r.key, key) || key;
  const status: MetricValueStatus =
    typeof r.status === 'string' && VALID_METRIC_STATUSES.has(r.status as MetricValueStatus)
      ? (r.status as MetricValueStatus)
      : 'unavailable';
  const aggregation: MetricAggregation =
    typeof r.aggregation === 'string' && VALID_AGGREGATIONS.has(r.aggregation as MetricAggregation)
      ? (r.aggregation as MetricAggregation)
      : 'period_sum';

  return {
    key: metricKey,
    label: safeText(r.label, metricKey),
    value: asFiniteNumberOrNull(r.value),
    status,
    aggregation,
    note: typeof r.note === 'string' ? redactSensitiveText(r.note) : undefined,
    delta: r.delta === undefined ? undefined : asFiniteNumberOrNull(r.delta),
    deltaPercent: r.deltaPercent === undefined ? undefined : asFiniteNumberOrNull(r.deltaPercent),
  };
}

function normalizeDailyPoint(raw: unknown): LiveDailyPoint | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const date = safeText(r.date);
  if (!date) return null;
  return {
    date,
    followersCount: asFiniteNumberOrNull(r.followersCount),
    views: asFiniteNumberOrNull(r.views),
    reach1d: asFiniteNumberOrNull(r.reach1d),
    likes: asFiniteNumberOrNull(r.likes),
    comments: asFiniteNumberOrNull(r.comments),
    shares: asFiniteNumberOrNull(r.shares),
    totalInteractions: asFiniteNumberOrNull(r.totalInteractions),
    engagement: asFiniteNumberOrNull(r.engagement),
    profileViews: asFiniteNumberOrNull(r.profileViews),
  };
}

function normalizeProfileSnapshot(raw: unknown): InstagramProfileSnapshot | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const status =
    typeof r.status === 'string' && VALID_REPORT_STATUSES.has(r.status)
      ? (r.status as InstagramProfileSnapshot['status'])
      : 'empty';
  return {
    status,
    accountName: typeof r.accountName === 'string' ? safeText(r.accountName) : null,
    username: typeof r.username === 'string' ? safeText(r.username) : null,
    followersCount: asFiniteNumberOrNull(r.followersCount),
    mediaCount: asFiniteNumberOrNull(r.mediaCount),
    fetchedAt: safeText(r.fetchedAt),
    errorMessage: extractOptionalAnalyticsError(r.errorMessage) ?? undefined,
  };
}

export function normalizeLiveSourceReport(
  raw: unknown,
  fallbackConnector?: LiveConnectorId
): LiveSourceReport | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const connector: LiveConnectorId =
    r.connector === 'instagram' || r.connector === 'tiktok_organic'
      ? r.connector
      : fallbackConnector ?? 'instagram';
  const period: AnalyticsPeriod =
    typeof r.period === 'string' && VALID_PERIODS.has(r.period as AnalyticsPeriod)
      ? (r.period as AnalyticsPeriod)
      : '30d';
  const status =
    typeof r.status === 'string' && VALID_REPORT_STATUSES.has(r.status)
      ? (r.status as LiveSourceReport['status'])
      : 'error';

  const metrics: Record<string, LiveMetricValue> = {};
  if (r.metrics && typeof r.metrics === 'object' && !Array.isArray(r.metrics)) {
    for (const [k, v] of Object.entries(r.metrics as Record<string, unknown>)) {
      const normalized = normalizeMetricValue(k, v);
      if (normalized) {
        metrics[k] = normalized;
      }
    }
  }

  const timeseries = Array.isArray(r.timeseries)
    ? r.timeseries
        .map(normalizeDailyPoint)
        .filter((pt): pt is LiveDailyPoint => pt !== null)
    : [];

  const errorMessage = extractOptionalAnalyticsError(r.errorMessage) ?? undefined;

  return {
    connector,
    platformName: safeText(r.platformName, connector === 'instagram' ? 'Instagram' : 'TikTok'),
    accountName: safeText(r.accountName, connector === 'instagram' ? 'radaa_app' : 'radaa'),
    accountId: safeText(r.accountId),
    period,
    timezone: 'Africa/Nairobi',
    dateFrom: safeText(r.dateFrom),
    dateTo: safeText(r.dateTo),
    status,
    fetchedAt: safeText(r.fetchedAt),
    rowsCount: typeof r.rowsCount === 'number' && Number.isFinite(r.rowsCount) ? r.rowsCount : timeseries.length,
    dailyRowsCount:
      typeof r.dailyRowsCount === 'number' && Number.isFinite(r.dailyRowsCount)
        ? r.dailyRowsCount
        : undefined,
    errorMessage,
    insightsErrorMessage: extractOptionalAnalyticsError(r.insightsErrorMessage) ?? undefined,
    profileSnapshot: normalizeProfileSnapshot(r.profileSnapshot),
    metrics,
    timeseries,
    availableFields: Array.isArray(r.availableFields)
      ? r.availableFields.filter((f): f is string => typeof f === 'string')
      : [],
    unsupportedFields: Array.isArray(r.unsupportedFields)
      ? r.unsupportedFields.filter((f): f is string => typeof f === 'string')
      : [],
  };
}

export function normalizeWindsorPayload(raw: unknown): WindsorAnalyticsPayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (!r.sources || typeof r.sources !== 'object' || Array.isArray(r.sources)) return null;
  const rawSources = r.sources as Record<string, unknown>;

  const sources: Partial<Record<LiveConnectorId, LiveSourceReport>> = {};
  const ig = normalizeLiveSourceReport(rawSources.instagram, 'instagram');
  if (ig) sources.instagram = ig;
  const tt = normalizeLiveSourceReport(rawSources.tiktok_organic, 'tiktok_organic');
  if (tt) sources.tiktok_organic = tt;

  const period: AnalyticsPeriod =
    typeof r.period === 'string' && VALID_PERIODS.has(r.period as AnalyticsPeriod)
      ? (r.period as AnalyticsPeriod)
      : '30d';

  return {
    ok: Boolean(r.ok ?? true),
    timezone: 'Africa/Nairobi',
    period,
    dateFrom: safeText(r.dateFrom),
    dateTo: safeText(r.dateTo),
    fetchedAt: safeText(r.fetchedAt),
    sources,
  };
}

export function normalizeSourcesStatus(raw: unknown): SourcesStatusResponse | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.slots)) return null;

  const slots: IntegrationSlotInfo[] = r.slots
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object' && !Array.isArray(item)))
    .map((s) => {
      const cat = s.category;
      const category: IntegrationSlotInfo['category'] =
        cat === 'social' || cat === 'web' || cat === 'search' || cat === 'product'
          ? cat
          : 'social';
      const status: IntegrationConnectionStatus =
        typeof s.status === 'string' && VALID_SLOT_STATUSES.has(s.status as IntegrationConnectionStatus)
          ? (s.status as IntegrationConnectionStatus)
          : 'pending';
      const plannedEvents = Array.isArray(s.plannedEvents)
        ? s.plannedEvents
            .filter((ev): ev is Record<string, unknown> => Boolean(ev && typeof ev === 'object' && !Array.isArray(ev)))
            .map((ev) => ({
              name: safeText(ev.name),
              category: safeText(ev.category),
              description: safeText(ev.description),
            }))
            .filter((ev) => ev.name.length > 0)
        : undefined;

      return {
        id: safeText(s.id, 'slot'),
        name: safeText(s.name, 'Source'),
        provider: safeText(s.provider),
        connectorId: typeof s.connectorId === 'string' ? safeText(s.connectorId) : undefined,
        accountName: typeof s.accountName === 'string' ? safeText(s.accountName) : undefined,
        accountId: typeof s.accountId === 'string' ? safeText(s.accountId) : undefined,
        category,
        status,
        statusLabel: safeText(s.statusLabel, 'Pending'),
        description: safeText(s.description),
        setupGuidance: safeText(s.setupGuidance),
        plannedEvents,
      };
    });

  return {
    ok: Boolean(r.ok ?? true),
    timezone: 'Africa/Nairobi',
    windsorConfigured: Boolean(r.windsorConfigured),
    accessGateConfigured: Boolean(r.accessGateConfigured),
    slots,
  };
}

function normalizeWebsiteSectionStatus(raw: unknown): WebsiteSectionStatus {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { status: 'empty', rowsCount: 0 };
  }
  const r = raw as Record<string, unknown>;
  const status =
    typeof r.status === 'string' && VALID_REPORT_STATUSES.has(r.status)
      ? (r.status as WebsiteSectionStatus['status'])
      : 'empty';
  return {
    status,
    rowsCount: typeof r.rowsCount === 'number' && Number.isFinite(r.rowsCount) ? r.rowsCount : 0,
    errorMessage: extractOptionalAnalyticsError(r.errorMessage) ?? undefined,
  };
}

function fallbackWebsiteMetric(key: string, label: string): LiveMetricValue {
  return {
    key,
    label,
    value: null,
    status: 'unavailable',
    aggregation: key === 'event_count' || key === 'conversions' ? 'period_sum' : 'property_total',
    note: 'Unavailable',
  };
}

export function normalizeWebsiteReport(raw: unknown): WebsiteAnalyticsReport | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (r.connector !== 'googleanalytics4') return null;

  const period: AnalyticsPeriod =
    typeof r.period === 'string' && VALID_PERIODS.has(r.period as AnalyticsPeriod)
      ? (r.period as AnalyticsPeriod)
      : '30d';
  const status: WebsiteAnalyticsReport['status'] =
    typeof r.status === 'string' && VALID_REPORT_STATUSES.has(r.status)
      ? (r.status as WebsiteAnalyticsReport['status'])
      : 'error';

  const rawRange =
    r.availableDateRange && typeof r.availableDateRange === 'object' && !Array.isArray(r.availableDateRange)
      ? (r.availableDateRange as Record<string, unknown>)
      : {};

  const rawTotals =
    r.totals && typeof r.totals === 'object' && !Array.isArray(r.totals)
      ? (r.totals as Record<string, unknown>)
      : {};

  const timeseries: WebsiteDailyPoint[] = Array.isArray(r.timeseries)
    ? r.timeseries
        .filter((pt): pt is Record<string, unknown> => Boolean(pt && typeof pt === 'object' && !Array.isArray(pt)))
        .map((pt) => ({
          date: safeText(pt.date),
          activeUsers: asFiniteNumberOrNull(pt.activeUsers),
          newUsers: asFiniteNumberOrNull(pt.newUsers),
          sessions: asFiniteNumberOrNull(pt.sessions),
          eventCount: asFiniteNumberOrNull(pt.eventCount),
          conversions: asFiniteNumberOrNull(pt.conversions),
        }))
        .filter((pt) => pt.date.length > 0)
    : [];

  const trafficSources: WebsiteTrafficSourceRow[] = Array.isArray(r.trafficSources)
    ? r.trafficSources
        .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === 'object' && !Array.isArray(row)))
        .map((row) => ({
          sourceMedium: safeText(row.sourceMedium, '(not set)'),
          activeUsers: asFiniteNumberOrNull(row.activeUsers),
          newUsers: asFiniteNumberOrNull(row.newUsers),
          sessions: asFiniteNumberOrNull(row.sessions),
          conversions: asFiniteNumberOrNull(row.conversions),
        }))
    : [];

  const topPages: WebsiteTopPageRow[] = Array.isArray(r.topPages)
    ? r.topPages
        .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === 'object' && !Array.isArray(row)))
        .map((row) => ({
          pagePath: safeText(row.pagePath, '(not set)'),
          activeUsers: asFiniteNumberOrNull(row.activeUsers),
          newUsers: asFiniteNumberOrNull(row.newUsers),
          sessions: asFiniteNumberOrNull(row.sessions),
          eventCount: asFiniteNumberOrNull(row.eventCount),
          conversions: asFiniteNumberOrNull(row.conversions),
        }))
    : [];

  const normalizeEvents = (arr: unknown): WebsiteEventRow[] =>
    Array.isArray(arr)
      ? arr
          .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === 'object' && !Array.isArray(row)))
          .map((row) => ({
            eventName: safeText(row.eventName, '(unnamed)'),
            eventCount: asFiniteNumberOrNull(row.eventCount),
            conversions: asFiniteNumberOrNull(row.conversions),
          }))
      : [];

  const events = normalizeEvents(r.events);
  const detectedRegistrationEvents = normalizeEvents(r.detectedRegistrationEvents);

  const rawStatuses =
    r.sectionStatuses && typeof r.sectionStatuses === 'object' && !Array.isArray(r.sectionStatuses)
      ? (r.sectionStatuses as Record<string, unknown>)
      : {};

  return {
    ok: Boolean(r.ok ?? true),
    connector: 'googleanalytics4',
    propertyName: safeText(r.propertyName, 'Radaa Website (GA4)'),
    propertyId: safeText(r.propertyId, '570771466'),
    linkId: safeText(r.linkId, 'link_6b2364652b7081918daeac8eb8c90b3c'),
    period,
    timezone: 'Africa/Nairobi',
    dateFrom: safeText(r.dateFrom),
    dateTo: safeText(r.dateTo),
    fetchedAt: safeText(r.fetchedAt),
    status,
    errorMessage: extractOptionalAnalyticsError(r.errorMessage) ?? undefined,
    availableDateRange: {
      firstDate: typeof rawRange.firstDate === 'string' && rawRange.firstDate ? safeText(rawRange.firstDate) : null,
      lastDate: typeof rawRange.lastDate === 'string' && rawRange.lastDate ? safeText(rawRange.lastDate) : null,
      daysCount: typeof rawRange.daysCount === 'number' && Number.isFinite(rawRange.daysCount) ? rawRange.daysCount : timeseries.length,
    },
    totals: {
      activeUsers: normalizeMetricValue('active_users', rawTotals.activeUsers) ?? fallbackWebsiteMetric('active_users', 'Active users'),
      newUsers: normalizeMetricValue('newusers', rawTotals.newUsers) ?? fallbackWebsiteMetric('newusers', 'New users'),
      sessions: normalizeMetricValue('sessions', rawTotals.sessions) ?? fallbackWebsiteMetric('sessions', 'Sessions'),
      eventCount: normalizeMetricValue('event_count', rawTotals.eventCount) ?? fallbackWebsiteMetric('event_count', 'Event count'),
      conversions: normalizeMetricValue('conversions', rawTotals.conversions) ?? fallbackWebsiteMetric('conversions', 'Key events / conversions'),
    },
    timeseries,
    trafficSources,
    topPages,
    events,
    registrationsVerified: Boolean(r.registrationsVerified) && detectedRegistrationEvents.length > 0,
    detectedRegistrationEvents,
    sectionStatuses: {
      totals: normalizeWebsiteSectionStatus(rawStatuses.totals),
      daily: normalizeWebsiteSectionStatus(rawStatuses.daily),
      sources: normalizeWebsiteSectionStatus(rawStatuses.sources),
      pages: normalizeWebsiteSectionStatus(rawStatuses.pages),
      events: normalizeWebsiteSectionStatus(rawStatuses.events),
    },
  };
}
