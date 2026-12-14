export interface DistinguishedNameAttribute {
  type: string;
  value: string;
}

/**
 * Parses the string representation of an X.509 distinguished name.
 *
 * Node's X509Certificate exposes RDNs separated by LF, while other sources
 * often use commas. Escaped delimiters are kept until the value is decoded.
 */
export function parseDistinguishedName(dn: string): DistinguishedNameAttribute[] {
  const attributes: DistinguishedNameAttribute[] = [];
  let current = '';

  const flush = () => {
    const part = current.trim();
    current = '';
    if (!part) {
      return;
    }

    const separator = part.indexOf('=');
    if (separator <= 0) {
      return;
    }

    const type = part.slice(0, separator).trim();
    const rawValue = part.slice(separator + 1).trim();
    if (!type) {
      return;
    }

    attributes.push({ type, value: decodeDnValue(rawValue) });
  };

  for (let index = 0; index < dn.length; index += 1) {
    const character = dn[index]!;
    if (character === '\\' && index + 1 < dn.length) {
      current += character + dn[index + 1]!;
      index += 1;
      continue;
    }

    if (
      character === '\n' ||
      character === '\r' ||
      character === ',' ||
      character === ';' ||
      character === '+'
    ) {
      flush();
      continue;
    }

    current += character;
  }
  flush();

  return attributes;
}

/**
 * Decodes escapes that may appear in an OpenSSL-style distinguished name.
 * Consecutive `\XX` escapes are interpreted as UTF-8 bytes.
 */
export function decodeDnValue(value: string): string {
  const bytes: number[] = [];
  let output = '';

  const flushBytes = () => {
    if (bytes.length === 0) {
      return;
    }
    output += new TextDecoder().decode(new Uint8Array(bytes));
    bytes.length = 0;
  };

  for (let index = 0; index < value.length; index += 1) {
    const character = value[index]!;
    if (character !== '\\') {
      flushBytes();
      output += character;
      continue;
    }

    const next = value[index + 1];
    if (next === undefined) {
      output += '\\';
      continue;
    }

    const hex = value.slice(index + 1, index + 3);
    if (/^[0-9a-fA-F]{2}$/.test(hex)) {
      bytes.push(Number.parseInt(hex, 16));
      index += 2;
      continue;
    }

    flushBytes();
    output += next;
    index += 1;
  }

  flushBytes();
  return output;
}

export function getCommonName(dn: string): string | null {
  const attribute = parseDistinguishedName(dn).find(
    (candidate) => candidate.type.toLowerCase() === 'cn'
  );
  return attribute?.value ?? null;
}

export function getOrganization(dn: string): string | null {
  const attribute = parseDistinguishedName(dn).find(
    (candidate) => candidate.type.toLowerCase() === 'o'
  );
  return attribute?.value ?? null;
}

export function normalizeName(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}
