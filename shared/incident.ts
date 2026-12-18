import { getCommonName, normalizeName } from './dn';

export type CaBrand = 'SECOM' | 'JPRS' | 'NII';
export type CertificateType = 'TLS' | 'S/MIME';

export interface AffectedCa {
  cn: string;
  brand: CaBrand;
  certificateType: CertificateType;
  /** Certificates with notBefore strictly earlier than this instant are affected. */
  cutoffUtc: string;
  cutoffJstLabel: string;
  noticeUrl: string;
  notes?: readonly string[];
}

export const TLS_REMEDIATION_UTC = '2026-11-05T10:57:00.000Z';
export const SMIME_REMEDIATION_UTC = '2026-11-05T13:00:00.000Z';
export const JPRS_NOTICE_CUTOFF_UTC = '2026-11-05T14:00:00.000Z';

export const INCIDENT_DEADLINE_LABEL = '2026年12月19日（土）';
export const INCIDENT_DEADLINE_SUMMARY_LABEL =
  '2026年12月19日（土）（JPRSは一部2026年12月22日（火）・26日（土））';
export const INCIDENT_UPDATED_LABEL = '2026年12月19日';

/** Revocation date for affected certificates, grouped by issuing brand. */
export interface RevocationScheduleEntry {
  dateLabel: string;
  condition: string;
}

export interface RevocationSchedule {
  /** Short summary of all revocation dates for the brand. */
  displayLabel: string;
  /** Earlier of the revocation dates; the date to aim for when replacing. */
  recommendedByLabel: string;
  entries: readonly RevocationScheduleEntry[];
  /** Extra guidance shown with an affected certificate's result. */
  notes: readonly string[];
}

/**
 * Revocation schedules published by each issuing brand.
 *
 * JPRS revised its schedule on 2026-12-18. SECOM's public TLS notice still
 * says 2026-12-19, but its Mozilla incident report (bug 2104473) allows
 * certificates used in essential services to be revoked by 2026-12-26.
 * NII UPKI's notice as of 2026-12-17 still says 2026-12-19.
 */
export const REVOCATION_SCHEDULES: Record<CaBrand, RevocationSchedule> = {
  JPRS: {
    displayLabel: '2026年12月19日（土）〜2026年12月26日（土）',
    recommendedByLabel: INCIDENT_DEADLINE_LABEL,
    entries: [
      {
        dateLabel: '2026年12月19日（土）',
        condition:
          'ACME対応版で発行されたすべての失効対象証明書、および従来版で再発行・更新発行により新しい証明書の発行が完了している失効対象証明書'
      },
      {
        dateLabel: '2026年12月22日（火）',
        condition:
          '12月19日に失効対象とならなかった証明書のうち、人命・重要インフラ等への重大な影響があることを確認できなかった証明書'
      },
      {
        dateLabel: '2026年12月26日（土）',
        condition: '人命・重要インフラ等への重大な影響があることを確認できた証明書'
      }
    ],
    notes: [
      'JPRSは2026年12月18日付で失効スケジュールを変更しました。このチェッカーはサーバーが提示した証明書から発行版（ACME対応版・従来版）や利用状況を判別できないため、最も早い2026年12月19日（土）までの再発行・入れ替えを推奨します。'
    ]
  },
  SECOM: {
    displayLabel: '2026年12月19日（土）（一部は2026年12月26日（土）まで延期）',
    recommendedByLabel: INCIDENT_DEADLINE_LABEL,
    entries: [
      {
        dateLabel: '2026年12月19日（土）',
        condition: '公開告知に基づく対象証明書の一括失効'
      },
      {
        dateLabel: '2026年12月26日（土）',
        condition:
          '人命・重要インフラ等に該当すると申し出があり、一括失効から除外された証明書（Mozilla Bugzilla 2104473）'
      }
    ],
    notes: [
      'SECOMの公開告知は2026年12月19日（土）です。Mozilla Bugzilla 2104473の2026年12月18日更新では、人命・重要インフラ等に該当すると申し出があった対象証明書を一括失効から除外し、2026年12月26日（土）までに失効させるとされています。'
    ]
  },
  NII: {
    displayLabel: '2026年12月19日（土）',
    recommendedByLabel: INCIDENT_DEADLINE_LABEL,
    entries: [
      {
        dateLabel: '2026年12月19日（土）',
        condition:
          '対象のサーバー証明書・S/MIME証明書を順次失効（2026年12月17日時点で猶予が決まった証明書はなし）'
      }
    ],
    notes: []
  }
};

export const INCIDENT_SOURCES = [
  {
    label: 'Mozilla Bugzilla 2096366',
    url: 'https://bugzilla.mozilla.org/show_bug.cgi?id=2096366'
  },
  {
    label: 'Mozilla Bugzilla 2104473（SECOMの遅延失効報告・2026-12-18更新）',
    url: 'https://bugzilla.mozilla.org/show_bug.cgi?id=2104473'
  },
  {
    label: 'セコムトラストシステムズ 告知（2026.12.12）',
    url: 'https://www.secomtrust.net/topics/2026/901277bb7b46884c55d60beaa938d94934c55b5a/'
  },
  {
    label: 'NII UPKI電子証明書発行サービス 告知（2026-12-12）',
    url: 'https://certs.nii.ac.jp/news/20261212'
  },
  {
    label: 'NII UPKI電子証明書発行サービス 告知（2026-12-17）',
    url: 'https://certs.nii.ac.jp/news/20261217'
  },
  {
    label: 'JPRS サーバー証明書失効対応のご案内（2026-12-13、2026-12-18更新）',
    url: 'https://jprs.jp/pubcert/info/notice/20261213-certificate-reissue.html'
  }
] as const;

export const JPRS_MARGIN_NOTE =
  'JPRSの告知では2026年11月5日23:00 JSTより前が対象です。SECOMのBugzillaではTLS環境の是正完了が19:57 JSTとされていますが、安全側に倒してJPRSの告知に合わせて再発行対象と判定しています。';

const SMIME_NOTE = 'S/MIME証明書用の区分です。TLSサーバー証明書には通常使用されません。';

const SECOM_WEB_NOTICE =
  'https://www.secomtrust.net/topics/2026/901277bb7b46884c55d60beaa938d94934c55b5a/';
const JPRS_NOTICE = 'https://jprs.jp/pubcert/info/notice/20261213-certificate-reissue.html';
const NII_NOTICE = 'https://certs.nii.ac.jp/news/20261212';

const TLS_CUTOFF_LABEL = '2026年11月5日 19:57 JST';
const JPRS_CUTOFF_LABEL = '2026年11月5日 23:00 JST';
const SMIME_CUTOFF_LABEL = '2026年11月5日 22:00 JST';

/**
 * Issuing CAs listed in Bugzilla 2096366.
 *
 * Cutoff dates follow each operator's public notice. JPRS's notice uses
 * 23:00 JST rather than the 19:57 JST TLS remediation time in Bugzilla.
 */
export const AFFECTED_CAS: readonly AffectedCa[] = [
  {
    cn: 'JPRS Organization Validation Authority - G4',
    brand: 'JPRS',
    certificateType: 'TLS',
    cutoffUtc: JPRS_NOTICE_CUTOFF_UTC,
    cutoffJstLabel: JPRS_CUTOFF_LABEL,
    noticeUrl: JPRS_NOTICE
  },
  {
    cn: 'JPRS Domain Validation Authority - G4',
    brand: 'JPRS',
    certificateType: 'TLS',
    cutoffUtc: JPRS_NOTICE_CUTOFF_UTC,
    cutoffJstLabel: JPRS_CUTOFF_LABEL,
    noticeUrl: JPRS_NOTICE
  },
  {
    cn: 'JPRS OV RSA CA 2024 G1',
    brand: 'JPRS',
    certificateType: 'TLS',
    cutoffUtc: JPRS_NOTICE_CUTOFF_UTC,
    cutoffJstLabel: JPRS_CUTOFF_LABEL,
    noticeUrl: JPRS_NOTICE
  },
  {
    cn: 'JPRS OV ECC CA 2024 G1',
    brand: 'JPRS',
    certificateType: 'TLS',
    cutoffUtc: JPRS_NOTICE_CUTOFF_UTC,
    cutoffJstLabel: JPRS_CUTOFF_LABEL,
    noticeUrl: JPRS_NOTICE
  },
  {
    cn: 'JPRS DV RSA CA 2024 G1',
    brand: 'JPRS',
    certificateType: 'TLS',
    cutoffUtc: JPRS_NOTICE_CUTOFF_UTC,
    cutoffJstLabel: JPRS_CUTOFF_LABEL,
    noticeUrl: JPRS_NOTICE
  },
  {
    cn: 'JPRS DV ECC CA 2024 G1',
    brand: 'JPRS',
    certificateType: 'TLS',
    cutoffUtc: JPRS_NOTICE_CUTOFF_UTC,
    cutoffJstLabel: JPRS_CUTOFF_LABEL,
    noticeUrl: JPRS_NOTICE
  },
  {
    cn: 'SECOM Passport for Web SR 3.0 CA',
    brand: 'SECOM',
    certificateType: 'TLS',
    cutoffUtc: TLS_REMEDIATION_UTC,
    cutoffJstLabel: TLS_CUTOFF_LABEL,
    noticeUrl: SECOM_WEB_NOTICE
  },
  {
    cn: 'SECOM Passport for Web OV RSA CA 2024',
    brand: 'SECOM',
    certificateType: 'TLS',
    cutoffUtc: TLS_REMEDIATION_UTC,
    cutoffJstLabel: TLS_CUTOFF_LABEL,
    noticeUrl: SECOM_WEB_NOTICE
  },
  {
    cn: 'SECOM Passport for Web OV ECC CA 2024',
    brand: 'SECOM',
    certificateType: 'TLS',
    cutoffUtc: TLS_REMEDIATION_UTC,
    cutoffJstLabel: TLS_CUTOFF_LABEL,
    noticeUrl: SECOM_WEB_NOTICE
  },
  {
    cn: 'NII Open Domain CA - G8 RSA',
    brand: 'NII',
    certificateType: 'TLS',
    cutoffUtc: TLS_REMEDIATION_UTC,
    cutoffJstLabel: TLS_CUTOFF_LABEL,
    noticeUrl: NII_NOTICE
  },
  {
    cn: 'NII Open Domain CA - G8 ECC',
    brand: 'NII',
    certificateType: 'TLS',
    cutoffUtc: TLS_REMEDIATION_UTC,
    cutoffJstLabel: TLS_CUTOFF_LABEL,
    noticeUrl: NII_NOTICE
  },
  {
    cn: 'NII Open Domain CA - G7 RSA',
    brand: 'NII',
    certificateType: 'TLS',
    cutoffUtc: TLS_REMEDIATION_UTC,
    cutoffJstLabel: TLS_CUTOFF_LABEL,
    noticeUrl: NII_NOTICE
  },
  {
    cn: 'NII Open Domain CA - G7 ECC',
    brand: 'NII',
    certificateType: 'TLS',
    cutoffUtc: TLS_REMEDIATION_UTC,
    cutoffJstLabel: TLS_CUTOFF_LABEL,
    noticeUrl: NII_NOTICE
  },
  {
    cn: 'SECOM Passport for PublicID SMIME RSA CA 2023',
    brand: 'SECOM',
    certificateType: 'S/MIME',
    cutoffUtc: SMIME_REMEDIATION_UTC,
    cutoffJstLabel: SMIME_CUTOFF_LABEL,
    noticeUrl: NII_NOTICE,
    notes: [SMIME_NOTE]
  },
  {
    cn: 'SECOM Passport for PublicID SMIME RSA CA 2024',
    brand: 'SECOM',
    certificateType: 'S/MIME',
    cutoffUtc: SMIME_REMEDIATION_UTC,
    cutoffJstLabel: SMIME_CUTOFF_LABEL,
    noticeUrl: NII_NOTICE,
    notes: [SMIME_NOTE]
  }
] as const;

export const AFFECTED_CAS_BY_NAME = new Map<string, AffectedCa>(
  AFFECTED_CAS.map((ca) => [normalizeName(ca.cn), ca])
);

export type Verdict = 'reissue-required' | 'no-issue';
export type VerdictReason =
  | 'affected-ca-before-cutoff'
  | 'affected-ca-after-cutoff'
  | 'issuer-not-affected';

export const VERDICT_LABELS: Record<Verdict, string> = {
  'reissue-required': '再発行が必要',
  'no-issue': '問題なし'
};

export interface Classification {
  verdict: Verdict;
  reason: VerdictReason;
  matchedCa: AffectedCa | null;
  notes: string[];
}

export function findAffectedCa(issuerCn: string): AffectedCa | null {
  const normalized = normalizeName(issuerCn);
  if (!normalized) {
    return null;
  }
  return AFFECTED_CAS_BY_NAME.get(normalized) ?? null;
}

export function classifyCertificate(input: {
  issuer: string;
  notBefore: Date;
}): Classification {
  const issuerCn = getCommonName(input.issuer);
  const matchedCa = issuerCn ? findAffectedCa(issuerCn) : null;
  const notBeforeMs = input.notBefore.getTime();
  if (!Number.isFinite(notBeforeMs)) {
    throw new RangeError('Certificate notBefore is not a valid date.');
  }

  if (!matchedCa) {
    return {
      verdict: 'no-issue',
      reason: 'issuer-not-affected',
      matchedCa: null,
      notes: []
    };
  }

  const cutoffMs = Date.parse(matchedCa.cutoffUtc);
  if (notBeforeMs < cutoffMs) {
    const notes = [...(matchedCa.notes ?? [])];
    if (
      matchedCa.brand === 'JPRS' &&
      matchedCa.certificateType === 'TLS' &&
      notBeforeMs >= Date.parse(TLS_REMEDIATION_UTC)
    ) {
      notes.push(JPRS_MARGIN_NOTE);
    }
    notes.push(...REVOCATION_SCHEDULES[matchedCa.brand].notes);
    return {
      verdict: 'reissue-required',
      reason: 'affected-ca-before-cutoff',
      matchedCa,
      notes
    };
  }

  return {
    verdict: 'no-issue',
    reason: 'affected-ca-after-cutoff',
    matchedCa,
    notes: []
  };
}
