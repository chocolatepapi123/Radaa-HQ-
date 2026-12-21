import type {
  AnalyticsPeriod,
  InstagramProfileSnapshot,
  LiveConnectorId,
  LiveDailyPoint,
  LiveMetricValue,
  LiveSourceReport,
} from '../../src/types/analyticsIntegrations.js';
import { createRequestId, logServerError, sanitizeErrorMessage } from './security.js';

interface ConnectorAllowlistConfig {
  connector: LiveConnectorId;
  platformName: string;
  accountName: string;
  accountId: string;
  queryFields: readonly string[];
  snapshotField: string;
  additiveFields: readonly string[];
  fieldLabels: Record<string, string>;
}

const INSTAGRAM_PROFILE_FIELDS = [
  'account_name',
  'username',
  'followers_count',
  'media_count',
] as const;

const INSTAGRAM_INSIGHTS_FIELDS = [
  'date',
  'views',
  'reach_1d',
  'likes',
  'shares',
  'comments',
  'total_interactions',
] as const;

export const CONNECTOR_ALLOWLIST: Record<LiveConnectorId, ConnectorAllowlistConfig> = {
  instagram: {
    connector: 'instagram',
    platformName: 'Instagram',
    accountName: 'radaa_app',
    accountId: '17841435685147620',
    queryFields: INSTAGRAM_INSIGHTS_FIELDS,
    snapshotField: 'followers_count',
    additiveFields: ['views', 'reach_1d', 'likes', 'comments', 'shares', 'total_interactions'],
    fieldLabels: {
      followers_count: 'Followers',
      media_count: 'Media count',
      views: 'Views',
      reach_1d: 'Daily reach (sum)',
      likes: 'Likes',
      comments: 'Comments',
      shares: 'Shares',
      total_interactions: 'Total interactions',
      engagement: 'Engagement',
    },
  },
  tiktok_organic: {
    connector: 'tiktok_organic',
    platformName: 'TikTok',
    accountName: 'radaa',
    accountId: '_000LlZ5MSgy8m6HTG471Gad0HHT8fLVE56b',
    queryFields: [
      'date',
      'account_id',
      'account_name',
      'total_followers_count',
      'video_views',
      'likes',
      'comments',
      'shares',
      'profile_views',
    ],
    snapshotField: 'total_followers_count',
    additiveFields: ['video_views', 'likes', 'comments', 'shares', 'profile_views'],
    fieldLabels: {
      total_followers_count: 'Followers',
      video_views: 'Video views',
      likes: 'Likes',
      comments: 'Comments',
      shares: 'Shares',
      profile_views: 'Profile views',
      engagement: 'Engagement',
    },
  },
};

export function parsePeriodParam(raw: string | undefined): AnalyticsPeriod | null {
  const normalized = (raw ?? '30d').trim().toLowerCase();
  if (normalized === '7d' || normalized === '30d' || normalized === '90d') {
    return normalized;
  }
  return null;
}

export function parseSourceParam(raw: string | undefined): LiveConnectorId[] | null {
  const normalized = (raw ?? 'all').trim().toLowerCase();
  if (normalized === 'all') return ['instagram', 'tiktok_organic'];
  if (normalized === 'instagram') return ['instagram'];
  if (normalized === 'tiktok_organic') return ['tiktok_organic'];
  return null;
}

function getNairobiTodayParts(now = new Date()): { year: number; month: number; day: number } {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Nairobi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(now);
    const year = Number(parts.find((p) => p.type === 'year')?.value);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    if (
      Number.isInteger(year) &&
      Number.isInteger(month) &&
      Number.isInteger(day) &&
      year >= 2000 &&
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= 31
    ) {
      return { year, month, day };
    }
  } catch {
    // Fall back to fixed UTC+3 offset below (Kenya has no DST).
  }

  const nairobiNow = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  return {
    year: nairobiNow.getUTCFullYear(),
    month: nairobiNow.getUTCMonth() + 1,
    day: nairobiNow.getUTCDate(),
  };
}

function formatUtcIsoDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function getNairobiDateRange(period: AnalyticsPeriod): {
  dateFrom: string;
  dateTo: string;
} {
  const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
  const { year, month, day } = getNairobiTodayParts();
  const endMs = Date.UTC(year, month - 1, day);
  const startMs = Date.UTC(year, month - 1, day - (days - 1));
  return {
    dateFrom: formatUtcIsoDate(startMs),
    dateTo: formatUtcIsoDate(endMs),
  };
}

export function toNumericOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'object' && !Array.isArray(val) && 'value' in (val as Record<string, unknown>)) {
    return toNumericOrNull((val as Record<string, unknown>).value);
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const normalized = /^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(trimmed)
      ? trimmed.replace(/,/g, '')
      : trimmed;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function extractDateISO(row: Record<string, unknown>): string | null {
  const raw = row.date ?? row.Date;
  const candidate =
    typeof raw === 'string'
      ? raw
      : raw && typeof raw === 'object' && !Array.isArray(raw) && typeof (raw as Record<string, unknown>).value === 'string'
        ? ((raw as Record<string, unknown>).value as string)
        : null;

  if (!candidate) return null;
  const match = candidate.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 2000) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

function rowBelongsToAccount(
  row: Record<string, unknown>,
  config: ConnectorAllowlistConfig
): boolean {
  const rawId =
    typeof row.account_id === 'string'
      ? row.account_id.trim()
      : typeof row.account_id === 'number' && Number.isFinite(row.account_id)
        ? String(row.account_id)
        : '';
  const rawUsername =
    typeof row.username === 'string' ? row.username.trim().toLowerCase().replace(/^@/, '') : '';
  const rawName =
    typeof row.account_name === 'string' ? row.account_name.trim().toLowerCase() : '';
  const expected = config.accountName.toLowerCase().replace(/^@/, '');
  if (rawId) {
    return rawId === config.accountId;
  }
  if (rawUsername) {
    return rawUsername === expected;
  }
  if (rawName) {
    return rawName === expected;
  }
  return true;
}

function detectRejectedFields(errorText: string, fields: readonly string[]): string[] {
  const lower = errorText.toLowerCase();
  const rejected: string[] = [];
  for (const field of fields) {
    if (field === 'date' || field === 'account_id' || field === 'account_name' || field === 'username') continue;
    const escaped = field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`['"\`\\b]${escaped}['"\`\\b]`, 'i');
    if (
      regex.test(lower) &&
      (lower.includes('field') ||
        lower.includes('column') ||
        lower.includes('invalid') ||
        lower.includes('unknown') ||
        lower.includes('unsupported') ||
        lower.includes('not found'))
    ) {
      rejected.push(field);
    }
  }
  return rejected;
}

function extractUpstreamMessage(obj: unknown, fallback: string): string {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return fallback;
  const r = obj as Record<string, unknown>;
  if (typeof r.message === 'string' && r.message.trim()) return r.message.trim();
  if (typeof r.error === 'string' && r.error.trim()) return r.error.trim();
  if (r.error && typeof r.error === 'object' && !Array.isArray(r.error)) {
    const nested = r.error as Record<string, unknown>;
    if (typeof nested.message === 'string' && nested.message.trim()) return nested.message.trim();
    if (typeof nested.code === 'string' && nested.code.trim()) return `Windsor error (${nested.code.trim()})`;
  }
  if (typeof r.detail === 'string' && r.detail.trim()) return r.detail.trim();
  return fallback;
}

function summarizeNonJsonBody(bodyText: string, status: number): string {
  const trimmed = bodyText.trim();
  if (!trimmed) return `Windsor.ai returned HTTP ${status}.`;
  if (/^\s*(?:<!doctype|<html)/i.test(trimmed)) {
    return `Windsor.ai returned HTTP ${status} (HTML upstream response).`;
  }
  const singleLine = trimmed.replace(/\s+/g, ' ').slice(0, 180);
  return `Windsor.ai returned HTTP ${status}: ${singleLine}`;
}

export async function queryWindsorUpstream(opts: {
  connector: string;
  accountId: string;
  fields: readonly string[];
  dateFrom?: string;
  dateTo?: string;
  apiKey: string;
}): Promise<{ ok: true; rows: Record<string, unknown>[] } | { ok: false; status: number; message: string }> {
  if (typeof fetch !== 'function') {
    return {
      ok: false,
      status: 500,
      message: 'Server runtime does not support fetch requests.',
    };
  }

  const params = new URLSearchParams({
    api_key: opts.apiKey,
    fields: opts.fields.join(','),
    accounts: opts.accountId,
  });
  if (opts.dateFrom) params.set('date_from', opts.dateFrom);
  if (opts.dateTo) params.set('date_to', opts.dateTo);

  const url = `https://connectors.windsor.ai/${encodeURIComponent(opts.connector)}?${params.toString()}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    const bodyText = await response.text().catch(() => '');
    const trimmedBody = bodyText.trim();
    let parsed: unknown = null;
    let jsonParseFailed = false;
    if (trimmedBody) {
      try {
        parsed = JSON.parse(trimmedBody);
      } catch {
        parsed = null;
        jsonParseFailed = true;
      }
    }

    if (!response.ok) {
      const fallbackMsg = summarizeNonJsonBody(trimmedBody, response.status);
      const upstreamMsg = parsed ? extractUpstreamMessage(parsed, fallbackMsg) : fallbackMsg;
      return {
        ok: false,
        status: response.status,
        message: sanitizeErrorMessage(upstreamMsg, [opts.apiKey]),
      };
    }

    if (jsonParseFailed) {
      return {
        ok: false,
        status: 502,
        message: sanitizeErrorMessage(
          summarizeNonJsonBody(trimmedBody, 502),
          [opts.apiKey]
        ),
      };
    }

    const rawRows = Array.isArray(parsed)
      ? parsed
      : parsed &&
          typeof parsed === 'object' &&
          Array.isArray((parsed as Record<string, unknown>).data)
        ? ((parsed as Record<string, unknown>).data as unknown[])
        : null;

    if (!rawRows) {
      if (parsed && typeof parsed === 'object' && ('error' in parsed || 'message' in parsed)) {
        const parsedRec = parsed as Record<string, unknown>;
        if ('error' in parsedRec || parsedRec.status === 'error') {
          const errMsg = extractUpstreamMessage(parsed, 'Windsor API returned an error response.');
          return {
            ok: false,
            status: 502,
            message: sanitizeErrorMessage(errMsg, [opts.apiKey]),
          };
        }
      }
      return { ok: true, rows: [] };
    }

    const rows = rawRows.filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null && !Array.isArray(item)
    );
    return { ok: true, rows };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: 504,
      message: isAbort
        ? 'Windsor.ai request timed out after 14s.'
        : sanitizeErrorMessage(err, [opts.apiKey]),
    };
  } finally {
    clearTimeout(timeout);
  }
}

function buildErrorSourceReport(opts: {
  config: ConnectorAllowlistConfig;
  period: AnalyticsPeriod;
  dateFrom: string;
  dateTo: string;
  fetchedAt: string;
  errorMessage: string;
  unsupportedFields?: string[];
}): LiveSourceReport {
  return {
    connector: opts.config.connector,
    platformName: opts.config.platformName,
    accountName: opts.config.accountName,
    accountId: opts.config.accountId,
    period: opts.period,
    timezone: 'Africa/Nairobi',
    dateFrom: opts.dateFrom,
    dateTo: opts.dateTo,
    status: 'error',
    fetchedAt: opts.fetchedAt,
    rowsCount: 0,
    errorMessage: opts.errorMessage,
    metrics: {},
    timeseries: [],
    availableFields: [],
    unsupportedFields: opts.unsupportedFields ?? [],
  };
}

/**
 * Instagram uses TWO separate Windsor queries because mixing profile-level
 * `followers_count` with date-based insights causes Windsor to return 0 rows:
 *   1. Profile snapshot (NO date_from/date_to): account_name, username, followers_count, media_count
 *   2. Daily insights (selected date range): date, views, reach_1d, likes, shares, comments, total_interactions
 */
async function fetchInstagramReport(opts: {
  config: ConnectorAllowlistConfig;
  period: AnalyticsPeriod;
  dateFrom: string;
  dateTo: string;
  fetchedAt: string;
  apiKey: string;
}): Promise<LiveSourceReport> {
  const { config, period, dateFrom, dateTo, fetchedAt, apiKey } = opts;

  const [profileRes, initialInsightsRes] = await Promise.all([
    queryWindsorUpstream({
      connector: config.connector,
      accountId: config.accountId,
      fields: INSTAGRAM_PROFILE_FIELDS,
      apiKey,
    }),
    queryWindsorUpstream({
      connector: config.connector,
      accountId: config.accountId,
      fields: INSTAGRAM_INSIGHTS_FIELDS,
      dateFrom,
      dateTo,
      apiKey,
    }),
  ]);

  let insightsRes = initialInsightsRes;
  let activeInsightFields: string[] = [...INSTAGRAM_INSIGHTS_FIELDS];
  let unsupportedFields: string[] = [];

  if (!insightsRes.ok && insightsRes.status === 400) {
    const rejected = detectRejectedFields(insightsRes.message, activeInsightFields);
    if (rejected.length > 0 && rejected.length < activeInsightFields.length - 1) {
      unsupportedFields = rejected;
      activeInsightFields = activeInsightFields.filter((f) => !rejected.includes(f));
      insightsRes = await queryWindsorUpstream({
        connector: config.connector,
        accountId: config.accountId,
        fields: activeInsightFields,
        dateFrom,
        dateTo,
        apiKey,
      });
    }
  }

  // Build profile snapshot (no period aggregation applied)
  let profileSnapshot: InstagramProfileSnapshot;
  if (!profileRes.ok) {
    profileSnapshot = {
      status: 'error',
      followersCount: null,
      mediaCount: null,
      fetchedAt,
      errorMessage: profileRes.message || `Profile snapshot failed (HTTP ${profileRes.status}).`,
    };
  } else {
    const matchedProfileRows = profileRes.rows.filter((r) => rowBelongsToAccount(r, config));
    const profileRow = matchedProfileRows.find(
      (r) =>
        toNumericOrNull(r.followers_count) !== null ||
        toNumericOrNull(r.media_count) !== null ||
        typeof r.username === 'string'
    ) ?? matchedProfileRows[0];

    if (!profileRow) {
      profileSnapshot = {
        status: 'empty',
        followersCount: null,
        mediaCount: null,
        fetchedAt,
      };
    } else {
      const followersCount = toNumericOrNull(profileRow.followers_count);
      const mediaCount = toNumericOrNull(profileRow.media_count);
      const accountName = typeof profileRow.account_name === 'string' && profileRow.account_name.trim()
        ? profileRow.account_name.trim()
        : null;
      const username = typeof profileRow.username === 'string' && profileRow.username.trim()
        ? profileRow.username.trim()
        : null;
      profileSnapshot = {
        status: 'connected',
        accountName,
        username,
        followersCount,
        mediaCount,
        fetchedAt,
      };
    }
  }

  // Process daily insights rows (strictly separate from profile snapshot)
  const scopedInsightRows = insightsRes.ok
    ? insightsRes.rows.filter((r) => rowBelongsToAccount(r, config))
    : [];

  const byDate = new Map<string, Record<string, number | null>>();
  for (const row of scopedInsightRows) {
    if (!row || typeof row !== 'object') continue;
    const iso = extractDateISO(row);
    if (!iso) continue; // Do not invent missing dates
    let sums = byDate.get(iso);
    if (!sums) {
      sums = {};
      for (const field of config.additiveFields) {
        sums[field] = null;
      }
      byDate.set(iso, sums);
    }
    for (const field of config.additiveFields) {
      const val = toNumericOrNull(row[field]);
      if (val !== null) {
        sums[field] = (sums[field] ?? 0) + val;
      }
    }
  }

  const sortedDates = [...byDate.keys()].sort((a, b) => a.localeCompare(b));
  const timeseries: LiveDailyPoint[] = sortedDates.map((iso) => {
    const sums = byDate.get(iso)!;
    const likes = sums.likes ?? null;
    const comments = sums.comments ?? null;
    const shares = sums.shares ?? null;
    const hasEng = likes !== null || comments !== null || shares !== null;
    const engagement = hasEng ? (likes ?? 0) + (comments ?? 0) + (shares ?? 0) : null;
    return {
      date: iso,
      // Explicitly omit current profile followers_count from historical rows
      followersCount: null,
      views: sums.views ?? null,
      reach1d: sums.reach_1d ?? null,
      likes,
      comments,
      shares,
      totalInteractions: sums.total_interactions ?? null,
      engagement,
    };
  });

  const metrics: Record<string, LiveMetricValue> = {};
  const availableFields: string[] = [];

  // 1. Current profile snapshot metrics (never summed, not historical)
  if (profileSnapshot.status === 'connected' && profileSnapshot.followersCount !== null) {
    availableFields.push('followers_count');
    metrics.followers_count = {
      key: 'followers_count',
      label: 'Followers',
      value: profileSnapshot.followersCount,
      status: profileSnapshot.followersCount === 0 ? 'zero' : 'value',
      aggregation: 'current_snapshot',
      delta: null,
      deltaPercent: null,
      note: 'Current profile snapshot (not historical, never summed)',
    };
  } else {
    metrics.followers_count = {
      key: 'followers_count',
      label: 'Followers',
      value: null,
      status: 'unavailable',
      aggregation: 'current_snapshot',
      delta: null,
      deltaPercent: null,
      note: profileSnapshot.errorMessage || 'No profile snapshot returned',
    };
  }

  if (profileSnapshot.status === 'connected' && profileSnapshot.mediaCount !== null) {
    availableFields.push('media_count');
    metrics.media_count = {
      key: 'media_count',
      label: 'Media count',
      value: profileSnapshot.mediaCount,
      status: profileSnapshot.mediaCount === 0 ? 'zero' : 'value',
      aggregation: 'current_snapshot',
      note: 'Current profile snapshot (not historical)',
    };
  }

  // 2. Additive daily insight metrics across the selected period
  for (const field of config.additiveFields) {
    if (unsupportedFields.includes(field)) {
      metrics[field] = {
        key: field,
        label: config.fieldLabels[field] ?? field,
        value: null,
        status: 'unsupported',
        aggregation: 'period_sum',
        note: 'Field is not supported by this connector.',
      };
      continue;
    }

    const numericValues = sortedDates
      .map((iso) => byDate.get(iso)?.[field] ?? null)
      .filter((v): v is number => v !== null && Number.isFinite(v));

    if (numericValues.length === 0) {
      metrics[field] = {
        key: field,
        label: config.fieldLabels[field] ?? field,
        value: null,
        status: 'unavailable',
        aggregation: 'period_sum',
        note: !insightsRes.ok
          ? insightsRes.message
          : scopedInsightRows.length === 0
            ? 'No daily insight rows returned in period'
            : 'Field absent or null in rows',
      };
    } else {
      const total = numericValues.reduce((acc, v) => acc + v, 0);
      availableFields.push(field);
      metrics[field] = {
        key: field,
        label: config.fieldLabels[field] ?? field,
        value: Number.isFinite(total) ? total : 0,
        status: total === 0 ? 'zero' : 'value',
        aggregation: 'period_sum',
        note:
          field === 'reach_1d'
            ? `Daily reach summed across ${numericValues.length} day(s) — not unique period reach`
            : `Period total across ${numericValues.length} day(s)`,
      };
    }
  }

  // 3. Derived engagement (likes + comments + shares)
  const engParts = ['likes', 'comments', 'shares']
    .map((k) => metrics[k])
    .filter((m) => m && (m.status === 'value' || m.status === 'zero') && m.value !== null);

  if (engParts.length === 0) {
    metrics.engagement = {
      key: 'engagement',
      label: 'Engagement',
      value: null,
      status: 'unavailable',
      aggregation: 'derived_sum',
      note: 'Requires likes, comments, or shares from connector',
    };
  } else {
    const totalEngagement = engParts.reduce((acc, m) => acc + (m.value ?? 0), 0);
    metrics.engagement = {
      key: 'engagement',
      label: 'Engagement',
      value: Number.isFinite(totalEngagement) ? totalEngagement : 0,
      status: totalEngagement === 0 ? 'zero' : 'value',
      aggregation: 'derived_sum',
      note: `Combined ${engParts.map((p) => p.label.toLowerCase()).join(' + ')}`,
    };
  }

  const hasProfileData =
    profileSnapshot.status === 'connected' &&
    (profileSnapshot.followersCount !== null || profileSnapshot.mediaCount !== null);
  const hasDailyRows = sortedDates.length > 0;
  const bothFailed = !profileRes.ok && !insightsRes.ok;

  const status: LiveSourceReport['status'] = bothFailed
    ? 'error'
    : hasDailyRows || hasProfileData
      ? 'connected'
      : 'empty';

  const errorMessage = bothFailed
    ? `${!insightsRes.ok ? insightsRes.message : ''} ${!profileRes.ok ? `Profile: ${profileRes.message}` : ''}`.trim()
    : undefined;

  return {
    connector: config.connector,
    platformName: config.platformName,
    accountName: profileSnapshot.username || profileSnapshot.accountName || config.accountName,
    accountId: config.accountId,
    period,
    timezone: 'Africa/Nairobi',
    dateFrom,
    dateTo,
    status,
    fetchedAt,
    rowsCount: sortedDates.length,
    dailyRowsCount: sortedDates.length,
    errorMessage,
    insightsErrorMessage: !insightsRes.ok ? insightsRes.message : undefined,
    profileSnapshot,
    metrics,
    timeseries,
    availableFields,
    unsupportedFields,
  };
}

export async function fetchWindsorSourceReport(opts: {
  connectorId: LiveConnectorId;
  period: AnalyticsPeriod;
  apiKey: string;
}): Promise<LiveSourceReport> {
  const config = CONNECTOR_ALLOWLIST[opts.connectorId];
  if (!config) {
    throw new Error(`Unsupported Windsor connector requested: ${String(opts.connectorId)}`);
  }

  const { dateFrom, dateTo } = getNairobiDateRange(opts.period);
  const fetchedAt = new Date().toISOString();

  try {
    if (opts.connectorId === 'instagram') {
      return await fetchInstagramReport({
        config,
        period: opts.period,
        dateFrom,
        dateTo,
        fetchedAt,
        apiKey: opts.apiKey,
      });
    }

    // TikTok existing query and calculations remain completely unchanged
    let activeFields = [...config.queryFields];
    let unsupportedFields: string[] = [];

    let result = await queryWindsorUpstream({
      connector: config.connector,
      accountId: config.accountId,
      fields: activeFields,
      dateFrom,
      dateTo,
      apiKey: opts.apiKey,
    });

    if (!result.ok && result.status === 400) {
      const rejected = detectRejectedFields(result.message, activeFields);
      if (rejected.length > 0 && rejected.length < activeFields.length - 3) {
        unsupportedFields = rejected;
        activeFields = activeFields.filter((f) => !rejected.includes(f));
        result = await queryWindsorUpstream({
          connector: config.connector,
          accountId: config.accountId,
          fields: activeFields,
          dateFrom,
          dateTo,
          apiKey: opts.apiKey,
        });
      }
    }

    if (!result.ok) {
      return buildErrorSourceReport({
        config,
        period: opts.period,
        dateFrom,
        dateTo,
        fetchedAt,
        errorMessage: result.message || `Windsor returned HTTP ${result.status}.`,
        unsupportedFields,
      });
    }

    const scopedRows = (Array.isArray(result.rows) ? result.rows : []).filter((r) =>
      rowBelongsToAccount(r, config)
    );

    const byDate = new Map<
      string,
      {
        snapshot: number | null;
        sums: Record<string, number | null>;
      }
    >();

    for (const row of scopedRows) {
      if (!row || typeof row !== 'object') continue;
      const iso = extractDateISO(row) ?? dateTo;
      let bucket = byDate.get(iso);
      if (!bucket) {
        bucket = { snapshot: null, sums: {} };
        for (const field of config.additiveFields) {
          bucket.sums[field] = null;
        }
        byDate.set(iso, bucket);
      }

      const snapVal = toNumericOrNull(row[config.snapshotField]);
      if (snapVal !== null) {
        bucket.snapshot = snapVal;
      }

      for (const field of config.additiveFields) {
        const val = toNumericOrNull(row[field]);
        if (val !== null) {
          bucket.sums[field] = (bucket.sums[field] ?? 0) + val;
        }
      }
    }

    const sortedDates = [...byDate.keys()].sort((a, b) => a.localeCompare(b));
    const timeseries: LiveDailyPoint[] = [];

    for (const iso of sortedDates) {
      const b = byDate.get(iso);
      if (!b) continue;
      const likes = b.sums.likes ?? null;
      const comments = b.sums.comments ?? null;
      const shares = b.sums.shares ?? null;
      const hasEngagement = likes !== null || comments !== null || shares !== null;
      const engagement = hasEngagement
        ? (likes ?? 0) + (comments ?? 0) + (shares ?? 0)
        : null;

      timeseries.push({
        date: iso,
        followersCount: b.snapshot,
        views: b.sums.video_views ?? null,
        likes,
        comments,
        shares,
        engagement,
        profileViews: b.sums.profile_views ?? null,
      });
    }

    const metrics: Record<string, LiveMetricValue> = {};
    const availableFields: string[] = [];

    if (unsupportedFields.includes(config.snapshotField)) {
      metrics[config.snapshotField] = {
        key: config.snapshotField,
        label: config.fieldLabels[config.snapshotField] ?? config.snapshotField,
        value: null,
        status: 'unsupported',
        aggregation: 'latest_snapshot',
        note: 'Field is not supported by this connector.',
      };
    } else {
      const followerPoints = sortedDates
        .map((iso) => byDate.get(iso)?.snapshot ?? null)
        .filter((v): v is number => v !== null && Number.isFinite(v));

      if (followerPoints.length === 0) {
        metrics[config.snapshotField] = {
          key: config.snapshotField,
          label: config.fieldLabels[config.snapshotField] ?? config.snapshotField,
          value: null,
          status: 'unavailable',
          aggregation: 'latest_snapshot',
          note: scopedRows.length === 0 ? 'No rows returned in period' : 'No follower snapshot returned',
        };
      } else {
        const latest = followerPoints[followerPoints.length - 1];
        const first = followerPoints[0];
        const delta = followerPoints.length >= 2 ? latest - first : null;
        const deltaPercent =
          delta !== null && first > 0 ? Number(((delta / first) * 100).toFixed(1)) : null;
        availableFields.push(config.snapshotField);
        metrics[config.snapshotField] = {
          key: config.snapshotField,
          label: config.fieldLabels[config.snapshotField] ?? config.snapshotField,
          value: latest,
          status: latest === 0 ? 'zero' : 'value',
          aggregation: 'latest_snapshot',
          delta,
          deltaPercent,
          note: 'Latest daily snapshot (never summed)',
        };
      }
    }

    for (const field of config.additiveFields) {
      if (unsupportedFields.includes(field)) {
        metrics[field] = {
          key: field,
          label: config.fieldLabels[field] ?? field,
          value: null,
          status: 'unsupported',
          aggregation: 'period_sum',
          note: 'Field is not supported by this connector.',
        };
        continue;
      }

      const numericValues = sortedDates
        .map((iso) => byDate.get(iso)?.sums[field] ?? null)
        .filter((v): v is number => v !== null && Number.isFinite(v));

      if (numericValues.length === 0) {
        metrics[field] = {
          key: field,
          label: config.fieldLabels[field] ?? field,
          value: null,
          status: 'unavailable',
          aggregation: 'period_sum',
          note: scopedRows.length === 0 ? 'No rows returned in period' : 'Field absent or null in rows',
        };
      } else {
        const total = numericValues.reduce((acc, v) => acc + v, 0);
        availableFields.push(field);
        metrics[field] = {
          key: field,
          label: config.fieldLabels[field] ?? field,
          value: Number.isFinite(total) ? total : 0,
          status: total === 0 ? 'zero' : 'value',
          aggregation: 'period_sum',
          note: `Period total across ${numericValues.length} day(s)`,
        };
      }
    }

    const engParts = ['likes', 'comments', 'shares']
      .map((k) => metrics[k])
      .filter((m) => m && (m.status === 'value' || m.status === 'zero') && m.value !== null);

    if (engParts.length === 0) {
      metrics.engagement = {
        key: 'engagement',
        label: 'Engagement',
        value: null,
        status: 'unavailable',
        aggregation: 'derived_sum',
        note: 'Requires likes, comments, or shares from connector',
      };
    } else {
      const totalEngagement = engParts.reduce((acc, m) => acc + (m.value ?? 0), 0);
      metrics.engagement = {
        key: 'engagement',
        label: 'Engagement',
        value: Number.isFinite(totalEngagement) ? totalEngagement : 0,
        status: totalEngagement === 0 ? 'zero' : 'value',
        aggregation: 'derived_sum',
        note: `Combined ${engParts.map((p) => p.label.toLowerCase()).join(' + ')}`,
      };
    }

    return {
      connector: config.connector,
      platformName: config.platformName,
      accountName: config.accountName,
      accountId: config.accountId,
      period: opts.period,
      timezone: 'Africa/Nairobi',
      dateFrom,
      dateTo,
      status: scopedRows.length === 0 ? 'empty' : 'connected',
      fetchedAt,
      rowsCount: scopedRows.length,
      metrics,
      timeseries,
      availableFields,
      unsupportedFields,
    };
  } catch (err) {
    const requestId = createRequestId();
    logServerError(`fetchWindsorSourceReport:${config.connector}`, requestId, err, [opts.apiKey]);
    return buildErrorSourceReport({
      config,
      period: opts.period,
      dateFrom,
      dateTo,
      fetchedAt,
      errorMessage: `Unable to process ${config.platformName} live feed (ref ${requestId}).`,
    });
  }
}
