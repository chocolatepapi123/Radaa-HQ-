import { buildIntegrationSlots } from '../_lib/integrationRegistry';
import {
  getServerSecret,
  requireFounderAuth,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/security';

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
}
