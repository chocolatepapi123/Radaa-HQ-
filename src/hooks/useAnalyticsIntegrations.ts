import { useCallback, useRef, useState } from 'react';
import type {
  AnalyticsPeriod,
  IntegrationSlotInfo,
  SourcesStatusResponse,
  WebsiteAnalyticsReport,
  WindsorAnalyticsPayload,
} from '../types/analyticsIntegrations';
import {
  DEFAULT_ANALYTICS_ERROR,
  formatAnalyticsError,
  normalizeSourcesStatus,
  normalizeWebsiteReport,
  normalizeWindsorPayload,
  parseAnalyticsResponseBody,
} from '../utils/analyticsErrors';

export type GateState =
  | 'locked'
  | 'unlocked'
  | 'unconfigured'
  | 'key_missing'
  | 'error';

export const DEFAULT_INTEGRATION_SLOTS: IntegrationSlotInfo[] = [
  {
    id: 'instagram',
    name: 'Instagram',
    provider: 'Windsor.ai',
    connectorId: 'instagram',
    accountName: 'radaa_app',
    accountId: '17841435685147620',
    category: 'social',
    status: 'pending',
    statusLabel: 'Locked · Shared founder session',
    description:
      'Read-only live metrics for @radaa_app including follower snapshots, daily reach, views, likes, comments, and shares.',
    setupGuidance:
      'Shares the founder-session token gate with TikTok. Requires server-side WINDSOR_API_KEY and RADAA_HQ_ACCESS_TOKEN.',
  },
  {
    id: 'tiktok_organic',
    name: 'TikTok',
    provider: 'Windsor.ai',
    connectorId: 'tiktok_organic',
    accountName: 'radaa',
    accountId: '_000LlZ5MSgy8m6HTG471Gad0HHT8fLVE56b',
    category: 'social',
    status: 'pending',
    statusLabel: 'Locked · Shared founder session',
    description:
      'Read-only live metrics for @radaa including total follower snapshot, video views, likes, comments, shares, and profile views.',
    setupGuidance:
      'Shares the founder-session token gate with Instagram. Requires server-side WINDSOR_API_KEY and RADAA_HQ_ACCESS_TOKEN.',
  },
  {
    id: 'facebook_page',
    name: 'Facebook Page',
    provider: 'Windsor.ai / Meta',
    connectorId: 'facebook_organic',
    category: 'social',
    status: 'pending',
    statusLabel: 'Pending',
    description:
      'Slot prepared for Radaa Facebook Page followers, reach, and post engagement once connected separately.',
    setupGuidance:
      'Connect the Facebook Page source in Windsor.ai and add its verified account ID to the server allowlist when ready.',
  },
  {
    id: 'x_twitter',
    name: 'X / Twitter',
    provider: 'X API / Windsor.ai',
    category: 'social',
    status: 'pending',
    statusLabel: 'Pending',
    description:
      'Slot prepared for @radaa_app X follower growth and impressions once account connection is completed separately.',
    setupGuidance:
      'Continue logging X followers manually until X integration is added separately.',
  },
  {
    id: 'google_analytics_4',
    name: 'Google Analytics 4',
    provider: 'Windsor.ai · Google',
    connectorId: 'googleanalytics4',
    accountName: 'radaa.app',
    accountId: '570771466',
    category: 'web',
    status: 'pending',
    statusLabel: 'Locked · Shared founder session',
    description:
      'Read-only live website metrics for radaa.app (property 570771466): active users, new users, sessions, traffic sources, top pages, events, and conversions.',
    setupGuidance:
      'Shares the founder-session token gate with Instagram & TikTok. Uses separate aggregate & breakdown queries via Windsor.ai.',
  },
  {
    id: 'google_search_console',
    name: 'Google Search Console',
    provider: 'Google',
    connectorId: 'searchconsole',
    category: 'search',
    status: 'parked',
    statusLabel: 'Pending · Parked',
    description:
      'Organic search clicks, impressions, and discovery queries for radaa.app.',
    setupGuidance:
      'Parked per founder instruction. Connect after domain verification and analytics rollout.',
  },
  {
    id: 'radaa_product_analytics',
    name: 'Radaa Product Analytics',
    provider: 'First-Party Telemetry',
    category: 'product',
    status: 'not_implemented',
    statusLabel: 'Not yet implemented',
    description:
      'First-party in-app product events tracking signups, discovery, outings, shares, and retention.',
    setupGuidance:
      'Not yet connected. Requires event instrumentation in the consumer Radaa app.',
    plannedEvents: [
      {
        name: 'user_signed_up',
        category: 'Acquisition',
        description: 'New consumer account registration completed in the Radaa app.',
      },
      {
        name: 'event_viewed',
        category: 'Discovery',
        description: 'User opens a Nairobi event detail card.',
      },
      {
        name: 'event_saved',
        category: 'Discovery',
        description: 'User bookmarks an event to visit or share later.',
      },
      {
        name: 'spot_viewed',
        category: 'Discovery',
        description: 'User views a restaurant, club, cafe, or hangout spot profile.',
      },
      {
        name: 'rada_created',
        category: 'Social planning',
        description: 'User creates a Rada plan or recommendation post.',
      },
      {
        name: 'outing_created',
        category: 'Social planning',
        description: 'User initiates a group outing plan with friends.',
      },
      {
        name: 'outing_joined',
        category: 'Social planning',
        description: 'Invited or discovering user joins an active outing.',
      },
      {
        name: 'listing_shared',
        category: 'Viral loop',
        description: 'User shares an event or spot link outside Radaa.',
      },
      {
        name: 'user_returned',
        category: 'Retention',
        description: 'Returning active session by an existing registered user.',
      },
    ],
  },
];

async function readAnalyticsResponse(res: Response) {
  const rawText = await res.text().catch(() => '');
  return parseAnalyticsResponseBody(rawText, res.status);
}

export function useAnalyticsIntegrations() {
  // Founder access token is stored strictly in React memory — never in localStorage or sessionStorage.
  const tokenRef = useRef<string>('');
  const [hasToken, setHasToken] = useState(false);
  const [period, setPeriod] = useState<AnalyticsPeriod>('30d');
  const [gateState, setGateState] = useState<GateState>('locked');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<WindsorAnalyticsPayload | null>(null);
  const [ga4Report, setGa4Report] = useState<WebsiteAnalyticsReport | null>(null);
  const [ga4Error, setGa4Error] = useState<string | null>(null);
  const [ga4Loading, setGa4Loading] = useState(false);
  const [sourcesStatus, setSourcesStatus] = useState<SourcesStatusResponse | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const setSafeError = useCallback(
    (rawError: unknown, fallback = DEFAULT_ANALYTICS_ERROR) => {
      setError(formatAnalyticsError(rawError, fallback));
    },
    []
  );

  const fetchLive = useCallback(
    async (opts?: { tokenOverride?: string; nextPeriod?: AnalyticsPeriod }) => {
      const token = (opts?.tokenOverride ?? tokenRef.current).trim();
      const activePeriod = opts?.nextPeriod ?? period;

      if (!token) {
        setGateState('locked');
        setHasToken(false);
        setSafeError('Enter your founder access token to unlock live analytics.');
        return false;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSafeError('You appear to be offline. Live Windsor analytics require an internet connection.');
        return false;
      }

      setLoading(true);
      setGa4Loading(true);
      clearError();
      setGa4Error(null);

      try {
        const headers: HeadersInit = {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        };

        const ga4Promise = (async () => {
          try {
            const ga4Res = await fetch(
              `/api/analytics/ga4?period=${encodeURIComponent(activePeriod)}`,
              { method: 'GET', headers, cache: 'no-store' }
            );
            const parsedGa4 = await readAnalyticsResponse(ga4Res);
            if (!ga4Res.ok) {
              if (ga4Res.status === 401 || parsedGa4.code === 'INVALID_TOKEN' || parsedGa4.code === 'AUTH_REQUIRED') {
                setGa4Report(null);
              }
              setGa4Error(
                formatAnalyticsError(
                  parsedGa4.errorMessage ?? parsedGa4.json,
                  `GA4 request failed (HTTP ${ga4Res.status}).`
                )
              );
              return;
            }
            if (!parsedGa4.isJson) {
              setGa4Error(
                formatAnalyticsError(
                  parsedGa4.errorMessage,
                  'Unexpected non-JSON response from GA4 endpoint.'
                )
              );
              return;
            }
            const normalizedGa4 = normalizeWebsiteReport(parsedGa4.json);
            if (normalizedGa4) {
              setGa4Report(normalizedGa4);
              if (normalizedGa4.status === 'error' && normalizedGa4.errorMessage) {
                setGa4Error(formatAnalyticsError(normalizedGa4.errorMessage));
              }
            } else {
              setGa4Error('Unexpected response format from GA4 endpoint.');
            }
          } catch (ga4Err) {
            setGa4Error(formatAnalyticsError(ga4Err, 'Could not reach the GA4 analytics endpoint.'));
          } finally {
            setGa4Loading(false);
          }
        })();

        const [sourcesRes, windsorRes] = await Promise.all([
          fetch('/api/analytics/sources', { method: 'GET', headers, cache: 'no-store' }),
          fetch(`/api/analytics/windsor?period=${encodeURIComponent(activePeriod)}&source=all`, {
            method: 'GET',
            headers,
            cache: 'no-store',
          }),
          ga4Promise,
        ]);

        const [parsedSources, parsedWindsor] = await Promise.all([
          readAnalyticsResponse(sourcesRes),
          readAnalyticsResponse(windsorRes),
        ]);

        const normalizedSources =
          sourcesRes.ok && parsedSources.isJson
            ? normalizeSourcesStatus(parsedSources.json)
            : null;

        if (normalizedSources) {
          setSourcesStatus(normalizedSources);
        }

        if (!windsorRes.ok) {
          const code = parsedWindsor.code ?? parsedSources.code;
          const fallbackMsg =
            parsedWindsor.errorMessage ?? `Live analytics request failed (HTTP ${windsorRes.status}).`;

          if (code === 'ACCESS_GATE_NOT_CONFIGURED') {
            setGateState('unconfigured');
            setSafeError(
              parsedWindsor.errorMessage ?? parsedWindsor.json,
              'Server access gate missing. Configure RADAA_HQ_ACCESS_TOKEN in Vercel environment variables.'
            );
            return false;
          }

          if (code === 'WINDSOR_KEY_MISSING') {
            tokenRef.current = token;
            setHasToken(true);
            setGateState('key_missing');
            setSafeError(
              parsedWindsor.errorMessage ?? parsedWindsor.json,
              'WINDSOR_API_KEY is not configured in server environment variables.'
            );
            return false;
          }

          if (windsorRes.status === 401 || code === 'INVALID_TOKEN' || code === 'AUTH_REQUIRED') {
            tokenRef.current = '';
            setHasToken(false);
            setGateState('locked');
            setPayload(null);
            setGa4Report(null);
            setSafeError(parsedWindsor.errorMessage ?? parsedWindsor.json, 'Invalid founder access token.');
            return false;
          }

          setGateState('error');
          setSafeError(parsedWindsor.errorMessage ?? parsedWindsor.json, fallbackMsg);
          return false;
        }

        if (!parsedWindsor.isJson) {
          setGateState('error');
          setSafeError(
            parsedWindsor.errorMessage,
            'Unexpected non-JSON response from live analytics endpoint.'
          );
          return false;
        }

        const normalizedPayload = normalizeWindsorPayload(parsedWindsor.json);
        if (normalizedPayload) {
          tokenRef.current = token;
          setHasToken(true);
          setGateState('unlocked');
          setPayload(normalizedPayload);
          if (!sourcesRes.ok && parsedSources.errorMessage) {
            setSafeError(parsedSources.errorMessage);
          }
          return true;
        }

        setGateState('error');
        setSafeError(
          parsedWindsor.errorMessage ?? parsedWindsor.json,
          'Unexpected response format from live analytics endpoint.'
        );
        return false;
      } catch (err) {
        setGateState('error');
        setSafeError(err, 'Could not reach the server-side analytics endpoint.');
        return false;
      } finally {
        setLoading(false);
        setGa4Loading(false);
      }
    },
    [clearError, period, setSafeError]
  );

  const changePeriod = useCallback(
    async (nextPeriod: AnalyticsPeriod) => {
      setPeriod(nextPeriod);
      if (tokenRef.current) {
        await fetchLive({ nextPeriod });
      }
    },
    [fetchLive]
  );

  const lockSession = useCallback(() => {
    tokenRef.current = '';
    setHasToken(false);
    setGateState('locked');
    setPayload(null);
    setGa4Report(null);
    setGa4Error(null);
    setSourcesStatus(null);
    clearError();
  }, [clearError]);

  return {
    hasToken,
    period,
    gateState,
    loading,
    error,
    payload,
    ga4Report,
    ga4Loading,
    ga4Error,
    slots: sourcesStatus?.slots ?? DEFAULT_INTEGRATION_SLOTS,
    windsorConfigured: sourcesStatus?.windsorConfigured ?? null,
    accessGateConfigured: sourcesStatus?.accessGateConfigured ?? null,
    fetchLive,
    changePeriod,
    lockSession,
  };
}
