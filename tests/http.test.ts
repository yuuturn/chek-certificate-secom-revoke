import { describe, expect, it, vi } from 'vitest';
import type { CheckResponse, CheckSuccess } from '../shared/types';
import { createFetchHandler, type AssetsFetcher } from '../worker/http';

const SUCCESS: CheckSuccess = {
  ok: true,
  hostname: 'example.com',
  port: 443,
  verdict: 'no-issue',
  verdictLabel: '問題なし',
  reason: 'issuer-not-affected',
  matchedCa: null,
  notes: [],
  certificate: {
    issuer: 'CN=Example CA',
    issuerCn: 'Example CA',
    issuerOrganization: null,
    subject: 'CN=example.com',
    subjectCn: 'example.com',
    notBefore: '2026-01-01T00:00:00.000Z',
    notAfter: '2027-01-01T00:00:00.000Z',
    serialNumber: '01',
    fingerprintSha256: 'AA:BB',
    chainLength: 1,
    intermediateSubjectCn: null,
    expired: false
  },
  tlsProtocol: 'TLS 1.3',
  checkedAt: '2026-12-15T00:00:00.000Z'
};

const assets: AssetsFetcher = {
  async fetch(request) {
    return new Response(`asset:${new URL(request.url).pathname}`);
  }
};

function makeHandler(check = vi.fn(async (_hostname: string) => SUCCESS as CheckResponse)) {
  return { check, handler: createFetchHandler({ check, assets }) };
}

function post(body: string, contentType = 'application/json'): Request {
  return new Request('https://checker.example/api/check', {
    method: 'POST',
    headers: { 'content-type': contentType },
    body
  });
}

describe('Worker HTTP handler', () => {
  it('serves static assets outside the API', async () => {
    const { handler, check } = makeHandler();
    const response = await handler(new Request('https://checker.example/'));

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('asset:/');
    expect(check).not.toHaveBeenCalled();
  });

  it('returns 405 for a non-POST check request', async () => {
    const { handler, check } = makeHandler();
    const response = await handler(new Request('https://checker.example/api/check'));

    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('POST');
    expect(await response.json()).toMatchObject({ ok: false, code: 'METHOD_NOT_ALLOWED' });
    expect(check).not.toHaveBeenCalled();
  });

  it('returns 415 for a non-JSON request', async () => {
    const { handler, check } = makeHandler();
    const response = await handler(post('hostname=example.com', 'text/plain'));

    expect(response.status).toBe(415);
    expect(await response.json()).toMatchObject({ ok: false, code: 'UNSUPPORTED_MEDIA_TYPE' });
    expect(check).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid JSON', async () => {
    const { handler } = makeHandler();
    const response = await handler(post('{bad'));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ ok: false, code: 'BAD_REQUEST' });
  });

  it('returns 400 when hostname is missing or not a string', async () => {
    const { handler, check } = makeHandler();
    for (const body of ['{}', '{"hostname":123}', '[]', 'null']) {
      const response = await handler(post(body));
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ ok: false, code: 'BAD_REQUEST' });
    }
    expect(check).not.toHaveBeenCalled();
  });

  it('returns 413 when the body is too large', async () => {
    const { handler, check } = makeHandler();
    const response = await handler(post(JSON.stringify({ hostname: 'a'.repeat(5000) })));

    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ ok: false, code: 'PAYLOAD_TOO_LARGE' });
    expect(check).not.toHaveBeenCalled();
  });

  it('passes the hostname to the checker and returns its result', async () => {
    const { handler, check } = makeHandler();
    const response = await handler(post('{"hostname":"www.example.com"}'));

    expect(response.status).toBe(200);
    expect(check).toHaveBeenCalledWith('www.example.com');
    expect(await response.json()).toMatchObject({
      ok: true,
      verdictLabel: '問題なし'
    });
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('passes a hostname with a port to the checker', async () => {
    const { handler, check } = makeHandler();
    const response = await handler(post('{"hostname":"www.example.com:8443"}'));

    expect(response.status).toBe(200);
    expect(check).toHaveBeenCalledWith('www.example.com:8443');
  });

  it.each([
    ['INVALID_HOSTNAME', 400],
    ['TLS_TIMEOUT', 504],
    ['TLS_CONNECTION_FAILED', 502],
    ['TLS_HANDSHAKE_FAILED', 502],
    ['CERTIFICATE_PARSE_FAILED', 502],
    ['INTERNAL_ERROR', 500]
  ] as const)('maps %s failures to HTTP %i', async (code, status) => {
    const check = vi.fn(async (): Promise<CheckResponse> => ({
      ok: false,
      code,
      error: 'failure'
    }));
    const { handler } = makeHandler(check);
    const response = await handler(post('{"hostname":"example.com"}'));

    expect(response.status).toBe(status);
    expect(await response.json()).toMatchObject({ ok: false, code });
  });

  it('serves a health check', async () => {
    const { handler } = makeHandler();
    const response = await handler(new Request('https://checker.example/api/health'));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      service: 'secom-cert-reissue-checker'
    });
  });

  it('supports HEAD on the health endpoint', async () => {
    const { handler } = makeHandler();
    const response = await handler(
      new Request('https://checker.example/api/health', { method: 'HEAD' })
    );

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
  });

  it('returns JSON 404 for unknown API paths', async () => {
    const { handler } = makeHandler();
    const response = await handler(new Request('https://checker.example/api/unknown'));

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ ok: false, code: 'NOT_FOUND' });
  });
});
