import { normalizeHostname } from '../shared/hostname';
import { classifyCertificate, VERDICT_LABELS } from '../shared/incident';
import type { CheckErrorCode, CheckFailure, CheckResponse } from '../shared/types';
import { CertificateParseError, parseCertificateChain } from './parse';
import {
  probeCertificateChain,
  TlsProbeError,
  type TlsConnector
} from './tls/client';

export interface CheckHostnameOptions {
  timeoutMs?: number;
  now?: () => Date;
}

function failure(code: CheckErrorCode, error: string): CheckFailure {
  return { ok: false, code, error };
}

function probeFailure(error: TlsProbeError): CheckFailure {
  switch (error.code) {
    case 'timeout':
      return failure(
        'TLS_TIMEOUT',
        '対象サーバーの応答がタイムアウトしました。時間をおいて再度お試しください。'
      );
    case 'connection':
      return failure(
        'TLS_CONNECTION_FAILED',
        '対象サーバーに接続できませんでした。FQDN・ポートとDNS設定を確認してください。Cloudflareでプロキシされているサイトは、Cloudflare Workerの接続制限により検査できない場合があります。'
      );
    case 'connection-closed':
      return failure(
        'TLS_CONNECTION_FAILED',
        '対象サーバーが接続を切断しました。時間をおいて再度お試しください。Cloudflareでプロキシされているサイトは、Cloudflare Workerの接続制限により検査できない場合があります。'
      );
    case 'unsupported':
      return failure(
        'TLS_UNSUPPORTED',
        '対象サイトのTLS設定には対応できませんでした。TLS 1.2以上が必要です。'
      );
    case 'handshake':
    case 'protocol':
      return failure(
        'TLS_HANDSHAKE_FAILED',
        'TLSハンドシェイクに失敗しました。対象サイトの状態を確認してください。'
      );
  }
}

/**
 * Pure orchestration that accepts a socket connector, so the same logic can be
 * tested with Node sockets and run with cloudflare:sockets in production.
 */
export async function checkHostnameWithConnector(
  rawHostname: string,
  connector: TlsConnector,
  options: CheckHostnameOptions = {}
): Promise<CheckResponse> {
  const normalized = normalizeHostname(rawHostname);
  if (!normalized.ok) {
    return failure('INVALID_HOSTNAME', normalized.message);
  }

  const now = options.now?.() ?? new Date();

  try {
    const probe = await probeCertificateChain(normalized.hostname, connector, {
      timeoutMs: options.timeoutMs ?? 8000,
      port: normalized.port
    });
    const certificate = parseCertificateChain(probe.chain, now);
    const classification = classifyCertificate({
      issuer: certificate.issuer,
      notBefore: new Date(certificate.notBefore)
    });

    const notes = [...classification.notes];
    if (certificate.expired) {
      notes.push('この証明書は既に有効期限が切れています。');
    }

    return {
      ok: true,
      hostname: normalized.hostname,
      port: normalized.port,
      verdict: classification.verdict,
      verdictLabel: VERDICT_LABELS[classification.verdict],
      reason: classification.reason,
      matchedCa: classification.matchedCa,
      notes,
      certificate,
      tlsProtocol: probe.protocol,
      checkedAt: now.toISOString()
    };
  } catch (error) {
    if (error instanceof TlsProbeError) {
      return probeFailure(error);
    }
    if (error instanceof CertificateParseError) {
      return failure('CERTIFICATE_PARSE_FAILED', '取得した証明書を解析できませんでした。');
    }
    return failure(
      'INTERNAL_ERROR',
      '証明書の確認中に予期しないエラーが発生しました。時間をおいて再度お試しください。'
    );
  }
}
