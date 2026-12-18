import { describe, expect, it } from 'vitest';
import {
  AFFECTED_CAS,
  AFFECTED_CAS_BY_NAME,
  classifyCertificate,
  findAffectedCa,
  JPRS_MARGIN_NOTE,
  JPRS_NOTICE_CUTOFF_UTC,
  REVOCATION_SCHEDULES,
  SMIME_REMEDIATION_UTC,
  TLS_REMEDIATION_UTC,
  VERDICT_LABELS
} from '../shared/incident';

function issuerFor(cn: string): string {
  return `C=JP\nO=Test Organization\nCN=${cn}`;
}

describe('affected CA catalogue', () => {
  it('contains all 15 CAs from Bugzilla 2096366', () => {
    expect(AFFECTED_CAS).toHaveLength(15);
    expect(AFFECTED_CAS.filter((ca) => ca.certificateType === 'TLS')).toHaveLength(13);
    expect(AFFECTED_CAS.filter((ca) => ca.certificateType === 'S/MIME')).toHaveLength(2);
    expect(AFFECTED_CAS_BY_NAME.size).toBe(15);
  });

  it('normalizes CA names when looking them up', () => {
    expect(findAffectedCa('  nii open domain ca - g7 ecc ')).toMatchObject({
      cn: 'NII Open Domain CA - G7 ECC',
      brand: 'NII'
    });
    expect(findAffectedCa('Unknown CA')).toBeNull();
    expect(findAffectedCa('')).toBeNull();
  });

  it('extends the JPRS cutoff to the date in the JPRS notice', () => {
    const jprsCas = AFFECTED_CAS.filter((ca) => ca.brand === 'JPRS');
    expect(jprsCas).toHaveLength(6);
    for (const ca of jprsCas) {
      expect(ca.cutoffUtc).toBe(JPRS_NOTICE_CUTOFF_UTC);
    }
  });
});

describe('revocation schedules', () => {
  it('reflects the JPRS schedule revised on 2026-12-18', () => {
    const jprs = REVOCATION_SCHEDULES.JPRS;
    expect(jprs.recommendedByLabel).toBe('2026年12月19日（土）');
    expect(jprs.displayLabel).toBe('2026年12月19日（土）〜2026年12月26日（土）');
    expect(jprs.entries.map((entry) => entry.dateLabel)).toEqual([
      '2026年12月19日（土）',
      '2026年12月22日（火）',
      '2026年12月26日（土）'
    ]);
  });

  it('keeps the SECOM public date at 2026-12-19 and notes the extension to 2026-12-26', () => {
    expect(REVOCATION_SCHEDULES.SECOM.displayLabel).toContain('2026年12月19日（土）');
    expect(REVOCATION_SCHEDULES.SECOM.entries.map((entry) => entry.dateLabel)).toEqual([
      '2026年12月19日（土）',
      '2026年12月26日（土）'
    ]);
  });

  it('keeps the NII UPKI date at 2026-12-19 as of 2026-12-17', () => {
    expect(REVOCATION_SCHEDULES.NII.displayLabel).toBe('2026年12月19日（土）');
  });
});

describe('classifyCertificate', () => {
  it.each(AFFECTED_CAS)('flags $cn before its cutoff', (ca) => {
    const cutoff = Date.parse(ca.cutoffUtc);
    const result = classifyCertificate({
      issuer: issuerFor(ca.cn),
      notBefore: new Date(cutoff - 1)
    });

    expect(result.verdict).toBe('reissue-required');
    expect(result.reason).toBe('affected-ca-before-cutoff');
    expect(result.matchedCa?.cn).toBe(ca.cn);
    expect(VERDICT_LABELS[result.verdict]).toBe('再発行が必要');
  });

  it.each(AFFECTED_CAS)('does not flag $cn exactly at its cutoff', (ca) => {
    const result = classifyCertificate({
      issuer: issuerFor(ca.cn),
      notBefore: new Date(ca.cutoffUtc)
    });

    expect(result.verdict).toBe('no-issue');
    expect(result.reason).toBe('affected-ca-after-cutoff');
    expect(result.matchedCa?.cn).toBe(ca.cn);
    expect(result.notes).toEqual([]);
    expect(VERDICT_LABELS[result.verdict]).toBe('問題なし');
  });

  it('does not flag a certificate from an unaffected CA', () => {
    const result = classifyCertificate({
      issuer: 'C=JP\nO=Example CA\nCN=Example Issuing CA',
      notBefore: new Date('2026-01-01T00:00:00Z')
    });

    expect(result.verdict).toBe('no-issue');
    expect(result.reason).toBe('issuer-not-affected');
    expect(result.matchedCa).toBeNull();
    expect(result.notes).toEqual([]);
  });

  it('parses escaped commas in the issuer distinguished name', () => {
    const result = classifyCertificate({
      issuer:
        'C=JP\nO=Japan Registry Services Co.\\, Ltd.\nCN=JPRS OV RSA CA 2024 G1',
      notBefore: new Date('2026-11-01T00:00:00Z')
    });

    expect(result.verdict).toBe('reissue-required');
    expect(result.matchedCa?.brand).toBe('JPRS');
  });

  it('adds the JPRS margin note between the Bugzilla and JPRS cutoffs', () => {
    const result = classifyCertificate({
      issuer: issuerFor('JPRS OV RSA CA 2024 G1'),
      notBefore: new Date('2026-11-05T12:00:00Z')
    });

    expect(result.verdict).toBe('reissue-required');
    expect(result.notes).toContain(JPRS_MARGIN_NOTE);
  });

  it('adds the revised JPRS revocation schedule note to affected JPRS certificates', () => {
    const result = classifyCertificate({
      issuer: issuerFor('JPRS OV RSA CA 2024 G1'),
      notBefore: new Date('2026-11-05T10:00:00Z')
    });

    expect(result.verdict).toBe('reissue-required');
    expect(
      result.notes.some((note) => note.includes('2026年12月18日付で失効スケジュールを変更'))
    ).toBe(true);
  });

  it('adds the SECOM extension note to affected SECOM certificates', () => {
    const result = classifyCertificate({
      issuer: issuerFor('SECOM Passport for Web OV RSA CA 2024'),
      notBefore: new Date('2026-11-05T10:00:00Z')
    });

    expect(result.verdict).toBe('reissue-required');
    expect(
      result.notes.some((note) => note.includes('2026年12月26日（土）までに失効'))
    ).toBe(true);
  });

  it('does not add revocation schedule notes to affected NII certificates', () => {
    const result = classifyCertificate({
      issuer: issuerFor('NII Open Domain CA - G8 RSA'),
      notBefore: new Date('2026-11-05T10:00:00Z')
    });

    expect(result.verdict).toBe('reissue-required');
    expect(result.notes).toEqual([]);
  });

  it('does not add the JPRS margin note before the Bugzilla cutoff', () => {
    const result = classifyCertificate({
      issuer: issuerFor('JPRS OV RSA CA 2024 G1'),
      notBefore: new Date('2026-11-05T10:00:00Z')
    });

    expect(result.verdict).toBe('reissue-required');
    expect(result.notes).not.toContain(JPRS_MARGIN_NOTE);
  });

  it('treats the JPRS notice cutoff as exclusive', () => {
    const result = classifyCertificate({
      issuer: issuerFor('JPRS OV RSA CA 2024 G1'),
      notBefore: new Date(JPRS_NOTICE_CUTOFF_UTC)
    });

    expect(result.verdict).toBe('no-issue');
    expect(result.reason).toBe('affected-ca-after-cutoff');
  });

  it('uses the S/MIME cutoff and adds an S/MIME note', () => {
    const before = classifyCertificate({
      issuer: issuerFor('SECOM Passport for PublicID SMIME RSA CA 2024'),
      notBefore: new Date(Date.parse(SMIME_REMEDIATION_UTC) - 1)
    });
    const at = classifyCertificate({
      issuer: issuerFor('SECOM Passport for PublicID SMIME RSA CA 2024'),
      notBefore: new Date(SMIME_REMEDIATION_UTC)
    });

    expect(before.verdict).toBe('reissue-required');
    expect(before.notes.some((note) => note.includes('S/MIME'))).toBe(true);
    expect(at.verdict).toBe('no-issue');
  });

  it('uses the TLS remediation cutoff for SECOM and NII CAs', () => {
    for (const cn of [
      'SECOM Passport for Web SR 3.0 CA',
      'SECOM Passport for Web OV RSA CA 2024',
      'NII Open Domain CA - G7 RSA',
      'NII Open Domain CA - G8 ECC'
    ]) {
      const before = classifyCertificate({
        issuer: issuerFor(cn),
        notBefore: new Date(Date.parse(TLS_REMEDIATION_UTC) - 1)
      });
      const at = classifyCertificate({
        issuer: issuerFor(cn),
        notBefore: new Date(TLS_REMEDIATION_UTC)
      });
      expect(before.verdict).toBe('reissue-required');
      expect(at.verdict).toBe('no-issue');
    }
  });

  it('throws for an invalid notBefore date', () => {
    expect(() =>
      classifyCertificate({
        issuer: issuerFor('NII Open Domain CA - G7 RSA'),
        notBefore: new Date(Number.NaN)
      })
    ).toThrow(RangeError);
  });
});
