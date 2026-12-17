import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export interface ApiRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

export interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (body: unknown) => void;
}

export function applySecurityHeaders(res: ApiResponse): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

export function sendJson(res: ApiResponse, statusCode: number, body: unknown): void {
  applySecurityHeaders(res);
  const statusFn = res.status;
  const jsonFn = res.json;
  if (typeof statusFn === 'function' && typeof jsonFn === 'function') {
    const chained = statusFn.call(res, statusCode);
    if (chained && typeof chained.json === 'function') {
      chained.json(body);
      return;
    }
    jsonFn.call(res, body);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export function getServerSecret(name: 'WINDSOR_API_KEY' | 'RADAA_HQ_ACCESS_TOKEN'): string | null {
  const raw = process.env[name];
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('MY_')) return null;
  return trimmed;
}

export function timingSafeTokenCompare(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const providedDigest = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

export function extractBearerToken(req: ApiRequest): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string') {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  const altHeader = req.headers['x-radaa-access-token'];
  if (typeof altHeader === 'string' && altHeader.trim()) {
    return altHeader.trim();
  }
  return null;
}

export function requireFounderAuth(req: ApiRequest, res: ApiResponse): boolean {
  const expectedToken = getServerSecret('RADAA_HQ_ACCESS_TOKEN');
  if (!expectedToken) {
    sendJson(res, 503, {
      ok: false,
      code: 'ACCESS_GATE_NOT_CONFIGURED',
      error:
        'Live analytics access gate is not configured. Set RADAA_HQ_ACCESS_TOKEN in server environment variables.',
    });
    return false;
  }

  const providedToken = extractBearerToken(req);
  if (!providedToken) {
    sendJson(res, 401, {
      ok: false,
      code: 'AUTH_REQUIRED',
      error: 'Founder access token required in Authorization header.',
    });
    return false;
  }

  if (!timingSafeTokenCompare(providedToken, expectedToken)) {
    sendJson(res, 401, {
      ok: false,
      code: 'INVALID_TOKEN',
      error: 'Invalid founder access token.',
    });
    return false;
  }

  return true;
}

export function getQueryParam(req: ApiRequest, key: string): string | undefined {
  if (req.query && req.query[key] !== undefined) {
    const val = req.query[key];
    return Array.isArray(val) ? val[0] : val;
  }
  const url = req.url;
  if (!url) return undefined;
  try {
    const parsed = new URL(url, 'http://localhost');
    return parsed.searchParams.get(key) ?? undefined;
  } catch {
    return undefined;
  }
}

export function sanitizeErrorMessage(
  raw: unknown,
  secrets: Array<string | null | undefined> = []
): string {
  const msg = raw instanceof Error ? raw.message : typeof raw === 'string' ? raw : 'Unexpected upstream error';
  let cleaned = msg
    .replace(/api_key=[^&\s"']+/gi, 'api_key=[REDACTED]')
    .replace(/Bearer\s+[^\s"']+/gi, 'Bearer [REDACTED]');
  for (const secret of secrets) {
    if (secret && secret.length > 3) {
      cleaned = cleaned.split(secret).join('[REDACTED]');
    }
  }
  return cleaned;
}
