import { describe, expect, it } from 'vitest';
import { normalizeHostname } from '../shared/hostname';

describe('normalizeHostname', () => {
  it.each([
    ['example.com', 'example.com'],
    ['EXAMPLE.COM', 'example.com'],
    ['example.com.', 'example.com'],
    ['example.com:443', 'example.com'],
    ['https://example.com/', 'example.com'],
    ['http://example.com:443', 'example.com'],
    ['sub.example.ac.jp', 'sub.example.ac.jp']
  ])('accepts %s', (input, expected) => {
    expect(normalizeHostname(input)).toEqual({ ok: true, hostname: expected });
  });

  it('converts an IDN to A-label form', () => {
    const result = normalizeHostname('日本語.jp');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.hostname).toBe(new URL('https://日本語.jp').hostname);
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
    'example.com:8443',
    'http://example.com:80',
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
