export type AnalyticsPeriod = '7d' | '30d' | '90d';

export type LiveConnectorId = 'instagram' | 'tiktok_organic';

export type MetricValueStatus = 'value' | 'zero' | 'unavailable' | 'unsupported';

export type MetricAggregation = 'latest_snapshot' | 'period_sum' | 'derived_sum';

export interface LiveMetricValue {
  key: string;
  label: string;
  value: number | null;
  status: MetricValueStatus;
  aggregation: MetricAggregation;
  note?: string;
  delta?: number | null;
  deltaPercent?: number | null;
}

export interface LiveDailyPoint {
  date: string; // YYYY-MM-DD in Africa/Nairobi
  followersCount?: number | null;
  views?: number | null;
  reach1d?: number | null;
  likes?: number | null;
  comments?: number | null;
  shares?: number | null;
  engagement?: number | null;
  profileViews?: number | null;
}

export interface LiveSourceReport {
  connector: LiveConnectorId;
  platformName: string;
  accountName: string;
  accountId: string;
  period: AnalyticsPeriod;
  timezone: 'Africa/Nairobi';
  dateFrom: string;
  dateTo: string;
  status: 'connected' | 'empty' | 'error';
  fetchedAt: string;
  rowsCount: number;
  errorMessage?: string;
  metrics: Record<string, LiveMetricValue>;
  timeseries: LiveDailyPoint[];
  availableFields: string[];
  unsupportedFields: string[];
}

export interface WindsorAnalyticsPayload {
  ok: boolean;
  timezone: 'Africa/Nairobi';
  period: AnalyticsPeriod;
  dateFrom: string;
  dateTo: string;
  fetchedAt: string;
  sources: Partial<Record<LiveConnectorId, LiveSourceReport>>;
}

export type IntegrationConnectionStatus =
  | 'connected'
  | 'ready'
  | 'error'
  | 'pending'
  | 'parked'
  | 'not_implemented';

export interface IntegrationSlotInfo {
  id: string;
  name: string;
  provider: string;
  connectorId?: string;
  accountName?: string;
  accountId?: string;
  category: 'social' | 'web' | 'search' | 'product';
  status: IntegrationConnectionStatus;
  statusLabel: string;
  description: string;
  setupGuidance: string;
  plannedEvents?: ReadonlyArray<{
    name: string;
    category: string;
    description: string;
  }>;
}

export interface SourcesStatusResponse {
  ok: boolean;
  timezone: 'Africa/Nairobi';
  windsorConfigured: boolean;
  accessGateConfigured: boolean;
  slots: IntegrationSlotInfo[];
}

export interface AnalyticsApiError {
  ok: false;
  code:
    | 'ACCESS_GATE_NOT_CONFIGURED'
    | 'AUTH_REQUIRED'
    | 'INVALID_TOKEN'
    | 'WINDSOR_KEY_MISSING'
    | 'INVALID_PARAMS'
    | 'METHOD_NOT_ALLOWED'
    | 'UPSTREAM_ERROR'
    | 'INTERNAL_SERVER_ERROR';
  error: string;
  requestId?: string;
}
