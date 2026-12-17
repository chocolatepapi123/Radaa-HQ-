import {
  createRequestId,
  getQueryParam,
  getServerSecret,
  logServerError,
  requireFounderAuth,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/security.js';
import {
  fetchWindsorSourceReport,
  getNairobiDateRange,
  parsePeriodParam,
  parseSourceParam,
} from '../_lib/windsor.js';
import type { LiveSourceReport } from '../../src/types/analyticsIntegrations.js';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  const requestId = createRequestId();

  try {
    if (req?.method !== 'GET') {
      if (!res.headersSent && typeof res.setHeader === 'function') {
        try {
          res.setHeader('Allow', 'GET');
        } catch {
          // Ignore header error if response already closing
        }
      }
      sendJson(res, 405, {
        ok: false,
        code: 'METHOD_NOT_ALLOWED',
        error: 'Only read-only GET requests are allowed.',
        requestId,
      });
      return;
    }

    if (!requireFounderAuth(req, res, requestId)) {
      return;
    }

    const windsorApiKey = getServerSecret('WINDSOR_API_KEY');
    if (!windsorApiKey) {
      sendJson(res, 503, {
        ok: false,
        code: 'WINDSOR_KEY_MISSING',
        error: 'WINDSOR_API_KEY is not configured in server environment variables.',
        requestId,
      });
      return;
    }

    const period = parsePeriodParam(getQueryParam(req, 'period'));
    if (!period) {
      sendJson(res, 400, {
        ok: false,
        code: 'INVALID_PARAMS',
        error: 'Invalid reporting period. Allowed values: 7d, 30d, 90d.',
        requestId,
      });
      return;
    }

    const sourcesList = parseSourceParam(getQueryParam(req, 'source'));
    if (!sourcesList) {
      sendJson(res, 400, {
        ok: false,
        code: 'INVALID_PARAMS',
        error: 'Invalid source parameter. Allowed values: all, instagram, tiktok_organic.',
        requestId,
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
      if (report && report.connector) {
        sources[report.connector] = report;
      }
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
  } catch (err) {
    logServerError('/api/analytics/windsor', requestId, err);
    sendJson(res, 500, {
      ok: false,
      code: 'INTERNAL_SERVER_ERROR',
      error: 'Live analytics endpoint encountered an internal server error.',
      requestId,
    });
  }
}
