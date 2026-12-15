import type { AffectedCa, Verdict, VerdictReason } from './incident';

export type CheckErrorCode =
  | 'INVALID_HOSTNAME'
  | 'TLS_TIMEOUT'
  | 'TLS_CONNECTION_FAILED'
  | 'TLS_UNSUPPORTED'
  | 'TLS_HANDSHAKE_FAILED'
  | 'CERTIFICATE_PARSE_FAILED'
  | 'METHOD_NOT_ALLOWED'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'PAYLOAD_TOO_LARGE'
  | 'BAD_REQUEST'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR';

export interface CertificateSummary {
  issuer: string;
  issuerCn: string;
  issuerOrganization: string | null;
  subject: string;
  subjectCn: string | null;
  notBefore: string;
  notAfter: string;
  serialNumber: string;
  fingerprintSha256: string;
  chainLength: number;
  intermediateSubjectCn: string | null;
  expired: boolean;
}

export interface CheckSuccess {
  ok: true;
  hostname: string;
  port: number;
  verdict: Verdict;
  verdictLabel: string;
  reason: VerdictReason;
  matchedCa: AffectedCa | null;
  notes: string[];
  certificate: CertificateSummary;
  tlsProtocol: 'TLS 1.2' | 'TLS 1.3';
  checkedAt: string;
}

export interface CheckFailure {
  ok: false;
  code: CheckErrorCode;
  error: string;
}

export type CheckResponse = CheckSuccess | CheckFailure;
