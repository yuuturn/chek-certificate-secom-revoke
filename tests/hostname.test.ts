import { describe, expect, it } from 'vitest';
import { formatHostAndPort, normalizeHostname } from '../shared/hostname';

describe('normalizeHostname', () => {
  it.each([
    ['example.com', 'example.com', 443],
    ['EXAMPLE.COM', 'example.com', 443],
    ['example.com.', 'example.com', 443],
    ['example.com:443', 'example.com', 443],
    ['example.com:8443', 'example.com', 8443],
    ['https://example.com/', 'example.com', 443],
    ['https://example.com:8443', 'example.com', 8443],
    ['https://EXAMPLE.COM:8443/', 'example.com', 8443],
    ['https://example.com:8443/', 'example.com', 8443],
    ['http://example.com:443', 'example.com', 443],
    ['example.com:1', 'example.com', 1],
    ['example.com:65535', 'example.com', 65535],
    ['sub.example.ac.jp', 'sub.example.ac.jp', 443]
  ])('accepts %s', (input, expectedHostname, expectedPort) => {
    expect(normalizeHostname(input)).toEqual({
      ok: true,
      hostname: expectedHostname,
      port: expectedPort
    });
  });

  it.each([
    ['example.com', 443, 'example.com'],
    ['example.com', 8443, 'example.com:8443']
  ])('formats %s with port %i as %s', (hostname, port, expected) => {
    expect(formatHostAndPort(hostname, port)).toBe(expected);
  });

  it('converts an IDN to A-label form', () => {
    const result = normalizeHostname('日本語.jp');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.hostname).toBe(new URL('https://日本語.jp').hostname);
      expect(result.port).toBe(443);
      expect(result.hostname).toMatch(/^xn--/);
    }
  });

  it.each([
    '',
    '   ',
    'localhost',
    '127.0.0.1',
    '2001:db8::1',
    'https://example.com/path',
    'example.com/path',
    'example.com?x=1',
    'example.com:0',
    'example.com:65536',
    'example.com:abc',
    'example.com:',
    'example.com:8443:443',
    'user@example.com',
    'exa_mple.com',
    '-bad.example.com',
    'bad-.example.com',
    'example..com',
    '.example.com',
    'example.local',
    'something.internal',
    'ftp://example.com'
  ])('rejects %s', (input) => {
    const result = normalizeHostname(input);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message.length).toBeGreaterThan(0);
    }
  });
});
