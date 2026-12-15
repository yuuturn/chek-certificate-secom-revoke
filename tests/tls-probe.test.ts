import { createServer, type Server } from 'node:tls';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkHostnameWithConnector } from '../worker/check-core';
import { probeCertificateChain } from '../worker/tls/client';
import { readFixtureText, pemCertificateToDer } from './helpers/fixtures';
import { connectNodeSocket, localConnector } from './helpers/node-connector';

const KEY = readFixtureText('test-leaf.key');
const CHAIN = readFixtureText('test-chain.pem');
const LEAF_DER = pemCertificateToDer('leaf-before-cutoff.pem');
const INTERMEDIATE_DER = pemCertificateToDer('test-intermediate.pem');

async function startServer(maxVersion: 'TLSv1.2' | 'TLSv1.3'): Promise<{
  server: Server;
  port: number;
}> {
  const server = createServer({
    key: KEY,
    cert: CHAIN,
    minVersion: maxVersion,
    maxVersion
  });
  server.on('tlsClientError', () => {
    // The probe intentionally closes the connection after Certificate.
  });
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  return { server, port: (server.address() as AddressInfo).port };
}

async function stopServer(server: Server): Promise<void> {
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });
}

describe.each(['TLSv1.2', 'TLSv1.3'] as const)(
  'TLS certificate probe (%s)',
  (version) => {
    let server: Server;
    let port: number;

    beforeAll(async () => {
      ({ server, port } = await startServer(version));
    });

    afterAll(async () => {
      await stopServer(server);
    });

    it('reads the certificate chain sent by the server', async () => {
      const result = await probeCertificateChain('example.com', localConnector(port), {
        timeoutMs: 5000
      });

      expect(result.protocol).toBe(version === 'TLSv1.2' ? 'TLS 1.2' : 'TLS 1.3');
      expect(result.chain).toHaveLength(2);
      expect(Buffer.from(result.chain[0]!).equals(Buffer.from(LEAF_DER))).toBe(true);
      expect(Buffer.from(result.chain[1]!).equals(Buffer.from(INTERMEDIATE_DER))).toBe(true);
    });

    it('classifies the server certificate through the check orchestration', async () => {
      const result = await checkHostnameWithConnector('example.com', localConnector(port), {
        timeoutMs: 5000,
        now: () => new Date('2026-12-15T00:00:00Z')
      });

      expect(result.ok).toBe(true);
      if (!result.ok) {
        return;
      }
      expect(result.verdict).toBe('reissue-required');
      expect(result.verdictLabel).toBe('再発行が必要');
      expect(result.reason).toBe('affected-ca-before-cutoff');
      expect(result.matchedCa?.cn).toBe('SECOM Passport for Web OV RSA CA 2024');
      expect(result.certificate.issuerCn).toBe('SECOM Passport for Web OV RSA CA 2024');
      expect(result.certificate.intermediateSubjectCn).toBe(
        'SECOM Passport for Web OV RSA CA 2024'
      );
      expect(result.certificate.chainLength).toBe(2);
      expect(result.tlsProtocol).toBe(version === 'TLSv1.2' ? 'TLS 1.2' : 'TLS 1.3');
    });

    it('connects to the port specified in the target', async () => {
      const calls: Array<{ hostname: string; port: number }> = [];
      const result = await checkHostnameWithConnector(
        `example.com:${port}`,
        (hostname, requestedPort) => {
          calls.push({ hostname, port: requestedPort });
          return connectNodeSocket('127.0.0.1', requestedPort);
        },
        {
          timeoutMs: 5000,
          now: () => new Date('2026-12-15T00:00:00Z')
        }
      );

      expect(calls).toEqual([{ hostname: 'example.com', port }]);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.hostname).toBe('example.com');
        expect(result.port).toBe(port);
      }
    });
  }
);

describe('check input validation', () => {
  it('rejects an invalid FQDN without opening a connection', async () => {
    let called = false;
    const result = await checkHostnameWithConnector(
      'localhost',
      () => {
        called = true;
        throw new Error('should not connect');
      }
    );

    expect(called).toBe(false);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('INVALID_HOSTNAME');
    }
  });

  it('maps a connection failure to TLS_CONNECTION_FAILED', async () => {
    const result = await checkHostnameWithConnector(
      'example.com',
      () => {
        throw new Error('connect failed');
      },
      { timeoutMs: 1000 }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('TLS_CONNECTION_FAILED');
    }
  });

  it('maps an unresponsive server to TLS_TIMEOUT', async () => {
    const result = await checkHostnameWithConnector(
      'example.com',
      () => ({
        readable: new ReadableStream<Uint8Array>({
          start() {
            // Never enqueue or close, forcing the probe timeout.
          }
        }),
        writable: new WritableStream<Uint8Array>({
          async write() {
            // Accept the ClientHello and never respond.
          }
        }),
        async close() {
          // Nothing to release in this fake socket.
        }
      }),
      { timeoutMs: 100 }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('TLS_TIMEOUT');
    }
  });
});
