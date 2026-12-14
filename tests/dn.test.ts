import { describe, expect, it } from 'vitest';
import {
  decodeDnValue,
  getCommonName,
  getOrganization,
  normalizeName,
  parseDistinguishedName
} from '../shared/dn';

describe('distinguished names', () => {
  it('parses the newline-separated form returned by node:crypto', () => {
    const dn =
      'C=JP\nO=Japan Registry Services Co.\\, Ltd.\nCN=JPRS OV RSA CA 2024 G1';
    expect(parseDistinguishedName(dn)).toEqual([
      { type: 'C', value: 'JP' },
      { type: 'O', value: 'Japan Registry Services Co., Ltd.' },
      { type: 'CN', value: 'JPRS OV RSA CA 2024 G1' }
    ]);
    expect(getCommonName(dn)).toBe('JPRS OV RSA CA 2024 G1');
    expect(getOrganization(dn)).toBe('Japan Registry Services Co., Ltd.');
  });

  it('parses the comma-separated form', () => {
    const dn = 'C=JP, O=SECOM Trust Systems Co., Ltd., CN=NII Open Domain CA - G8 RSA';
    // Commas in O would have to be escaped in a real DN; this form is only
    // accepted for simple values.
    expect(getCommonName('C=JP, O=SECOM Trust Systems, CN=NII Open Domain CA - G8 RSA')).toBe(
      'NII Open Domain CA - G8 RSA'
    );
    expect(getCommonName(dn)).toBe('NII Open Domain CA - G8 RSA');
  });

  it('decodes common and UTF-8 escapes', () => {
    expect(decodeDnValue('Co.\\, Ltd.')).toBe('Co., Ltd.');
    expect(decodeDnValue('Caf\\C3\\A9')).toBe('Café');
    expect(decodeDnValue('A\\\\B')).toBe('A\\B');
  });

  it('normalizes names for comparison', () => {
    expect(normalizeName('  NII   Open Domain CA - G8 RSA  ')).toBe(
      'nii open domain ca - g8 rsa'
    );
    expect(normalizeName('ＥＸＡＭＰＬＥ')).toBe('example');
  });

  it('returns null when an attribute is absent', () => {
    expect(getCommonName('C=JP\nO=Example')).toBeNull();
    expect(getOrganization('C=JP\nCN=Example')).toBeNull();
  });
});
