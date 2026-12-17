import { buildIntegrationSlots } from '../_lib/integrationRegistry.js';
import {
  createRequestId,
  getServerSecret,
  logServerError,
  requireFounderAuth,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/security.js';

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

    const windsorConfigured = Boolean(getServerSecret('WINDSOR_API_KEY'));
    const accessGateConfigured = Boolean(getServerSecret('RADAA_HQ_ACCESS_TOKEN'));

    sendJson(res, 200, {
      ok: true,
      timezone: 'Africa/Nairobi',
      windsorConfigured,
      accessGateConfigured,
      slots: buildIntegrationSlots({
        windsorConfigured,
        accessGateConfigured,
      }),
    });
  } catch (err) {
    logServerError('/api/analytics/sources', requestId, err);
    sendJson(res, 500, {
      ok: false,
      code: 'INTERNAL_SERVER_ERROR',
      error: 'Analytics sources endpoint encountered an internal server error.',
      requestId,
    });
  }
}
