import { useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Callout,
  Card,
  Code,
  Container,
  Flex,
  Grid,
  Heading,
  Link,
  SegmentedControl,
  Separator,
  Table,
  Tabs,
  Text,
  Theme
} from '@radix-ui/themes';
import {
  CheckCircledIcon,
  ExternalLinkIcon,
  InfoCircledIcon,
  LockClosedIcon,
  MagnifyingGlassIcon
} from '@radix-ui/react-icons';
import '@radix-ui/themes/styles.css';
import type { CaBrand } from '../../shared/incident';
import rawReport from '../data/retrospective.json';
import { CrlSeriesChart, ExpiryHorizonChart } from './ReportCharts';

const REPOSITORY_URL = "https://github.com/yuuturn/chek-certificate-secom-revoke";

const SECTOR_COLUMNS = [
  { key: "ac.jp", short: "ac.jp", sub: "大学・研究" },
  { key: "go.jp", short: "go.jp", sub: "政府機関" },
  { key: "lg.jp", short: "lg.jp等", sub: "自治体" },
  { key: "ed.jp", short: "ed.jp", sub: "教育" },
  { key: "co.jp", short: "co.jp", sub: "企業" },
  { key: "or.jp", short: "or.jp", sub: "公益法人" },
  { key: "ne/gr/ad.jp", short: "ne/gr/ad", sub: "NW・団体" },
  { key: "jp", short: "汎用.jp", sub: "一般JP" },
  { key: "com", short: ".com", sub: "商用" },
  { key: "other", short: "他TLD", sub: ".net/.org等" }
] as const;

type SectorKey = (typeof SECTOR_COLUMNS)[number]["key"];
type BrandFilter = "ALL" | CaBrand;

const REPORT_SOURCES = [
  {
    label: "Mozilla Bugzilla 2096366（原因・影響範囲・改訂Full Incident Report）",
    url: "https://bugzilla.mozilla.org/show_bug.cgi?id=2096366"
  },
  {
    label: "Mozilla Bugzilla 2104473（遅延失効レポート・進捗推移・2026-12-26完了報告）",
    url: "https://bugzilla.mozilla.org/show_bug.cgi?id=2104473"
  },
  {
    label: "JPRS サーバー証明書失効対応のご案内（2026-12-13公開、12-22完了更新）",
    url: "https://jprs.jp/pubcert/info/notice/20261213-certificate-reissue.html"
  },
  {
    label: "NII UPKI 証明書の失効の実施結果と延期分の失効日（2026-12-21）",
    url: "https://certs.nii.ac.jp/news/20261221"
  },
  {
    label: "NII UPKI 電子証明書発行サービス 失効完了のお知らせ（2026-12-28）",
    url: "https://certs.nii.ac.jp/news/20261228"
  },
  {
    label: "セコムトラストシステムズ SSL/TLSサーバー証明書の一部におけるシリアル番号生成の不備と失効・切り替えのお願い（2026-12-12）",
    url: "https://www.secomtrust.net/topics/2026/901277bb7b46884c55d60beaa938d94934c55b5a/"
  }
] as const;

function brandColor(brand: string): "red" | "blue" | "teal" {
  switch (brand) {
    case "SECOM":
      return "red";
    case "JPRS":
      return "blue";
    default:
      return "teal";
  }
}

function fmt(n: number): string {
  return n.toLocaleString("ja-JP");
}

function pct(part: number, whole: number, digits = 1): string {
  if (whole <= 0) return "0.0%";
  return `${((part / whole) * 100).toFixed(digits)}%`;
}

function heatBg(ratio: number, brand: string): string | undefined {
  if (ratio <= 0.02) return undefined;
  const alpha = Math.min(0.28, 0.05 + ratio * 0.28).toFixed(2);
  if (brand === "SECOM") return `rgba(220, 38, 38, ${alpha})`;
  if (brand === "JPRS") return `rgba(37, 99, 235, ${alpha})`;
  return `rgba(15, 118, 110, ${alpha})`;
}

export default function RetrospectiveReport() {
  const [brandFilter, setBrandFilter] = useState<BrandFilter>("ALL");
  const [matrixMode, setMatrixMode] = useState<"count" | "pct">("count");

  const { overview, bugzillaProgress, dailyObservedRevocations, caCatalog, sectorMatrix, crlSeries, externalDestinations, expiryHorizon, probeArchetypes } = rawReport;

  const filteredCas = caCatalog.filter(
    (ca) => brandFilter === "ALL" || ca.brand === brandFilter
  );

  const activeCasForSurvey = caCatalog.filter((ca) => ca.survey.sampled > 0);

  const rawTotalActive = overview.surveyActiveTls;
  const rawCounts = overview.surveyRawCounts;
  const externalMigrationTotal = rawCounts.secomTempGlobalSign + rawCounts.otherExternalCa;

  return (
    <Theme asChild appearance="light" accentColor="teal" grayColor="slate" radius="none">
      <div className="site-shell">
        <header className="site-header">
          <Container size="3" px={{ initial: "4", sm: "5" }}>
            <Flex align="center" justify="between" gap="4" className="header-inner">
              <Flex align="center" gap="2">
                <span className="brand-mark" aria-hidden="true">
                  <LockClosedIcon width={18} height={18} />
                </span>
                <Box>
                  <Text as="p" className="brand-name">
                    SECOM(セコムパスポート・JPRS・NII UPKI)証明書 事後分析レポート
                  </Text>
                  <Text as="p" size="1" color="gray" className="brand-sub">
                    非公式・公開情報 / CT・CRL・OCSP・事後TLS実測ベース
                  </Text>
                </Box>
              </Flex>
              <div className="header-nav">
                <Link href="/" size="2" weight="bold" className="header-link">
                  ← チェッカー
                </Link>
                <Link href="#part-matrix" color="gray" size="2" className="header-link header-nav-jump">
                  CA×分野
                </Link>
                <Link href="#part-revocation" color="gray" size="2" className="header-link header-nav-jump">
                  失効波形
                </Link>
                <Link href="#part-migration" color="gray" size="2" className="header-link header-nav-jump">
                  更新・移行
                </Link>
                <Link href="#part-seminar" color="gray" size="2" className="header-link header-nav-jump">
                  20分発表構成
                </Link>
                <Link
                  href={REPOSITORY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  color="gray"
                  size="2"
                  className="header-link"
                >
                  GitHub
                  <ExternalLinkIcon width={12} height={12} aria-hidden="true" />
                </Link>
              </div>
            </Flex>
          </Container>
        </header>

        <main>
          <Container size="3" px={{ initial: "4", sm: "5" }} className="layout-main">
            <section className="hero">
              <Heading as="h1" size={{ initial: "8", sm: "9" }} className="hero-title">
                <span className="hero-kicker">非公式・インシデント事後分析（Bugzilla 2096366 / 2104473）</span>
                <span style={{ display: "block" }}>SECOM証明書一括失効</span>
                <span style={{ display: "block" }}>事後分析レポート</span>
              </Heading>
              <Text as="p" size="4" className="hero-lead">
                シリアル番号生成不備に伴う対象サーバー証明書の失効完了（2026年12月26日）を受け、どの中間CAにどの分野のドメインが集中していたか、3段階の失効がどう執行されたか、利用組織がそのまま更新したか他社CAへ移行したかを公開データと実測観測から整理しました。
              </Text>
            </section>

            <Callout.Root color="teal" variant="soft" size="2" role="note" className="deadline-callout">
              <Callout.Icon>
                <CheckCircledIcon width={16} height={16} aria-hidden="true" />
              </Callout.Icon>
              <Callout.Text>
                <Text weight="bold">
                  認証局側の失効処理は {overview.finalCompletedAtJst} に全件完了しました（CRL/OCSP上の未失効 0件）。
                </Text>
                <Text as="p" size="2">
                  ただしWebサーバー側で旧証明書が未差し替えのまま残っているサイトが現在も全体の 2.4%（go.jpでは 11.3%）確認されています。個別FQDNのリアルタイム確認は{" "}
                  <Link href="/" weight="bold">
                    トップページの再発行チェッカー（/）
                  </Link>
                  {" "}から実行できます。
                </Text>
              </Callout.Text>
            </Callout.Root>

            <nav className="toc-nav" aria-label="レポート内ナビゲーション">
              <a className="toc-chip" href="#part-background">
                <span className="toc-chip-num">導入</span>原因と経緯
              </a>
              <a className="toc-chip" href="#part-matrix">
                <span className="toc-chip-num">1</span>中間CA × ドメイン分野
              </a>
              <a className="toc-chip" href="#part-revocation">
                <span className="toc-chip-num">2</span>中間CA別の失効推移（CRL/OCSP）
              </a>
              <a className="toc-chip" href="#part-migration">
                <span className="toc-chip-num">3</span>更新 vs 他社CA移行・OV→DV変化
              </a>
              <a className="toc-chip" href="#part-seminar">
                <span className="toc-chip-num">発表</span>20分セミナー構成案・教訓
              </a>
              <a className="toc-chip" href="/">
                <span className="toc-chip-num">確認</span>チェッカー（トップへ）
              </a>
            </nav>

            {/* Executive Summary Card */}
            <Card size="4" className="checker-card">
              <Box mb="4">
                <Heading as="h2" size="5">
                  エグゼクティブサマリ（全体像と主要指標）
                </Heading>
                <Text as="p" size="2" color="gray" mt="1">
                  Bugzilla公式報告（母数152,920件）、公開CT照合（一致57,101件＋未ペアprecert 26,716件）、56回のCRL/OCSP定点観測、および有効期限内FQDN 1,572件の層化TLS実測調査（2027-01-02実施）の統合結果です。
                </Text>
              </Box>

              <div className="kpi-grid">
                <div className="kpi-box">
                  <p className="kpi-label">是正時点で有効だった対象TLS証明書</p>
                  <p className="kpi-value">
                    {fmt(overview.remediationValidTls)}
                    <span className="kpi-unit">件</span>
                  </p>
                  <p className="kpi-sub">
                    失効済 {fmt(overview.finalTlsRevoked)}件 ＋ 自然満了 {fmt(overview.finalTlsExpired)}件（通算影響 {fmt(overview.cumulativeAffectedAllTime)}件）
                  </p>
                </div>
                <div className="kpi-box kpi-box--blue">
                  <p className="kpi-label">公開CT照合で特定したユニークCN</p>
                  <p className="kpi-value">
                    {fmt(overview.ctMatchedUniqueCns)}
                    <span className="kpi-unit">件</span>
                  </p>
                  <p className="kpi-sub">
                    TLS.txt一致 {fmt(overview.ctMatchedFinalCerts)}件（11中間CA）＋ 未ペアprecert候補 {fmt(overview.ctUnpairedPrecerts)}件
                  </p>
                </div>
                <div className="kpi-box">
                  <p className="kpi-label">CRL / OCSP スナップショット観測</p>
                  <p className="kpi-value">
                    {overview.crlSnapshotCount}
                    <span className="kpi-unit">回</span>
                  </p>
                  <p className="kpi-sub">
                    12/19・12/22・12/26の3波を確認。失効理由の {overview.waveSupersededPct}% が superseded
                  </p>
                </div>
                <div className="kpi-box">
                  <p className="kpi-label">同系統での更新・新世代CA移行</p>
                  <p className="kpi-value">
                    {pct(rawCounts.sameCa + rawCounts.sameBrandNewCa, rawTotalActive)}
                    <span className="kpi-unit">（重み付 {(overview.surveyWeightedPct.sameCa + overview.surveyWeightedPct.sameBrandNewCa).toFixed(1)}%）</span>
                  </p>
                  <p className="kpi-sub">
                    有効TLS応答 {fmt(rawTotalActive)}件中：同一CA更新 {rawCounts.sameCa}件（{pct(rawCounts.sameCa, rawTotalActive)}）・同ブランド新世代CA {rawCounts.sameBrandNewCa}件（{pct(rawCounts.sameBrandNewCa, rawTotalActive)}）
                  </p>
                </div>
                <div className="kpi-box kpi-box--amber">
                  <p className="kpi-label">他社CA（別認証局）への移行</p>
                  <p className="kpi-value">
                    {pct(rawCounts.secomTempGlobalSign + rawCounts.otherExternalCa, rawTotalActive)}
                    <span className="kpi-unit">（重み付 {(overview.surveyWeightedPct.secomTempGlobalSign + overview.surveyWeightedPct.otherExternalCa).toFixed(1)}%）</span>
                  </p>
                  <p className="kpi-sub">
                    計 {rawCounts.secomTempGlobalSign + rawCounts.otherExternalCa}件：SECOM公式一時切替 GlobalSign DV {rawCounts.secomTempGlobalSign}件 ＋ Let’s Encrypt {externalDestinations[1].count}件・DigiCert系 {externalDestinations[2].count}件等
                  </p>
                </div>
                <div className="kpi-box kpi-box--red">
                  <p className="kpi-label">失効済み旧証明書の継続提示（残存）</p>
                  <p className="kpi-value">
                    {pct(rawCounts.stillRevoked, rawTotalActive)}
                    <span className="kpi-unit">（{rawCounts.stillRevoked} / {fmt(rawTotalActive)}件）</span>
                  </p>
                  <p className="kpi-sub">
                    12/19失効 {overview.stillRevokedByWave["2026-12-19"]}件・12/22失効 {overview.stillRevokedByWave["2026-12-22"]}件・12/26失効 {overview.stillRevokedByWave["2026-12-26"]}件（全件CRL掲載一致）
                  </p>
                </div>
              </div>

              <Separator size="4" my="4" />

              <Grid columns={{ initial: "1", sm: "3" }} gap="3" className="steps">
                <Card size="2" className="step-card">
                  <Flex align="center" gap="2" mb="2">
                    <span className="step-number">1</span>
                    <Text as="p" className="step-title">
                      3ブランドで明確に分かれた被害分野
                    </Text>
                  </Flex>
                  <Text as="p" className="step-text">
                    NII UPKIは大学・研究機関（ac.jpが89.7%）、SECOM直販は自治体・官公庁と企業OV（lg.jp全体の91.2%・go.jpの56.4%が集中）、JPRSは民間企業・一般商用Web（co.jp / .jp / .comが約9割）と、同じSECOM運用基盤でも中間CAごとに社会インフラ上の役割が完全に分かれていました。
                  </Text>
                </Card>
                <Card size="2" className="step-card">
                  <Flex align="center" gap="2" mb="2">
                    <span className="step-number">2</span>
                    <Text as="p" className="step-title">
                      3段階の失効波と秒単位の整合性
                    </Text>
                  </Flex>
                  <Text as="p" className="step-text">
                    12/19の一括失効（CRL実測87,846件）の後、12/22第2波はJPRS 4局のみ（10,855件）、12/26最終波は重要インフラ等を抱えるSECOM 2局（2,339件）とNII 4局（1,754件）のみで実施されました。CRL実測の件数・完了時刻（13:14:17 JST）はBugzilla報告と秒単位で一致しました。
                  </Text>
                </Card>
                <Card size="2" className="step-card">
                  <Flex align="center" gap="2" mb="2">
                    <span className="step-number">3</span>
                    <Text as="p" className="step-title">
                      移行先の二極化と「2027年7月の山」
                    </Text>
                  </Flex>
                  <Text as="p" className="step-text">
                    JPRS・NIIでは約8〜9割が自ブランドの新世代CA（2024 G1 / G8）へ移行した一方、SECOM直販ではOV再審査の期間制約から公式一時切替先（GlobalSign 6か月DV）へ約6割が退避しました。その結果、自治体・官公庁で大幅なOV→DVシフトが生じ、2027年7月上旬に一時切替証明書の一斉満了が到来します。
                  </Text>
                </Card>
              </Grid>
            </Card>

            {/* Introduction / Background Section */}
            <section className="section section-anchor" id="part-background" aria-labelledby="bg-heading">
              <span className="part-eyebrow">導入（セミナー目安：0:00〜4:00）</span>
              <Heading as="h2" size="5" id="bg-heading" className="section-heading">
                インシデントの技術的原因と「一括失効」決定までの経緯
              </Heading>
              <Text as="p" className="section-lead">
                秘密鍵の漏えいではなく「時刻シードによるシリアル番号の再現可能性」が原因でした。当初の「失効不要」という解釈がMozillaによって却下されたことで、告知から1週間での大規模切り替えが発生しました。
              </Text>

              <Card size="3">
                <Grid columns={{ initial: "1", sm: "2" }} gap="4" mb="4">
                  <Box>
                    <Heading as="h3" size="3" mb="2">
                      技術的根本原因（Java SHA1PRNGのシード不備）
                    </Heading>
                    <ul className="notice-list">
                      <li>
                        発行システムが <Code size="1">Java SHA1PRNG</Code> を使用する際、<strong>CAシステムの起動時刻に由来する値を初回出力前に明示的にシード注入</strong>していたため、OSのエントロピーが混合されず起動時刻の推定だけで出力ストリームが再現可能になっていました。
                      </li>
                      <li>
                        単一の乱数生成器インスタンスが複数の発行CAで共有されており、JPRS・SECOMパスポート・NII UPKIの計15中間CA（TLS 13局＋S/MIME 2局）へ横断的に波及しました（EV用CAは別環境のため対象外、CA鍵ペアもHSM内生成のため影響なし）。
                      </li>
                      <li>
                        2019年の過去インシデント（Bug 1539358）是正時、シリアル番号の<strong>出力ビット長（16バイト＝正整数127bit）のみを確認し、生成器の種類とシード方法をレビューしなかった</strong>ため、2018年3月〜2026年11月まで約8年半にわたり残存しました。
                      </li>
                    </ul>
                  </Box>
                  <Box>
                    <Heading as="h3" size="3" mb="2">
                      なぜ告知から7日間での緊急失効になったのか
                    </Heading>
                    <ul className="notice-list">
                      <li>
                        <strong>11月5日の是正後も1か月以上未失効：</strong>SECOMは11月2日に再現性を確認し11月5日に <Code size="1">NativePRNG</Code> へ改修しましたが、「TLS BRの文言はCSPRNGからの64bit出力を求めておりシードエントロピー量を明記していない」「SHA-256署名のため衝突攻撃の実害はない」と解釈し、失効しない方針を表明しました（12月3日 Full Report）。
                      </li>
                      <li>
                        <strong>Mozillaによる裁定（12月10日）：</strong>コミュニティ（Let’s Encrypt）の指摘に続き、Mozilla Root Programが「起動時刻のみで出力が再現できる時点でCSPRNGとして機能しておらずBR違反であり、TLS BR §4.9.1.1(12) の5日以内失効義務（本来期限11月7日）の対象」と裁定しました。
                      </li>
                      <li>
                        <strong>一斉告知と段階的猶予：</strong>12月11日にSECOMが裁定を受諾（Bug 2104473起票）、12月12〜13日に各社が「12月19日一括失効」を告知。直前の12月18日に重要インフラやJPRS従来版の混乱回避のため12月22日・26日への段階的猶予が設定されました。
                      </li>
                    </ul>
                  </Box>
                </Grid>

                <details className="tech-details">
                  <summary>発覚から全件失効完了・事後観測までの主要タイムライン（全12節目）を表示</summary>
                  <ul className="timeline-list">
                    <li className="timeline-item">
                      <span className="timeline-date">2018-03-16 / 2019-05</span>
                      <span className="timeline-body">対象中間CAで最初の影響証明書が発行。2019年5月のBug 1539358改修では16バイト長のみ確認され、時刻依存シードが見過ごされる。</span>
                    </li>
                    <li className="timeline-item">
                      <span className="timeline-date">2026-10-30 23:20Z</span>
                      <span className="timeline-body">外部研究者がCTログ解析からシリアル番号の再現可能性を発見し、Mozilla経由で非公開Bug 2087694としてSECOMへ通報。</span>
                    </li>
                    <li className="timeline-item">
                      <span className="timeline-date">2026-11-05 19:57 JST</span>
                      <span className="timeline-body">TLS発行環境でSHA1PRNG→NativePRNGへの置換と時刻シード除去が完了（S/MIME環境は同日22:00 JST完了、JPRS告知境界は23:00 JST）。</span>
                    </li>
                    <li className="timeline-item">
                      <span className="timeline-date">2026-12-03 〜 12-08</span>
                      <span className="timeline-body">Bugzilla 2096366にFull ReportとTLS.zip（152,917件）を提出。「BR適合であり失効しない」としてクローズ手続きに入る。</span>
                    </li>
                    <li className="timeline-item">
                      <span className="timeline-date">2026-12-10 〜 12-13</span>
                      <span className="timeline-body">MozillaがBR不適合・5日以内失効義務違反と裁定（12/10）。SECOMが受諾してBug 2104473を起票（12/11）、SECOM・NII（12/12）・JPRS（12/13）が一括失効を公表。</span>
                    </li>
                    <li className="timeline-item">
                      <span className="timeline-date">2026-12-17 20:58 JST</span>
                      <span className="timeline-body">有効期間内だったOCSPレスポンダー証明書15件を新証明書へ無停止で差し替え完了。</span>
                    </li>
                    <li className="timeline-item">
                      <span className="timeline-date">2026-12-18</span>
                      <span className="timeline-body">JPRSが12/19・12/22・12/26の3段階スケジュールを発表。SECOMも重要インフラ等の12/26延期をBugzillaで報告（NIIも12/21に一部12/26延期を公表）。</span>
                    </li>
                    <li className="timeline-item">
                      <span className="timeline-date">2026-12-19（第1波）</span>
                      <span className="timeline-body">原則一括失効を執行（CRL実測 87,846件、公式累積TLS失効 92,950件、S/MIME全件完了）。当プロジェクトで3時間ごとのCRL/OCSP定点観測を開始。</span>
                    </li>
                    <li className="timeline-item">
                      <span className="timeline-date">2026-12-20 / 12-24</span>
                      <span className="timeline-body">12/20 13:55:43 JSTに外部指摘のgo.jp証明書1件、12/24 16:37:08–10 JSTに最終証明書未発行のSECOM SR3 precertificate 3件を失効（CRL実測と秒単位一致）。</span>
                    </li>
                    <li className="timeline-item">
                      <span className="timeline-date">2026-12-22（第2波）</span>
                      <span className="timeline-body">JPRS 4中間CAで従来版・非重要インフラ分を一括失効（11:00 JST時点のCRL追加10,855件が公式報告数と完全一致）。</span>
                    </li>
                    <li className="timeline-item">
                      <span className="timeline-date">2026-12-26 13:14:17 JST</span>
                      <span className="timeline-body">SECOM 2局（2,339件）・NII 4局（1,754件）の猶予分を一括失効し、未失効0件（TLS失効済102,062件・期限切れ50,858件）で全件完了。</span>
                    </li>
                    <li className="timeline-item">
                      <span className="timeline-date">2026-12-29 / 2027-01-02</span>
                      <span className="timeline-body">通常運用への収束を確認し56回でCRL自動観測を完了（12/29）。有効期限内FQDN 1,572件の層化TLS実測により事後の更新・他社CA移行状況を調査（01/02）。</span>
                    </li>
                  </ul>
                </details>
              </Card>
            </section>

            {/* Part 1: Intermediate CA x Sector Distribution */}
            <section className="section section-anchor" id="part-matrix" aria-labelledby="matrix-heading">
              <span className="part-eyebrow">分析パート 1（セミナー目安：4:00〜9:00）</span>
              <Heading as="h2" size="5" id="matrix-heading" className="section-heading">
                どの中間CAに・どの分野のドメイン名の失効対象があったか
              </Heading>
              <Text as="p" className="section-lead">
                Bugzilla添付の TLS.txt（152,917件）を公開CT（crt.sh + ctlogs.dev）と照合して特定した 57,101件（55,747ユニークCN）および未ペアprecertificate 26,716件の内訳です。ブランドと中間CAの世代によって利用者属性が鮮明に分かれています。
              </Text>

              <Card size="3" mb="4">
                <Heading as="h3" size="4" mb="1">
                  ドメイン分野別の発行ブランド構成（CT一致 57,101件）
                </Heading>
                <Text as="p" size="2" color="gray" mb="3">
                  学術（ac.jp）はNII UPKIが97.7%、地方自治体（lg.jp・地域型JP）はSECOM直販が87.9%（lg.jp単体では91.9%）、政府機関（go.jp）はSECOM直販56.4%＋NII 39.3%、企業・商用（co.jp / .jp / .com）はJPRSが75〜85%を占めていました。
                </Text>
                <div className="bar-list">
                  {sectorMatrix.map((sec) => {
                    const jPct = (sec.byBrand.JPRS / sec.ctTotal) * 100;
                    const sPct = (sec.byBrand.SECOM / sec.ctTotal) * 100;
                    const nPct = (sec.byBrand.NII / sec.ctTotal) * 100;
                    return (
                      <div className="bar-row" key={sec.key}>
                        <div className="bar-row-label">
                          {sec.label}
                          <span className="bar-row-sub">計 {fmt(sec.ctTotal)}件</span>
                        </div>
                        <div className="stacked-bar" title={`JPRS: ${fmt(sec.byBrand.JPRS)} / SECOM: ${fmt(sec.byBrand.SECOM)} / NII: ${fmt(sec.byBrand.NII)}`}>
                          {jPct > 0 && <div className="stacked-seg seg-blue" style={{ width: `${jPct}%` }} />}
                          {sPct > 0 && <div className="stacked-seg seg-red" style={{ width: `${sPct}%` }} />}
                          {nPct > 0 && <div className="stacked-seg seg-teal-strong" style={{ width: `${nPct}%` }} />}
                        </div>
                        <div className="bar-row-stat">
                          J {jPct.toFixed(0)}% / S {sPct.toFixed(0)}% / N {nPct.toFixed(0)}%
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="legend-row">
                  <span className="legend-item">
                    <span className="legend-swatch seg-blue" />
                    JPRS（計 29,308件 / 51.3%）
                  </span>
                  <span className="legend-item">
                    <span className="legend-swatch seg-red" />
                    SECOMパスポート直販（計 9,039件 / 15.8%）
                  </span>
                  <span className="legend-item">
                    <span className="legend-swatch seg-teal-strong" />
                    NII UPKI（計 18,754件 / 32.8%）
                  </span>
                </div>
              </Card>

              <Card size="3">
                <div className="toolbar-row">
                  <Box>
                    <Heading as="h3" size="4">
                      全13中間CA × ドメイン分野 クロス集計表
                    </Heading>
                    <Text as="p" size="2" color="gray">
                      背景色は各中間CA内での分野集中度を示します。右端列にcrt.sh上の最終証明書未ペアprecertificate候補（計26,716件）を併記しています。
                    </Text>
                  </Box>
                  <Flex gap="2" wrap="wrap" align="center">
                    <SegmentedControl.Root
                      size="1"
                      value={brandFilter}
                      onValueChange={(v) => setBrandFilter(v as BrandFilter)}
                    >
                      <SegmentedControl.Item value="ALL">全13局</SegmentedControl.Item>
                      <SegmentedControl.Item value="JPRS">JPRS</SegmentedControl.Item>
                      <SegmentedControl.Item value="SECOM">SECOM</SegmentedControl.Item>
                      <SegmentedControl.Item value="NII">NII</SegmentedControl.Item>
                    </SegmentedControl.Root>
                    <SegmentedControl.Root
                      size="1"
                      value={matrixMode}
                      onValueChange={(v) => setMatrixMode(v as "count" | "pct")}
                    >
                      <SegmentedControl.Item value="count">件数</SegmentedControl.Item>
                      <SegmentedControl.Item value="pct">CA内比率</SegmentedControl.Item>
                    </SegmentedControl.Root>
                  </Flex>
                </div>

                <div className="table-scroll">
                  <Table.Root variant="surface" size="1" className="compact-matrix">
                    <Table.Header>
                      <Table.Row>
                        <Table.ColumnHeaderCell className="sticky-col">中間CA（種別・世代）</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell className="num-cell">CT一致計</Table.ColumnHeaderCell>
                        {SECTOR_COLUMNS.map((col) => (
                          <Table.ColumnHeaderCell key={col.key} className="num-cell" title={col.sub}>
                            {col.short}
                          </Table.ColumnHeaderCell>
                        ))}
                        <Table.ColumnHeaderCell className="num-cell">未ペアprecert</Table.ColumnHeaderCell>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {filteredCas.map((ca) => (
                        <Table.Row key={ca.slug}>
                          <Table.RowHeaderCell className="sticky-col">
                            <Flex align="center" gap="2" wrap="nowrap">
                              <Badge color={brandColor(ca.brand)} size="1">
                                {ca.brand}
                              </Badge>
                              <Box>
                                <Text size="2" weight="bold" style={{ display: "block", whiteSpace: "nowrap" }}>
                                  {ca.shortName}
                                </Text>
                                <Text size="1" color="gray" style={{ whiteSpace: "nowrap" }}>
                                  {ca.valType} / {ca.keyAlg} ・ {ca.generation}
                                </Text>
                              </Box>
                            </Flex>
                          </Table.RowHeaderCell>
                          <Table.Cell className="num-cell">
                            <Text weight="bold">{fmt(ca.ctMatched)}</Text>
                          </Table.Cell>
                          {SECTOR_COLUMNS.map((col) => {
                            const val = ca.sectors[col.key as SectorKey];
                            const ratio = ca.ctMatched > 0 ? val / ca.ctMatched : 0;
                            return (
                              <Table.Cell
                                key={col.key}
                                className="num-cell"
                                style={{ background: heatBg(ratio, ca.brand) }}
                              >
                                {ca.ctMatched === 0
                                  ? "—"
                                  : matrixMode === "count"
                                    ? fmt(val)
                                    : val === 0
                                      ? "0%"
                                      : `${(ratio * 100).toFixed(1)}%`}
                              </Table.Cell>
                            );
                          })}
                          <Table.Cell className="num-cell">
                            {ca.unpairedPrecerts > 0 ? fmt(ca.unpairedPrecerts) : "0"}
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table.Body>
                  </Table.Root>
                </div>

                <Flex direction="column" gap="2" mt="3">
                  <Callout.Root color="blue" variant="soft" size="1">
                    <Callout.Icon>
                      <InfoCircledIcon width={14} height={14} aria-hidden="true" />
                    </Callout.Icon>
                    <Callout.Text>
                      <strong>なぜ JPRS DV RSA CA 2024 G1 はCT一致 1,355件なのにCRL失効が5万件超なのか：</strong>
                      crt.sh 公開PostgreSQLの同期が 2026-10-21 時点で止まっていたため、直近（10月下旬〜11月5日）にACME等で大量発行された短期証明書や、CT上にprecertificateのみ収録された <strong>25,223件</strong>（JPRS OV RSA 2024 G1も <strong>1,485件</strong>）が最終証明書のSHA-256照合から外れています。未ペアprecertの分野比率も JPRS DV G4 と同じく .jp / .com / co.jp が約8割を占めます。
                    </Callout.Text>
                  </Callout.Root>
                  <Callout.Root color="gray" variant="soft" size="1">
                    <Callout.Icon>
                      <InfoCircledIcon width={14} height={14} aria-hidden="true" />
                    </Callout.Icon>
                    <Callout.Text>
                      <strong>ECC（楕円曲線暗号）中間CA 3局の実態：</strong>
                      JPRSのECC 2局（DV ECC / OV ECC 2024 G1）は対象証明書・CRL掲載ともに <strong>0件</strong>、SECOM OV ECC 2024 の4件はすべて <Code size="1">*.secomtrust-verification.com</Code>（ルートプログラム提出用の検証用テストサイト、12月3日満了）でした。実運用ドメインでECC対象証明書が存在したのは NII UPKI（G7 ECC 160件・G8 ECC 41件）のみです。
                    </Callout.Text>
                  </Callout.Root>
                </Flex>
              </Card>
            </section>

            {/* Part 2: Revocation Waves & CRL/OCSP Observation */}
            <section className="section section-anchor" id="part-revocation" aria-labelledby="rev-heading">
              <span className="part-eyebrow">分析パート 2（セミナー目安：9:00〜14:00）</span>
              <Heading as="h2" size="5" id="rev-heading" className="section-heading">
                どの中間CAで・いつ失効がされたか（CRL / OCSP 56回観測と公式報告の照合）
              </Heading>
              <Text as="p" className="section-lead">
                12月19日〜12月29日にかけて3時間おきに全13中間CAのCRLと追跡プローブ17件のOCSP応答を署名検証付きで取得しました。執行は明確な3つの波（12/19・12/22・12/26）に分かれ、ブランドごとの運用方針の差がそのままCRL波形に現れました。
              </Text>

              <Card size="3" mb="4">
                <Heading as="h3" size="4" mb="1">
                  56スナップショットにおけるCRL掲載総数の推移（2026-12-19 〜 12-29）
                </Heading>
                <Text as="p" size="2" color="gray" mb="3">
                  初回観測時 93,617件に対し、12/22のJPRS第2波と12/26のSECOM・NII最終波で累計 <strong>+{fmt(overview.crlCumAdded)}件</strong> が追加される一方、有効期限到来分のCRLパージにより累計 <strong>-{fmt(overview.crlCumRemoved)}件</strong> が削除され、最新は {fmt(overview.crlLatestTotal)}件となっています。
                </Text>
                <CrlSeriesChart series={crlSeries} />
              </Card>

              <Grid columns={{ initial: "1", sm: "2" }} gap="3" mb="4">
                <Card size="3">
                  <Heading as="h3" size="3" mb="2">
                    公式進捗（Bugzilla 2104473）の推移
                  </Heading>
                  <div className="table-scroll">
                    <Table.Root variant="surface" size="1" className="compact-matrix">
                      <Table.Header>
                        <Table.Row>
                          <Table.ColumnHeaderCell>基準時刻(JST)</Table.ColumnHeaderCell>
                          <Table.ColumnHeaderCell className="num-cell">TLS失効済</Table.ColumnHeaderCell>
                          <Table.ColumnHeaderCell className="num-cell">TLS未失効</Table.ColumnHeaderCell>
                          <Table.ColumnHeaderCell className="num-cell">TLS期限切</Table.ColumnHeaderCell>
                        </Table.Row>
                      </Table.Header>
                      <Table.Body>
                        {bugzillaProgress.map((row) => (
                          <Table.Row key={row.asOfJst}>
                            <Table.RowHeaderCell>
                              <Text weight="medium" style={{ display: "block" }}>{row.asOfJst}</Text>
                              <Text size="1" color="gray">{row.source}</Text>
                            </Table.RowHeaderCell>
                            <Table.Cell className="num-cell">{fmt(row.tlsRevoked)}</Table.Cell>
                            <Table.Cell className="num-cell">
                              {row.tlsUnrevoked === 0 ? (
                                <Badge color="teal" size="1">0（完了）</Badge>
                              ) : (
                                <Text weight="bold" color="red">{fmt(row.tlsUnrevoked)}</Text>
                              )}
                            </Table.Cell>
                            <Table.Cell className="num-cell">{fmt(row.tlsExpired)}</Table.Cell>
                          </Table.Row>
                        ))}
                      </Table.Body>
                    </Table.Root>
                  </div>
                  <Text as="span" className="ca-note">
                    ※失効済み証明書も有効期限を過ぎると Expired 欄へ移動するため、12/22→12/25で TLS失効済 の表示件数が一時減少しています。S/MIME（計2,341件）は12/19時点で未失効0件に到達。
                  </Text>
                </Card>

                <Card size="3">
                  <Heading as="h3" size="3" mb="2">
                    CRL実測の日別新規失効件数（JST失効日基準）
                  </Heading>
                  <div className="table-scroll">
                    <Table.Root variant="surface" size="1" className="compact-matrix">
                      <Table.Header>
                        <Table.Row>
                          <Table.ColumnHeaderCell>失効日(JST)</Table.ColumnHeaderCell>
                          <Table.ColumnHeaderCell className="num-cell">合計</Table.ColumnHeaderCell>
                          <Table.ColumnHeaderCell className="num-cell">JPRS</Table.ColumnHeaderCell>
                          <Table.ColumnHeaderCell className="num-cell">SECOM</Table.ColumnHeaderCell>
                          <Table.ColumnHeaderCell className="num-cell">NII</Table.ColumnHeaderCell>
                        </Table.Row>
                      </Table.Header>
                      <Table.Body>
                        {dailyObservedRevocations.map((d) => (
                          <Table.Row key={d.date}>
                            <Table.RowHeaderCell title={d.label}>
                              <Text weight={d.total >= 1000 ? "bold" : "regular"}>{d.date}</Text>
                            </Table.RowHeaderCell>
                            <Table.Cell className="num-cell">
                              <Text weight={d.total >= 1000 ? "bold" : "regular"}>{fmt(d.total)}</Text>
                            </Table.Cell>
                            <Table.Cell className="num-cell">{fmt(d.jprs)}</Table.Cell>
                            <Table.Cell className="num-cell">{fmt(d.secom)}</Table.Cell>
                            <Table.Cell className="num-cell">{fmt(d.nii)}</Table.Cell>
                          </Table.Row>
                        ))}
                      </Table.Body>
                    </Table.Root>
                  </div>
                  <Text as="span" className="ca-note">
                    ※12/20のJPRS 1件（13:55:43 JST）、12/22 11時時点のJPRS 10,855件、12/24のSECOM SR3 precert 3件（16:37:08–10 JST）、12/26の完了時刻（13:14:17 JST）すべてがBugzilla報告と秒単位で一致。
                  </Text>
                </Card>
              </Grid>

              <Card size="3">
                <Heading as="h3" size="4" mb="1">
                  中間CA別の失効執行波とバッチ処理時刻（JST）
                </Heading>
                <Text as="p" size="2" color="gray" mb="3">
                  JPRS DV G4 は「12/19第1波（6,663件）＜ 12/22第2波（10,042件）」と第2波の方が多かった唯一の中間CAでした。一方、SECOM直販2局は官公庁・重要インフラの猶予比率が高く、約23%（2,339件）が12/26最終波で失効しています。
                </Text>
                <div className="table-scroll">
                  <Table.Root variant="surface" size="1" className="compact-matrix">
                    <Table.Header>
                      <Table.Row>
                        <Table.ColumnHeaderCell className="sticky-col">中間CA</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell className="num-cell">12/19 第1波（時刻JST）</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell className="num-cell">12/22 第2波（時刻JST）</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell className="num-cell">12/26 第3波（時刻JST）</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell className="num-cell">最新CRL総数</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>主な失効理由コード</Table.ColumnHeaderCell>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {caCatalog.map((ca) => {
                        const win = ca.crlWindows as Record<string, string | undefined>;
                        const reasons = ca.crlReasons as Record<string, number | undefined>;
                        const supCnt = reasons.superseded ?? 0;
                        return (
                          <Table.Row key={ca.slug}>
                            <Table.RowHeaderCell className="sticky-col">
                              <Flex align="center" gap="2">
                                <Badge color={brandColor(ca.brand)} size="1">{ca.brand}</Badge>
                                <Text weight="medium" style={{ whiteSpace: "nowrap" }}>{ca.shortName}</Text>
                              </Flex>
                            </Table.RowHeaderCell>
                            <Table.Cell className="num-cell">
                              {ca.crlWave1219 > 0 ? (
                                <>
                                  <Text weight="bold" style={{ display: "block" }}>{fmt(ca.crlWave1219)}</Text>
                                  <Text size="1" color="gray">{win["2026-12-19"]}</Text>
                                </>
                              ) : "0"}
                            </Table.Cell>
                            <Table.Cell className="num-cell">
                              {ca.crlWave1222 > 0 ? (
                                <>
                                  <Text weight="bold" color="blue" style={{ display: "block" }}>{fmt(ca.crlWave1222)}</Text>
                                  <Text size="1" color="gray">{win["2026-12-22"]}</Text>
                                </>
                              ) : "0"}
                            </Table.Cell>
                            <Table.Cell className="num-cell">
                              {ca.crlWave1226 > 0 ? (
                                <>
                                  <Text weight="bold" color="red" style={{ display: "block" }}>{fmt(ca.crlWave1226)}</Text>
                                  <Text size="1" color="gray">{win["2026-12-26"]}</Text>
                                </>
                              ) : "0"}
                            </Table.Cell>
                            <Table.Cell className="num-cell">{fmt(ca.crlLatestCount)}</Table.Cell>
                            <Table.Cell>
                              {ca.crlLatestCount > 0 ? (
                                <Text size="1" color="gray">
                                  superseded {pct(supCnt, ca.crlLatestCount)}（{fmt(supCnt)}件）
                                </Text>
                              ) : "—"}
                            </Table.Cell>
                          </Table.Row>
                        );
                      })}
                    </Table.Body>
                  </Table.Root>
                </div>
                <Text as="span" className="ca-note">
                  技術的補足：12/19・12/22・12/26の3波で失効したシリアル（102,820件）のうち 99.98%（102,797件）に CRLReason = superseded (4) が設定されていました。またNII UPKIでは12/19〜12/28 15:20まで失効結果がUPKI支援システムへ未反映となり、失効済み証明書に対する期限通知メールが送信される運用上の二次事象も報告されています（NII 12/28告知）。
                </Text>
              </Card>
            </section>

            {/* Part 3: Post-Revocation Renewal vs CA Migration */}
            <section className="section section-anchor" id="part-migration" aria-labelledby="mig-heading">
              <span className="part-eyebrow">分析パート 3（セミナー目安：14:00〜18:00・ハイライト）</span>
              <Heading as="h2" size="5" id="mig-heading" className="section-heading">
                そのまま更新したか・ほかのCAへ移行したか（事後TLS 1,572件層化調査）
              </Heading>
              <Text as="p" className="section-lead">
                自然満了の影響を除外するため、元の有効期限（notAfter）が2027年1月5日以降だった非ワイルドカード対象FQDN母集団（32,210件）から全77セル（10中間CA×10分野）を層化無作為抽出した 1,572件に対し、失効完了後の 2027年1月2日にTLS接続調査を実施しました（TLS接続応答 {fmt(overview.surveyActiveTls + overview.surveyExpiredAtSurvey)}件のうち、調査日開始前に期限切れの証明書 {fmt(overview.surveyExpiredAtSurvey)}件を除いた有効TLS応答 {fmt(rawTotalActive)}件）。
              </Text>

              <Card size="3" mb="4">
                <Heading as="h3" size="4" mb="1">
                  有効TLS応答 {fmt(rawTotalActive)}件の事後ステータス全体内訳
                </Heading>
                <Text as="p" size="2" color="gray" mb="3">
                  全体の 67.6%（母集団重み付け推定 71.6%）が同一ブランド内で更新または新世代CAへ移行し、30.0%（同 25.8%）が別認証局へ移行、2.4%（25件、同 2.6%）が失効済み旧証明書を継続提示していました。
                </Text>
                <div className="stacked-bar stacked-bar--tall">
                  <div className="stacked-seg seg-teal-strong" style={{ width: `${(rawCounts.sameCa / rawTotalActive) * 100}%` }} title={`同一中間CAで更新: ${rawCounts.sameCa}件`} />
                  <div className="stacked-seg seg-teal-soft" style={{ width: `${(rawCounts.sameBrandNewCa / rawTotalActive) * 100}%` }} title={`同ブランド新世代CAへ移行: ${rawCounts.sameBrandNewCa}件`} />
                  <div className="stacked-seg seg-amber" style={{ width: `${(rawCounts.secomTempGlobalSign / rawTotalActive) * 100}%` }} title={`SECOM公式一時切替 GlobalSign 6か月DV: ${rawCounts.secomTempGlobalSign}件`} />
                  <div className="stacked-seg seg-blue" style={{ width: `${(rawCounts.otherExternalCa / rawTotalActive) * 100}%` }} title={`その他外部CAへ移行: ${rawCounts.otherExternalCa}件`} />
                  <div className="stacked-seg seg-red" style={{ width: `${(rawCounts.stillRevoked / rawTotalActive) * 100}%` }} title={`失効済み旧証明書を継続提示: ${rawCounts.stillRevoked}件`} />
                </div>
                <div className="legend-row">
                  <span className="legend-item">
                    <span className="legend-swatch seg-teal-strong" />
                    同一中間CAで更新：{rawCounts.sameCa}件（{pct(rawCounts.sameCa, rawTotalActive)}）
                  </span>
                  <span className="legend-item">
                    <span className="legend-swatch seg-teal-soft" />
                    同ブランド新世代CAへ移行：{rawCounts.sameBrandNewCa}件（{pct(rawCounts.sameBrandNewCa, rawTotalActive)}）
                  </span>
                  <span className="legend-item">
                    <span className="legend-swatch seg-amber" />
                    SECOM公式一時切替 GlobalSign DV：{rawCounts.secomTempGlobalSign}件（{pct(rawCounts.secomTempGlobalSign, rawTotalActive)}）
                  </span>
                  <span className="legend-item">
                    <span className="legend-swatch seg-blue" />
                    その他外部CAへ移行：{rawCounts.otherExternalCa}件（{pct(rawCounts.otherExternalCa, rawTotalActive)}）
                  </span>
                  <span className="legend-item">
                    <span className="legend-swatch seg-red" />
                    失効済み証明書を継続提示：{rawCounts.stillRevoked}件（{pct(rawCounts.stillRevoked, rawTotalActive)}）
                  </span>
                </div>
              </Card>

              <Card size="3" mb="4">
                <Tabs.Root defaultValue="by-ca">
                  <Tabs.List size="2">
                    <Tabs.Trigger value="by-ca">元の発行中間CA別の移行傾向（10局）</Tabs.Trigger>
                    <Tabs.Trigger value="by-sector">ドメイン分野別の移行傾向・OV→DV変化（10区分）</Tabs.Trigger>
                    <Tabs.Trigger value="ext-ranking">移行先CAランキング（{fmt(externalMigrationTotal)}件内訳）</Tabs.Trigger>
                  </Tabs.List>

                  <Box pt="4">
                    <Tabs.Content value="by-ca">
                      <Text as="p" size="2" color="gray" mb="3">
                        旧世代CA（JPRS G4・NII G7・SECOM SR3）はいずれも新規発行終了のため「同一CA更新＝0%」ですが、JPRS・NIIでは8〜9割が自ブランド新世代CA（2024 G1 / G8）へ移ったのに対し、SECOM直販では公式一時切替先（GlobalSign 6か月DV）への大移動が起きました。
                      </Text>
                      <div className="bar-list" style={{ marginBottom: 18 }}>
                        {activeCasForSurvey.map((ca) => {
                          const sv = ca.survey;
                          const tot = sv.activeTls;
                          return (
                            <div className="bar-row" key={ca.slug}>
                              <div className="bar-row-label">
                                <Badge color={brandColor(ca.brand)} size="1" mr="1">{ca.brand}</Badge>
                                {ca.shortName}
                                <span className="bar-row-sub">有効TLS応答 n={tot}（抽出 {sv.sampled}）</span>
                              </div>
                              <div className="stacked-bar">
                                {sv.sameCa > 0 && <div className="stacked-seg seg-teal-strong" style={{ width: `${(sv.sameCa / tot) * 100}%` }} title={`同一CA更新: ${sv.sameCa}`} />}
                                {sv.sameBrandNewCa > 0 && <div className="stacked-seg seg-teal-soft" style={{ width: `${(sv.sameBrandNewCa / tot) * 100}%` }} title={`同ブランド新世代CA: ${sv.sameBrandNewCa}`} />}
                                {sv.secomTempGlobalSign > 0 && <div className="stacked-seg seg-amber" style={{ width: `${(sv.secomTempGlobalSign / tot) * 100}%` }} title={`SECOM一時切替GlobalSign DV: ${sv.secomTempGlobalSign}`} />}
                                {sv.otherExternalCa > 0 && <div className="stacked-seg seg-blue" style={{ width: `${(sv.otherExternalCa / tot) * 100}%` }} title={`その他外部CA: ${sv.otherExternalCa}`} />}
                                {sv.stillRevoked > 0 && <div className="stacked-seg seg-red" style={{ width: `${(sv.stillRevoked / tot) * 100}%` }} title={`失効済み継続提示: ${sv.stillRevoked}`} />}
                              </div>
                              <div className="bar-row-stat">
                                同系 {pct(sv.sameCa + sv.sameBrandNewCa, tot, 0)} / 他社 {pct(sv.secomTempGlobalSign + sv.otherExternalCa, tot, 0)}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="table-scroll">
                        <Table.Root variant="surface" size="1" className="compact-matrix">
                          <Table.Header>
                            <Table.Row>
                              <Table.ColumnHeaderCell className="sticky-col">元の中間CA</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">有効応答</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">同一CA更新</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">同系別CA</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">一時切替GS</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">その他他社CA</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">失効残存</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell>主な移行先中間CA・認証局</Table.ColumnHeaderCell>
                            </Table.Row>
                          </Table.Header>
                          <Table.Body>
                            {activeCasForSurvey.map((ca) => {
                              const sv = ca.survey;
                              return (
                                <Table.Row key={ca.slug}>
                                  <Table.RowHeaderCell className="sticky-col">
                                    <Text weight="medium" style={{ whiteSpace: "nowrap" }}>{ca.shortName}</Text>
                                  </Table.RowHeaderCell>
                                  <Table.Cell className="num-cell">{sv.activeTls}</Table.Cell>
                                  <Table.Cell className="num-cell">{sv.sameCa} ({pct(sv.sameCa, sv.activeTls, 0)})</Table.Cell>
                                  <Table.Cell className="num-cell">{sv.sameBrandNewCa} ({pct(sv.sameBrandNewCa, sv.activeTls, 0)})</Table.Cell>
                                  <Table.Cell className="num-cell">{sv.secomTempGlobalSign > 0 ? `${sv.secomTempGlobalSign} (${pct(sv.secomTempGlobalSign, sv.activeTls, 0)})` : "—"}</Table.Cell>
                                  <Table.Cell className="num-cell">{sv.otherExternalCa} ({pct(sv.otherExternalCa, sv.activeTls, 0)})</Table.Cell>
                                  <Table.Cell className="num-cell">
                                    {sv.stillRevoked > 0 ? <Text color="red" weight="bold">{sv.stillRevoked}</Text> : "0"}
                                  </Table.Cell>
                                  <Table.Cell>
                                    <Text size="1" color="gray">
                                      {sv.topIntermediateCns.slice(0, 2).map((x) => `${x.cn} (${x.count})`).join(" / ")}
                                    </Text>
                                  </Table.Cell>
                                </Table.Row>
                              );
                            })}
                          </Table.Body>
                        </Table.Root>
                      </div>
                    </Tabs.Content>

                    <Tabs.Content value="by-sector">
                      <Text as="p" size="2" color="gray" mb="3">
                        X.509 CertificatePolicies OID（OV: 2.23.140.1.2.2 / DV: 2.23.140.1.2.1）を検証した結果、元がOV証明書だったサイトのうち、大学（ac.jp）は 89.2% がOVを維持した一方、自治体（lg.jp等）では <strong>70.8%</strong>、政府機関（go.jp）では <strong>46.8%</strong>、企業（co.jp）では <strong>40.5%</strong> が緊急対応としてDV証明書へシフトしていました。
                      </Text>
                      <div className="table-scroll">
                        <Table.Root variant="surface" size="1" className="compact-matrix">
                          <Table.Header>
                            <Table.Row>
                              <Table.ColumnHeaderCell className="sticky-col">ドメイン分野</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">有効TLS</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">同一CA更新</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">同系新世代CA</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">他社CA移行計</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">失効残存</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell className="num-cell">元OV→DV化率</Table.ColumnHeaderCell>
                              <Table.ColumnHeaderCell>上位の発行先認証局</Table.ColumnHeaderCell>
                            </Table.Row>
                          </Table.Header>
                          <Table.Body>
                            {sectorMatrix.map((sec) => {
                              const sv = sec.survey;
                              const ext = sv.secomTempGlobalSign + sv.otherExternalCa;
                              return (
                                <Table.Row key={sec.key}>
                                  <Table.RowHeaderCell className="sticky-col">
                                    <Text weight="medium" style={{ whiteSpace: "nowrap" }}>{sec.label}</Text>
                                  </Table.RowHeaderCell>
                                  <Table.Cell className="num-cell">{sv.activeTls}</Table.Cell>
                                  <Table.Cell className="num-cell">{sv.sameCa} ({pct(sv.sameCa, sv.activeTls, 0)})</Table.Cell>
                                  <Table.Cell className="num-cell">{sv.sameBrandNewCa} ({pct(sv.sameBrandNewCa, sv.activeTls, 0)})</Table.Cell>
                                  <Table.Cell className="num-cell">{ext} ({pct(ext, sv.activeTls, 0)})</Table.Cell>
                                  <Table.Cell className="num-cell">
                                    {sv.stillRevoked > 0 ? (
                                      <Text color="red" weight="bold">{sv.stillRevoked} ({pct(sv.stillRevoked, sv.activeTls)})</Text>
                                    ) : "0"}
                                  </Table.Cell>
                                  <Table.Cell className="num-cell">
                                    {sv.origOvCount > 0 ? `${pct(sv.origOvShiftedDv, sv.origOvCount)} (${sv.origOvShiftedDv}/${sv.origOvCount})` : "—"}
                                  </Table.Cell>
                                  <Table.Cell>
                                    <Text size="1" color="gray">
                                      {sv.topDestinations.slice(0, 3).map((d) => `${d.name} (${d.count})`).join(" / ")}
                                    </Text>
                                  </Table.Cell>
                                </Table.Row>
                              );
                            })}
                          </Table.Body>
                        </Table.Root>
                      </div>
                    </Tabs.Content>

                    <Tabs.Content value="ext-ranking">
                      <Text as="p" size="2" color="gray" mb="3">
                        元のブランド以外へ移行した {fmt(externalMigrationTotal)}件の移行先内訳です。1位の GlobalSign（168件）のうち 162件は、SECOM直販の顧客向けに無償キャンペーンコードで提供された「クイック認証SSL（有効期間199日＝6か月DV、<Code size="1">GlobalSign GCC R46 DV TLS CA 2025</Code>）」でした。
                      </Text>
                      <div className="bar-list">
                        {externalDestinations.map((d) => (
                          <div className="bar-row" key={d.name}>
                            <div className="bar-row-label">{d.name}</div>
                            <div className="stacked-bar">
                              <div
                                className={`stacked-seg ${d.name === "GlobalSign" ? "seg-amber" : "seg-blue"}`}
                                style={{ width: `${d.shareOfExternalPct}%` }}
                              />
                            </div>
                            <div className="bar-row-stat">
                              {d.count}件（他社移行の {d.shareOfExternalPct}% / 全体の {d.shareOfActivePct}%）
                            </div>
                          </div>
                        ))}
                      </div>
                    </Tabs.Content>
                  </Box>
                </Tabs.Root>

                <Flex direction="column" gap="2" mt="4">
                  <Callout.Root color="amber" variant="soft" size="1">
                    <Callout.Icon>
                      <InfoCircledIcon width={14} height={14} aria-hidden="true" />
                    </Callout.Icon>
                    <Callout.Text>
                      <strong>なぜ SECOMパスポート直販で GlobalSign 6か月DV への集中移行が起きたのか：</strong>
                      SECOMの公式FAQによれば、新規販売終了済みの「SR3.0」および「OV（1年）」からの切替や、2027年1月末以前満了の証明書は<strong>新規の組織実在審査が必要となり12月18日までの発行が保証されない</strong>ため、費用SECOM負担の一時切替先として「GMOグローバルサイン クイック認証SSL（6か月DV）」への先行切替が案内されました。一方、2027年2月以降満了の6か月OVは過去審査情報を流用できたため、SECOM OV RSA 2024 では同一CA再発行が 32.9%（SR3の 5.4%の約6倍）確保されています。
                    </Callout.Text>
                  </Callout.Root>
                  <Callout.Root color="red" variant="soft" size="1">
                    <Callout.Icon>
                      <InfoCircledIcon width={14} height={14} aria-hidden="true" />
                    </Callout.Icon>
                    <Callout.Text>
                      <strong>なぜ「まだ失効していなさそう（Chromeで開ける）」に見える未差替えサイトがあるのか（go.jpで残存率 11.3%）：</strong>
                      旧証明書を継続提示していた25件（および追加確認した政府系ドメイン等）をCRL・OCSPと照合した結果、<strong>全件が認証局側ではすでに REVOKED（特に SECOM SR 3.0 CA の政府系サイトは年末年始閉庁入り直後の 12/26 12:55〜13:07 JST 第3波で失効済み）</strong>でした。しかし Google Chrome / Edge は通常のDV/OVリーフ証明書に対してオンラインOCSP/CRL照会を行わず、CRLSetsにも鍵危殆化以外の <Code size="1">superseded</Code> 失効は原則入らないため、OCSP Staplingが無効なサーバーはChrome上で警告なく表示されます。一方、失効確認を行うクライアント・API連携・厳格プロキシ環境では接続失敗となる「サイレント失効」状態にあります。
                    </Callout.Text>
                  </Callout.Root>
                </Flex>
              </Card>

              {/* Expiry Horizon + 17 Probe Archetypes */}
              <Card size="3" mb="4">
                <Heading as="h3" size="4" mb="1">
                  次回の運用リスク：更新後証明書の有効期限到来カレンダー（n={fmt(overview.replacedTotal)}）
                </Heading>
                <Text as="p" size="2" color="gray" mb="3">
                  2026年3月のCA/B Forum有効期間短縮（最大200日化）後に一斉再発行されたため、有効期限の到来が <strong>2027年3月（298件：90日ACME初回更新＋JPRS残存期間引継分）</strong> と <strong>2027年7月上旬（295件：うち161件がGlobalSign 199日一時切替DV）</strong> の2か所に鋭く集中しています。
                </Text>
                <ExpiryHorizonChart data={expiryHorizon} />
              </Card>

              <Card size="3">
                <Heading as="h3" size="4" mb="1">
                  追跡プローブ17件（CTログ × OCSP/CRL × 実機TLS）で見えた6つの運用類型
                </Heading>
                <Text as="p" size="2" color="gray" mb="3">
                  CTログの発行記録だけでは「Webサーバーに適用されたか」は判別できません。初回から追跡した17ホストの3面突合では、CT上で再発行済みにもかかわらずサーバー未適用のまま12/19第1波で失効した事例が確認されました。
                </Text>
                <div className="table-scroll">
                  <Table.Root variant="surface" size="1" className="compact-matrix">
                    <Table.Header>
                      <Table.Row>
                        <Table.ColumnHeaderCell>観測された運用類型</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell className="num-cell">件数</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>対象CA・移行経路</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>運用上の示唆</Table.ColumnHeaderCell>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {probeArchetypes.map((p) => (
                        <Table.Row key={p.pattern}>
                          <Table.RowHeaderCell>
                            <Text weight="bold">{p.pattern}</Text>
                            <Text size="1" color="gray" style={{ display: "block" }}>{p.timing}</Text>
                          </Table.RowHeaderCell>
                          <Table.Cell className="num-cell">
                            <Badge color={p.pattern.includes("未反映") || p.pattern.includes("未再発行") ? "red" : "teal"} size="1">
                              {p.count} / 17
                            </Badge>
                          </Table.Cell>
                          <Table.Cell>{p.brands}</Table.Cell>
                          <Table.Cell>{p.lesson}</Table.Cell>
                        </Table.Row>
                      ))}
                    </Table.Body>
                  </Table.Root>
                </div>
              </Card>
            </section>

            {/* Part 4: 20-Minute Security Seminar Structure & Takeaways */}
            <section className="section section-anchor" id="part-seminar" aria-labelledby="seminar-heading">
              <span className="part-eyebrow">まとめ・発表ガイド（セミナー目安：18:00〜20:00）</span>
              <Heading as="h2" size="5" id="seminar-heading" className="section-heading">
                セキュリティ20分セミナー 発表構成案と5つの教訓
              </Heading>
              <Text as="p" className="section-lead">
                本ページの分析結果を社内勉強会やセキュリティセミナー（20分枠）でそのまま発表できるよう、時間配分と各パートの論点・持ち帰り教訓を整理しました。
              </Text>

              <div className="seminar-grid">
                <Card size="2" className="seminar-card">
                  <Badge color="teal" size="1" mb="2">00:00 – 04:00（4分）</Badge>
                  <Heading as="h3" size="3" mb="1">1. なぜ15万枚の緊急失効が起きたのか</Heading>
                  <Text as="p" size="2" color="gray">
                    Java SHA1PRNGへの起動時刻シード明示注入と2019年レビューの盲点（長さ127bit≠エントロピー）を解説。さらに「実害なし・失効不要」としたSECOM解釈に対し、MozillaがTLS BRのCSPRNG定義と5日以内失効義務を厳格適用したガバナンス上の転換点を示す。
                  </Text>
                </Card>
                <Card size="2" className="seminar-card">
                  <Badge color="blue" size="1" mb="2">04:00 – 09:00（5分）</Badge>
                  <Heading as="h3" size="3" mb="1">2. 13中間CA × ドメイン分野の影響マップ</Heading>
                  <Text as="p" size="2" color="gray">
                    同じSECOM基盤でも NII UPKI＝大学（ac.jp 90%）、SECOM直販＝行政・自治体・企業OV（lg.jp全体の91%超）、JPRS＝民間・商用Web（90%）と完全に分かれていた構造を提示。crt.sh遅延とprecert 2.6万件、ECC未使用局の実態も補足。
                  </Text>
                </Card>
                <Card size="2" className="seminar-card">
                  <Badge color="red" size="1" mb="2">09:00 – 14:00（5分）</Badge>
                  <Heading as="h3" size="3" mb="1">3. CRL/OCSP 56回観測で見えた3段階失効</Heading>
                  <Text as="p" size="2" color="gray">
                    12/19第1波（8.8万件）、12/22第2波（JPRSのみ10,855件）、12/26最終波（SECOM 2,339件＋NII 1,754件）の非対称な波形と、公式報告との秒単位の一致（13:14:17 JST完了・99.98%がsuperseded）を実測グラフで示す。
                  </Text>
                </Card>
                <Card size="2" className="seminar-card">
                  <Badge color="amber" size="1" mb="2">14:00 – 20:00（6分）</Badge>
                  <Heading as="h3" size="3" mb="1">4. 事後TLS 1,572件調査と今後の備え</Heading>
                  <Text as="p" size="2" color="gray">
                    JPRS/NIIの新世代CA移行（8〜9割）対SECOM直販のGlobalSign 6か月DV一時切替（約6割・自治体の71%がOV→DV化）、旧DVからのLet’s Encrypt流出（15%）、CT発行済みでもサーバー未reloadで失効した落とし穴、そして2027年3月・7月の満了集中を警告して締める。
                  </Text>
                </Card>
              </div>

              <Card size="3" mt="3">
                <Heading as="h3" size="4" mb="2">
                  本インシデントから得られる5つの実務的教訓（Crypto-Agility & PKI運用）
                </Heading>
                <ul className="notice-list">
                  <li>
                    <strong>1. 「秘密鍵漏えい以外」でも7〜14日での全件入れ替えは現実に起きる：</strong>
                    CA側のシリアル番号やプロファイル不備でも、Root Programの裁定次第で5日〜2週間規模の一括失効が執行されます。200日・90日・最終的な47日有効期間時代に向け、手動CSR運用からの脱却（ACME + ARI導入）が不可欠です。
                  </li>
                  <li>
                    <strong>2. OV証明書への依存と緊急時の「DVフォールバック計画」：</strong>
                    今回、新規OV審査が1週間の期限に間に合わず、多くの自治体・官公庁・企業が6か月DV証明書へ緊急退避しました。調達仕様やセキュリティポリシーで「緊急失効時にDV（ACME）への一時切替を許容するか」を事前に定めておく必要があります。
                  </li>
                  <li>
                    <strong>3. 「証明書の発行完了」と「サーバーへの配備完了」を混同しない：</strong>
                    JPRSの12/19第1波では「新証明書が発行済みであること」を条件に旧証明書が失効されたため、Webサーバーやロードバランサーへの適用・reloadが漏れていたサイトが直撃を受けました。外部TLS監視で実際に提示されているシリアル番号まで確認することが重要です。
                  </li>
                  <li>
                    <strong>4. 2027年3月（90日ACME）と2027年7月上旬（199日一時切替DV）の期限切れ対策：</strong>
                    緊急対応で手動導入したLet’s Encrypt（2027年3月満了）や、SECOM一時切替のGlobalSign 6か月DV（2027年7月上旬に一斉満了）について、自動更新または本証明書への戻し作業のスケジュール登録を今すぐ確認すべきです。
                  </li>
                  <li>
                    <strong>5. 暗号実装レビューでは「出力ビット長」ではなく「エントロピー源とシード経路」を検査する：</strong>
                    CSPRNG APIを呼んでいても、時刻由来シードの明示注入やインスタンス共有ひとつで予測不可能性は崩壊します。設計・変更管理レビューにはシード初期化経路と状態分離の検証が必須です。
                  </li>
                </ul>
              </Card>
            </section>

            {/* Link back to Top Live TLS Checker */}
            <section className="section section-anchor" id="live-checker" aria-labelledby="checker-heading">
              <Heading as="h2" size="5" id="checker-heading" className="section-heading">
                個別FQDNの現在証明書を確認する（再発行チェッカー）
              </Heading>
              <Card size="3">
                <Flex justify="between" align="center" gap="4" wrap="wrap">
                  <Box style={{ maxWidth: 600 }}>
                    <Text as="p" size="2" color="gray">
                      Chrome等のブラウザー表示だけでは判別しにくい「CRL/OCSP上では失効済みだがサーバーに旧証明書が残っている状態」を、トップページのTLSチェッカーで直接検査できます。
                    </Text>
                  </Box>
                  <Button asChild size="3">
                    <a href="/" style={{ textDecoration: "none" }}>
                      <MagnifyingGlassIcon width={16} height={16} aria-hidden="true" />
                      チェッカーを開く（/）
                    </a>
                  </Button>
                </Flex>
              </Card>
            </section>

            {/* Methodology & Caveats */}
            <section className="section" aria-labelledby="method-heading">
              <Heading as="h2" size="5" id="method-heading" className="section-heading">
                データソース・調査手法と制約事項
              </Heading>
              <Card size="3">
                <ul className="notice-list">
                  <li>
                    <strong>対象証明書・分野集計（analysis/bugzilla-2096366-tls/）：</strong>
                    Bugzilla 2096366 添付 <Code size="1">TLS.txt</Code>（SHA-256 152,917件）を crt.sh 公開リードレプリカ（最新エントリ 2026-10-21 時点）および ctlogs.dev 無料枠と照合し、一致した最終証明書 57,101件（ユニークCN 55,747件）を集計しています。未一致の 95,816件は主に 2026年10月下旬〜11月5日発行分または最終証明書がCT未収録の分であり、補助指標として crt.sh 上の未ペア precertificate 26,716件を併記しています。
                  </li>
                  <li>
                    <strong>CRL / OCSP 定点観測（analysis/revocation-observation/）：</strong>
                    2026-12-19 20:15 JST 〜 2026-12-29 02:00 JST に計56回、TLS対象13中間CAのCRLと追跡プローブ17件のOCSP応答を取得・署名検証した結果です。CRLには本インシデント以外の通常運用失効も一部含まれる一方、有効期限切れシリアルは順次削除されます。
                  </li>
                  <li>
                    <strong>事後TLS移行調査（analysis/post-revocation-survey/）：</strong>
                    2027-01-02 JST 時点で本来の有効期限（notAfter ≥ 2027-01-05Z）が残っていた非ワイルドカードFQDN 32,210件を母集団とし、10中間CA×10分野の全77セルから決定的ハッシュ順で層化抽出した 1,572件へ443番ポートTLS接続を行いました。外部から接続不可だった {fmt(overview.surveyUnreachable)}件、SAN不一致・自己署名等 {fmt(overview.surveyExcludedMismatch)}件に加え、調査日開始前に期限切れだった証明書 {fmt(overview.surveyExpiredAtSurvey)}件を除外し、残る {fmt(rawTotalActive)}件を証明書の提示状況の集計対象としています。なおTLS接続自体は成功していても期限切れの証明書が提示される場合があるため、接続成功のみをもって有効な更新とは扱いません。未差替えホストの個別FQDNはセキュリティ配慮から公開していません。
                  </li>
                </ul>
              </Card>
            </section>

            {/* Official Sources */}
            <section className="section" aria-labelledby="sources-heading">
              <Heading as="h2" size="5" id="sources-heading" className="section-heading">
                一次情報・参照ソース
              </Heading>
              <div className="sources">
                {REPORT_SOURCES.map((source) => (
                  <Link
                    key={source.url}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    size="2"
                    className="source-link"
                  >
                    {source.label}
                    <ExternalLinkIcon width={12} height={12} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </section>
          </Container>
        </main>

        <footer className="site-footer">
          <Container size="3" px={{ initial: "4", sm: "5" }}>
            <div className="footer-row">
              <Text as="p" className="footer-meta">
                分析データ最終更新: {rawReport.generatedAt} ・ 全件失効完了: {overview.finalCompletedAtJst}
              </Text>
              <Flex gap="4" wrap="wrap" align="center">
                <Link href="/" weight="medium" className="footer-link">
                  証明書チェッカー（/）
                </Link>
                <Link
                  href={REPOSITORY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-link"
                >
                  ソースコード・分析データ（GitHub）
                  <ExternalLinkIcon width={12} height={12} aria-hidden="true" />
                </Link>
              </Flex>
            </div>
            <Text as="p" className="footer-disclaimer">
              本サイトは、公開情報（Bugzilla・各CA告知・CTログ・CRL/OCSP応答・公開TLS観測）をもとに作成した非公式の事後分析レポートです。セコムトラストシステムズ株式会社、国立情報学研究所、株式会社日本レジストリサービス、GMOグローバルサイン株式会社とは関係ありません。
            </Text>
          </Container>
        </footer>
      </div>
    </Theme>
  );
}
