import type { CheckErrorCode, CheckFailure, CheckResponse } from '../shared/types';

export interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export type CheckFunction = (hostname: string) => Promise<CheckResponse>;

export interface HandlerDependencies {
  check: CheckFunction;
  assets: AssetsFetcher;
}

const MAX_REQUEST_BODY_BYTES = 4096;

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff'
};

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders }
  });
}

function failure(code: CheckErrorCode, error: string): CheckFailure {
  return { ok: false, code, error };
}

function statusForCode(code: CheckErrorCode): number {
  switch (code) {
    case 'INVALID_HOSTNAME':
    case 'BAD_REQUEST':
      return 400;
    case 'NOT_FOUND':
      return 404;
    case 'METHOD_NOT_ALLOWED':
      return 405;
    case 'PAYLOAD_TOO_LARGE':
      return 413;
    case 'UNSUPPORTED_MEDIA_TYPE':
      return 415;
    case 'TLS_TIMEOUT':
      return 504;
    case 'TLS_CONNECTION_FAILED':
    case 'TLS_UNSUPPORTED':
    case 'TLS_HANDSHAKE_FAILED':
    case 'CERTIFICATE_PARSE_FAILED':
      return 502;
    case 'INTERNAL_ERROR':
      return 500;
  }
}

async function handleCheck(request: Request, check: CheckFunction): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse(
      failure('METHOD_NOT_ALLOWED', 'POSTメソッドのみ対応しています。'),
      405,
      { allow: 'POST' }
    );
  }

  const contentType = request.headers.get('content-type')?.toLowerCase() ?? '';
  if (!contentType.startsWith('application/json')) {
    return jsonResponse(
      failure('UNSUPPORTED_MEDIA_TYPE', 'Content-Type: application/json を指定してください。'),
      415
    );
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > MAX_REQUEST_BODY_BYTES) {
    return jsonResponse(failure('PAYLOAD_TOO_LARGE', 'リクエストが大きすぎます。'), 413);
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse(failure('BAD_REQUEST', 'リクエストを読み取れませんでした。'), 400);
  }
  if (rawBody.length > MAX_REQUEST_BODY_BYTES) {
    return jsonResponse(failure('PAYLOAD_TOO_LARGE', 'リクエストが大きすぎます。'), 413);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse(failure('BAD_REQUEST', 'リクエストのJSONが不正です。'), 400);
  }

  if (
    typeof payload !== 'object' ||
    payload === null ||
    Array.isArray(payload) ||
    typeof (payload as { hostname?: unknown }).hostname !== 'string'
  ) {
    return jsonResponse(failure('BAD_REQUEST', 'hostnameを指定してください。'), 400);
  }

  const result = await check((payload as { hostname: string }).hostname);
  return jsonResponse(result, result.ok ? 200 : statusForCode(result.code));
}

function handleHealth(request: Request): Response {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return jsonResponse(
      failure('METHOD_NOT_ALLOWED', 'GETメソッドのみ対応しています。'),
      405,
      { allow: 'GET' }
    );
  }

  const response = jsonResponse({
    ok: true,
    service: 'secom-cert-reissue-checker',
    now: new Date().toISOString()
  });
  if (request.method === 'HEAD') {
    return new Response(null, { status: response.status, headers: response.headers });
  }
  return response;
}

export function createFetchHandler(
  dependencies: HandlerDependencies
): (request: Request) => Promise<Response> {
  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url);

    if (url.pathname === '/api/check') {
      return handleCheck(request, dependencies.check);
    }
    if (url.pathname === '/api/health') {
      return handleHealth(request);
    }
    if (url.pathname.startsWith('/api/')) {
      return jsonResponse(failure('NOT_FOUND', 'APIが見つかりません。'), 404);
    }

    return dependencies.assets.fetch(request);
  };
}
