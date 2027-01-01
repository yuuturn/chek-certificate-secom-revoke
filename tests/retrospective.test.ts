import { describe, expect, it } from 'vitest';
import report from '../src/data/retrospective.json';

describe('retrospective report dataset invariants', () => {
  it('reconciles official Bugzilla 2104473 final completion numbers', () => {
    const { overview, bugzillaProgress } = report;
    expect(overview.finalTlsUnrevoked).toBe(0);
    expect(overview.finalTlsRevoked + overview.finalTlsExpired).toBe(overview.remediationValidTls);
    const finalStep = bugzillaProgress[bugzillaProgress.length - 1];
    expect(finalStep.tlsUnrevoked).toBe(0);
    expect(finalStep.tlsRevoked).toBe(102062);
    expect(finalStep.tlsExpired).toBe(50858);
  });

  it('covers all 13 TLS intermediate CAs and sums to 57,101 CT-matched certs and 26,716 precerts', () => {
    expect(report.caCatalog).toHaveLength(13);
    const totalCt = report.caCatalog.reduce((acc, ca) => acc + ca.ctMatched, 0);
    const totalPrecert = report.caCatalog.reduce((acc, ca) => acc + ca.unpairedPrecerts, 0);
    expect(totalCt).toBe(57101);
    expect(totalPrecert).toBe(26716);

    for (const ca of report.caCatalog) {
      const sectorSum = Object.values(ca.sectors).reduce((a, b) => a + b, 0);
      expect(sectorSum).toBe(ca.ctMatched);
    }
  });

  it('reconciles sector matrix totals across brands', () => {
    expect(report.sectorMatrix).toHaveLength(10);
    const totalBySector = report.sectorMatrix.reduce((acc, s) => acc + s.ctTotal, 0);
    expect(totalBySector).toBe(57101);
    for (const sec of report.sectorMatrix) {
      expect(sec.byBrand.JPRS + sec.byBrand.SECOM + sec.byBrand.NII).toBe(sec.ctTotal);
    }
  });

  it('contains all 56 CRL snapshots with consistent cumulative deltas', () => {
    expect(report.crlSeries).toHaveLength(56);
    const first = report.crlSeries[0];
    const last = report.crlSeries[report.crlSeries.length - 1];
    expect(first.total).toBe(93617);
    expect(last.total).toBe(103997);
    expect(first.total + last.cumAdded - last.cumRemoved).toBe(last.total);
  });

  it('reconciles stratified post-revocation TLS survey counts across CAs, sectors, and expiry months', () => {
    const { overview, caCatalog, sectorMatrix, externalDestinations, expiryHorizon, probeArchetypes } = report;
    expect(overview.surveySampledFqdns).toBe(1572);
    expect(overview.surveyExpiredAtSurvey).toBe(1);
    expect(overview.surveyActiveTls + overview.surveyUnreachable + overview.surveyExcludedMismatch + overview.surveyExpiredAtSurvey).toBe(1572);

    const rc = overview.surveyRawCounts;
    expect(overview.surveyActiveTls).toBe(1054);
    expect(overview.replacedTotal).toBe(1029);
    expect(rc.otherExternalCa).toBe(154);
    const activeSum = rc.sameCa + rc.sameBrandNewCa + rc.secomTempGlobalSign + rc.otherExternalCa + rc.stillRevoked;
    expect(activeSum).toBe(overview.surveyActiveTls);

    const caSampleSum = caCatalog.reduce((acc, ca) => acc + ca.survey.sampled, 0);
    const caActiveSum = caCatalog.reduce((acc, ca) => acc + ca.survey.activeTls, 0);
    const caExpiredSum = caCatalog.reduce((acc, ca) => acc + ca.survey.expiredAtSurvey, 0);
    expect(caSampleSum).toBe(1572);
    expect(caActiveSum).toBe(overview.surveyActiveTls);
    expect(caExpiredSum).toBe(overview.surveyExpiredAtSurvey);

    const secActiveSum = sectorMatrix.reduce((acc, s) => acc + s.survey.activeTls, 0);
    const secExpiredSum = sectorMatrix.reduce((acc, s) => acc + s.survey.expiredAtSurvey, 0);
    expect(secActiveSum).toBe(overview.surveyActiveTls);
    expect(secExpiredSum).toBe(overview.surveyExpiredAtSurvey);

    const extTotal = externalDestinations.reduce((acc, d) => acc + d.count, 0);
    expect(extTotal).toBe(rc.secomTempGlobalSign + rc.otherExternalCa);

    const expirySum = expiryHorizon.reduce((acc, m) => acc + m.total, 0);
    expect(expirySum).toBe(overview.replacedTotal);
    expect(overview.replacedTotal + rc.stillRevoked).toBe(overview.surveyActiveTls);

    const probeSum = probeArchetypes.reduce((acc, p) => acc + p.count, 0);
    expect(probeSum).toBe(17);
  });
});
