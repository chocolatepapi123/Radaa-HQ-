import {
  getQueryParam,
  getServerSecret,
  requireFounderAuth,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/security';
import {
  fetchWindsorSourceReport,
  getNairobiDateRange,
  parsePeriodParam,
  parseSourceParam,
} from '../_lib/windsor';
import type { LiveSourceReport } from '../../src/types/analyticsIntegrations';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, {
      ok: false,
      code: 'METHOD_NOT_ALLOWED',
      error: 'Only read-only GET requests are allowed.',
    });
    return;
  }

  if (!requireFounderAuth(req, res)) {
    return;
  }

  const windsorApiKey = getServerSecret('WINDSOR_API_KEY');
  if (!windsorApiKey) {
    sendJson(res, 503, {
      ok: false,
      code: 'WINDSOR_KEY_MISSING',
      error: 'WINDSOR_API_KEY is not configured in server environment variables.',
    });
    return;
  }

  const period = parsePeriodParam(getQueryParam(req, 'period'));
  if (!period) {
    sendJson(res, 400, {
      ok: false,
      code: 'INVALID_PARAMS',
      error: 'Invalid reporting period. Allowed values: 7d, 30d, 90d.',
    });
    return;
  }

  const sourcesList = parseSourceParam(getQueryParam(req, 'source'));
  if (!sourcesList) {
    sendJson(res, 400, {
      ok: false,
      code: 'INVALID_PARAMS',
      error: 'Invalid source parameter. Allowed values: all, instagram, tiktok_organic.',
    });
    return;
  }

  const { dateFrom, dateTo } = getNairobiDateRange(period);
  const reports = await Promise.all(
    sourcesList.map((connectorId) =>
      fetchWindsorSourceReport({
        connectorId,
        period,
        apiKey: windsorApiKey,
      })
    )
  );

  const sources: Partial<Record<'instagram' | 'tiktok_organic', LiveSourceReport>> = {};
  for (const report of reports) {
    sources[report.connector] = report;
  }

  sendJson(res, 200, {
    ok: true,
    timezone: 'Africa/Nairobi',
    period,
    dateFrom,
    dateTo,
    fetchedAt: new Date().toISOString(),
    sources,
  });
}
