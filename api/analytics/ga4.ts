import { fetchGa4WebsiteReport } from '../_lib/ga4.js';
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
import { parsePeriodParam } from '../_lib/windsor.js';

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

    const report = await fetchGa4WebsiteReport({
      period,
      apiKey: windsorApiKey,
    });

    sendJson(res, 200, report);
  } catch (err) {
    logServerError('/api/analytics/ga4', requestId, err);
    sendJson(res, 500, {
      ok: false,
      code: 'INTERNAL_SERVER_ERROR',
      error: 'GA4 website analytics endpoint encountered an internal server error.',
      requestId,
    });
  }
}
