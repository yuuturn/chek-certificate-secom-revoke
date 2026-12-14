import { describe, expect, it } from 'vitest';
import {
  CertificateParseError,
  parseCertificateChain
} from '../worker/parse';
import { pemCertificateToDer } from './helpers/fixtures';

describe('parseCertificateChain', () => {
  const leaf = pemCertificateToDer('leaf-before-cutoff.pem');
  const intermediate = pemCertificateToDer('test-intermediate.pem');
  const now = new Date('2026-12-15T00:00:00Z');

  it('extracts the issuer and validity of the leaf', () => {
    const summary = parseCertificateChain([leaf, intermediate], now);

    expect(summary.issuerCn).toBe('SECOM Passport for Web OV RSA CA 2024');
    expect(summary.issuerOrganization).toBe('SECOM Trust Systems Co., Ltd.');
    expect(summary.subjectCn).toBe('localhost');
    expect(summary.notBefore).toBe('2026-11-05T10:56:59.000Z');
    expect(summary.notAfter).toBe('2027-01-01T00:00:00.000Z');
    expect(summary.chainLength).toBe(2);
    expect(summary.intermediateSubjectCn).toBe('SECOM Passport for Web OV RSA CA 2024');
    expect(summary.expired).toBe(false);
    expect(summary.serialNumber.length).toBeGreaterThan(0);
    expect(summary.fingerprintSha256).toContain(':');
  });

  it('parses the exact cutoff boundary', () => {
    const summary = parseCertificateChain(
      [pemCertificateToDer('leaf-at-cutoff.pem'), intermediate],
      now
    );
    expect(summary.notBefore).toBe('2026-11-05T10:57:00.000Z');
  });

  it('reports an expired certificate', () => {
    const summary = parseCertificateChain(
      [leaf, intermediate],
      new Date('2028-01-01T00:00:00Z')
    );
    expect(summary.expired).toBe(true);
  });

  it('throws when no certificate is available', () => {
    expect(() => parseCertificateChain([], now)).toThrow(CertificateParseError);
  });

  it('throws when the leaf is not a certificate', () => {
    expect(() =>
      parseCertificateChain([new Uint8Array([0, 1, 2, 3])], now)
    ).toThrow(CertificateParseError);
  });
});
