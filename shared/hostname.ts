export type HostnameResult =
  | { ok: true; hostname: string }
  | { ok: false; message: string };

const MAX_HOSTNAME_LENGTH = 253;
const MAX_INPUT_LENGTH = 2048;

function failure(message: string): HostnameResult {
  return { ok: false, message };
}

/**
 * Normalizes user input to an ASCII FQDN suitable for SNI and TCP connect().
 *
 * The checker only supports public DNS hostnames on port 443. Schemes and a
 * single trailing slash are accepted for convenience; paths, queries, user
 * information and non-443 ports are rejected.
 */
export function normalizeHostname(rawInput: string): HostnameResult {
  const input = rawInput.trim();
  if (!input) {
    return failure('FQDNを入力してください。');
  }
  if (input.length > MAX_INPUT_LENGTH) {
    return failure('入力が長すぎます。FQDNのみを入力してください。');
  }

  let value = input;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    if (!/^https?:\/\//i.test(value)) {
      return failure('http:// または https:// のURL、もしくはFQDNを入力してください。');
    }
    value = value.replace(/^https?:\/\//i, '');
  }

  value = value.replace(/\/+$/, '');
  if (/[/?#\\\s]/.test(value)) {
    return failure('FQDNのみを入力してください（パスやクエリは指定できません）。');
  }
  if (value.includes('@')) {
    return failure('ユーザー情報を含むURLには対応していません。FQDNを入力してください。');
  }

  if (/:\d+$/.test(value)) {
    if (!value.endsWith(':443')) {
      return failure('ポートは443のみ指定できます。');
    }
    value = value.slice(0, -4);
  }

  if (value.includes(':')) {
    return failure('IPv6アドレスには対応していません。FQDNを入力してください。');
  }

  if (value.endsWith('.')) {
    value = value.slice(0, -1);
  }
  if (!value || value.includes('..')) {
    return failure('FQDNの形式が正しくありません。');
  }

  let hostname: string;
  try {
    hostname = new URL(`https://${value}`).hostname.toLowerCase();
  } catch {
    return failure('FQDNの形式が正しくありません。');
  }

  if (hostname.endsWith('.')) {
    hostname = hostname.slice(0, -1);
  }
  if (!hostname || hostname.length > MAX_HOSTNAME_LENGTH) {
    return failure('FQDNの長さが正しくありません。');
  }
  if (hostname.startsWith('[') || hostname.includes(':')) {
    return failure('IPv6アドレスには対応していません。FQDNを入力してください。');
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    return failure('IPアドレスではなくFQDNを入力してください。');
  }

  const labels = hostname.split('.');
  if (labels.length < 2) {
    return failure('FQDN（例: example.ac.jp）を入力してください。');
  }
  if (
    labels.some(
      (label) =>
        label.length === 0 ||
        label.length > 63 ||
        !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
    )
  ) {
    return failure('FQDNの形式が正しくありません。');
  }
  if (/^\d+$/.test(labels[labels.length - 1]!)) {
    return failure('FQDNの形式が正しくありません。');
  }
  if (/\.(?:localhost|local|internal|home\.arpa)$/.test(hostname)) {
    return failure('公開されているFQDNを入力してください。');
  }

  return { ok: true, hostname };
}
