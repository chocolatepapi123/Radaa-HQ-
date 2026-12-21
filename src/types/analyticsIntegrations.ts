export type AnalyticsPeriod = '7d' | '30d' | '90d';

export type LiveConnectorId = 'instagram' | 'tiktok_organic';

export type MetricValueStatus = 'value' | 'zero' | 'unavailable' | 'unsupported';

export type MetricAggregation =
  | 'latest_snapshot'
  | 'current_snapshot'
  | 'period_sum'
  | 'derived_sum'
  | 'property_total';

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

export interface InstagramProfileSnapshot {
  status: 'connected' | 'empty' | 'error';
  accountName?: string | null;
  username?: string | null;
  followersCount: number | null;
  mediaCount: number | null;
  fetchedAt: string;
  errorMessage?: string;
}

export interface LiveDailyPoint {
  date: string; // YYYY-MM-DD in Africa/Nairobi
  followersCount?: number | null;
  views?: number | null;
  reach1d?: number | null;
  likes?: number | null;
  comments?: number | null;
  shares?: number | null;
  totalInteractions?: number | null;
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
  dailyRowsCount?: number;
  errorMessage?: string;
  insightsErrorMessage?: string;
  profileSnapshot?: InstagramProfileSnapshot;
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

// ============================================================
// Separate Website / Google Analytics 4 Reporting Types
// (Never merged with Instagram or TikTok metrics)
// ============================================================

export interface WebsiteDailyPoint {
  date: string; // YYYY-MM-DD in Africa/Nairobi
  activeUsers: number | null;
  newUsers: number | null;
  sessions: number | null;
  eventCount: number | null;
  conversions: number | null;
}

export interface WebsiteTrafficSourceRow {
  sourceMedium: string;
  activeUsers: number | null;
  newUsers: number | null;
  sessions: number | null;
  conversions: number | null;
}

export interface WebsiteTopPageRow {
  pagePath: string;
  activeUsers: number | null;
  newUsers: number | null;
  sessions: number | null;
  eventCount: number | null;
  conversions: number | null;
}

export interface WebsiteEventRow {
  eventName: string;
  eventCount: number | null;
  conversions: number | null;
}

export interface WebsiteSectionStatus {
  status: 'connected' | 'empty' | 'error';
  rowsCount: number;
  errorMessage?: string;
}

export interface WebsiteAnalyticsReport {
  ok: boolean;
  connector: 'googleanalytics4';
  propertyName: string;
  propertyId: string;
  linkId: string;
  period: AnalyticsPeriod;
  timezone: 'Africa/Nairobi';
  dateFrom: string;
  dateTo: string;
  fetchedAt: string;
  status: 'connected' | 'empty' | 'error';
  errorMessage?: string;
  availableDateRange: {
    firstDate: string | null;
    lastDate: string | null;
    daysCount: number;
  };
  totals: {
    activeUsers: LiveMetricValue;
    newUsers: LiveMetricValue;
    sessions: LiveMetricValue;
    eventCount: LiveMetricValue;
    conversions: LiveMetricValue;
  };
  timeseries: WebsiteDailyPoint[];
  trafficSources: WebsiteTrafficSourceRow[];
  topPages: WebsiteTopPageRow[];
  events: WebsiteEventRow[];
  registrationsVerified: boolean;
  detectedRegistrationEvents: WebsiteEventRow[];
  sectionStatuses: {
    totals: WebsiteSectionStatus;
    daily: WebsiteSectionStatus;
    sources: WebsiteSectionStatus;
    pages: WebsiteSectionStatus;
    events: WebsiteSectionStatus;
  };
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
