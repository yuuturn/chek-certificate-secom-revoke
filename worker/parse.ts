import { X509Certificate } from 'node:crypto';
import { getCommonName, getOrganization, normalizeName } from '../shared/dn';
import type { CertificateSummary } from '../shared/types';

export class CertificateParseError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message);
    this.name = 'CertificateParseError';
    if (options?.cause !== undefined) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }
}

function createCertificate(der: Uint8Array): X509Certificate {
  return new X509Certificate(der);
}

/**
 * Extracts the fields needed for the incident verdict from the leaf
 * certificate. The first certificate in the chain is the leaf.
 */
export function parseCertificateChain(
  chainDer: readonly Uint8Array[],
  now: Date = new Date()
): CertificateSummary {
  const leafDer = chainDer[0];
  if (!leafDer || leafDer.length === 0) {
    throw new CertificateParseError('サーバーから証明書が返されませんでした。');
  }

  try {
    const leaf = createCertificate(leafDer);
    const notBefore = new Date(leaf.validFrom);
    const notAfter = new Date(leaf.validTo);
    if (Number.isNaN(notBefore.getTime()) || Number.isNaN(notAfter.getTime())) {
      throw new CertificateParseError('証明書の有効期間を解釈できませんでした。');
    }

    const issuer = leaf.issuer;
    const subject = leaf.subject;
    const issuerCn = getCommonName(issuer) ?? '';

    let intermediateSubjectCn: string | null = null;
    if (issuerCn) {
      const normalizedIssuerCn = normalizeName(issuerCn);
      for (const candidateDer of chainDer.slice(1)) {
        try {
          const candidateCn = getCommonName(createCertificate(candidateDer).subject);
          if (candidateCn && normalizeName(candidateCn) === normalizedIssuerCn) {
            intermediateSubjectCn = candidateCn;
            break;
          }
        } catch {
          // A malformed extra certificate should not hide the leaf details.
        }
      }
    }
    if (intermediateSubjectCn === null && chainDer.length > 1) {
      try {
        intermediateSubjectCn = getCommonName(createCertificate(chainDer[1]!).subject);
      } catch {
        // Leave the intermediate unset when the chain entry cannot be parsed.
      }
    }

    return {
      issuer,
      issuerCn,
      issuerOrganization: getOrganization(issuer),
      subject,
      subjectCn: getCommonName(subject),
      notBefore: notBefore.toISOString(),
      notAfter: notAfter.toISOString(),
      serialNumber: leaf.serialNumber,
      fingerprintSha256: leaf.fingerprint256,
      chainLength: chainDer.length,
      intermediateSubjectCn,
      expired: notAfter.getTime() < now.getTime()
    };
  } catch (error) {
    if (error instanceof CertificateParseError) {
      throw error;
    }
    throw new CertificateParseError('取得した証明書を解析できませんでした。', { cause: error });
  }
}
