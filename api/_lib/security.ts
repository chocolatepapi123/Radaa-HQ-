import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export interface ApiRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

export interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (body: unknown) => void;
}

export function createRequestId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function applySecurityHeaders(res: ApiResponse): void {
  if (!res || res.headersSent || res.writableEnded) return;
  try {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
  } catch {
    // Ignore header mutation errors if response stream is already closing
  }
}

export function sendJson(res: ApiResponse, statusCode: number, body: unknown): void {
  if (!res || res.writableEnded) return;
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
  if (!res.headersSent) {
    try {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    } catch {
      // Ignore if headers already committed
    }
  }
  res.end(JSON.stringify(body));
}

export function getServerSecret(name: 'WINDSOR_API_KEY' | 'RADAA_HQ_ACCESS_TOKEN'): string | null {
  try {
    const raw = process.env[name];
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('MY_')) return null;
    return trimmed;
  } catch {
    return null;
  }
}

export function collectConfiguredSecrets(
  extra: Array<string | null | undefined> = []
): string[] {
  const candidates = [
    ...extra,
    getServerSecret('WINDSOR_API_KEY'),
    getServerSecret('RADAA_HQ_ACCESS_TOKEN'),
  ];
  const unique = new Set<string>();
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim();
      if (trimmed.length > 3) {
        unique.add(trimmed);
      }
    }
  }
  return [...unique];
}

export function timingSafeTokenCompare(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const providedDigest = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

function getHeaderValue(req: ApiRequest, headerName: string): string | null {
  const headers = req?.headers;
  if (!headers || typeof headers !== 'object') return null;
  const raw = headers[headerName];
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0];
  return null;
}

export function extractBearerToken(req: ApiRequest): string | null {
  const authHeader = getHeaderValue(req, 'authorization');
  if (authHeader) {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match && match[1]) {
      const token = match[1].trim();
      if (token) return token;
    }
  }
  const altHeader = getHeaderValue(req, 'x-radaa-access-token');
  if (altHeader && altHeader.trim()) {
    return altHeader.trim();
  }
  return null;
}

export function requireFounderAuth(
  req: ApiRequest,
  res: ApiResponse,
  requestId?: string
): boolean {
  const expectedToken = getServerSecret('RADAA_HQ_ACCESS_TOKEN');
  if (!expectedToken) {
    sendJson(res, 503, {
      ok: false,
      code: 'ACCESS_GATE_NOT_CONFIGURED',
      error:
        'Live analytics access gate is not configured. Set RADAA_HQ_ACCESS_TOKEN in server environment variables.',
      ...(requestId ? { requestId } : {}),
    });
    return false;
  }

  const providedToken = extractBearerToken(req);
  if (!providedToken) {
    sendJson(res, 401, {
      ok: false,
      code: 'AUTH_REQUIRED',
      error: 'Founder access token required in Authorization header.',
      ...(requestId ? { requestId } : {}),
    });
    return false;
  }

  if (!timingSafeTokenCompare(providedToken, expectedToken)) {
    sendJson(res, 401, {
      ok: false,
      code: 'INVALID_TOKEN',
      error: 'Invalid founder access token.',
      ...(requestId ? { requestId } : {}),
    });
    return false;
  }

  return true;
}

export function getQueryParam(req: ApiRequest, key: string): string | undefined {
  if (req?.query && req.query[key] !== undefined) {
    const val = req.query[key];
    if (typeof val === 'string') return val;
    if (Array.isArray(val) && typeof val[0] === 'string') return val[0];
    return undefined;
  }
  const url = req?.url;
  if (!url || typeof url !== 'string') return undefined;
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
  const msg =
    raw instanceof Error
      ? raw.message
      : typeof raw === 'string'
        ? raw
        : 'Unexpected server error';

  let cleaned = msg
    .replace(/https?:\/\/connectors\.windsor\.ai[^\s"')>]+/gi, 'https://connectors.windsor.ai/[REDACTED]')
    .replace(/([?&](?:api_key|token|access_token|secret|key)=)[^&\s"')>]+/gi, '$1[REDACTED]')
    .replace(/(api[_-]?key|x-radaa-access-token|authorization)\s*[:=]\s*[^\s,;)"']+/gi, '$1=[REDACTED]')
    .replace(/Bearer\s+[^\s"')]+/gi, 'Bearer [REDACTED]');

  for (const secret of secrets) {
    if (typeof secret === 'string' && secret.length > 3) {
      cleaned = cleaned.split(secret).join('[REDACTED]');
      try {
        const encoded = encodeURIComponent(secret);
        if (encoded && encoded !== secret && encoded.length > 3) {
          cleaned = cleaned.split(encoded).join('[REDACTED]');
        }
      } catch {
        // Ignore encoding edge cases
      }
    }
  }
  return cleaned;
}

export function logServerError(
  route: string,
  requestId: string,
  err: unknown,
  secrets: Array<string | null | undefined> = []
): void {
  const activeSecrets = collectConfiguredSecrets(secrets);
  const errorName = err instanceof Error ? err.name : typeof err;
  const safeMessage = sanitizeErrorMessage(err, activeSecrets);
  const safeStack =
    err instanceof Error && typeof err.stack === 'string'
      ? sanitizeErrorMessage(err.stack, activeSecrets)
      : undefined;

  console.error('[RADAA HQ API Error]', {
    route,
    requestId,
    errorName,
    message: safeMessage,
    ...(safeStack ? { stack: safeStack } : {}),
  });
}
