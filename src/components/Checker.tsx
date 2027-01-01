import { useId, useState, type SubmitEvent } from 'react';
import {
  Badge,
  Box,
  Button,
  Callout,
  Card,
  Code,
  Container,
  DataList,
  Flex,
  Grid,
  Heading,
  Link,
  Separator,
  Spinner,
  Table,
  Text,
  TextField,
  Theme
} from '@radix-ui/themes';
import {
  BarChartIcon,
  CheckCircledIcon,
  CrossCircledIcon,
  ExclamationTriangleIcon,
  ExternalLinkIcon,
  InfoCircledIcon,
  LockClosedIcon,
  MagnifyingGlassIcon
} from '@radix-ui/react-icons';
import '@radix-ui/themes/styles.css';
import {
  AFFECTED_CAS,
  INCIDENT_DEADLINE_LABEL,
  INCIDENT_DEADLINE_SUMMARY_LABEL,
  INCIDENT_SOURCES,
  INCIDENT_UPDATED_LABEL,
  REVOCATION_SCHEDULES,
  type CaBrand
} from '../../shared/incident';
import { formatHostAndPort, normalizeHostname } from '../../shared/hostname';
import type { CheckResponse, CheckSuccess } from '../../shared/types';

const TLS_CAS = AFFECTED_CAS.filter((ca) => ca.certificateType === 'TLS');
const REVOCATION_BRANDS: readonly CaBrand[] = ['JPRS', 'SECOM', 'NII'];
const REPOSITORY_URL = 'https://github.com/yuuturn/chek-certificate-secom-revoke';

const dateTimeFormatter = new Intl.DateTimeFormat('ja-JP', {
  dateStyle: 'long',
  timeStyle: 'medium',
  timeZone: 'Asia/Tokyo'
});

function formatJst(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return `${dateTimeFormatter.format(date)} JST`;
}

function brandColor(brand: CaBrand): 'red' | 'blue' | 'teal' {
  switch (brand) {
    case 'SECOM':
      return 'red';
    case 'JPRS':
      return 'blue';
    case 'NII':
      return 'teal';
  }
}

function reasonText(result: CheckSuccess): string {
  switch (result.reason) {
    case 'affected-ca-before-cutoff': {
      const schedule = result.matchedCa
        ? REVOCATION_SCHEDULES[result.matchedCa.brand]
        : REVOCATION_SCHEDULES.SECOM;
      if (result.matchedCa?.brand === 'JPRS') {
        return `対象の中間CAから、失効対象期間内に発行されています。JPRSの対象証明書は${schedule.displayLabel}の間に順次失効します。このチェッカーでは発行版や利用状況を判別できないため、${schedule.recommendedByLabel}までの再発行・入れ替えを推奨します。`;
      }
      return `対象の中間CAから、失効対象期間内に発行されています。${schedule.recommendedByLabel}までに再発行・入れ替えを行ってください。`;
    }
    case 'affected-ca-after-cutoff':
      return '対象の中間CAですが、発行日時が対象期間より後です。このインシデントによる失効対象ではありません。';
    case 'issuer-not-affected':
      return '発行元の中間CAが対象リストに含まれていません。このインシデントによる失効対象ではありません。';
  }
}

export default function Checker() {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const [hostnameInput, setHostnameInput] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckSuccess | null>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }

    const normalized = normalizeHostname(hostnameInput);
    if (!normalized.ok) {
      setResult(null);
      setError(normalized.message);
      return;
    }

    setPending(true);
    setError(null);
    setResult(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch('/api/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          hostname: formatHostAndPort(normalized.hostname, normalized.port)
        }),
        signal: controller.signal
      });

      let data: CheckResponse | null = null;
      try {
        data = (await response.json()) as CheckResponse;
      } catch {
        // Handled below as a malformed response.
      }

      if (!data) {
        setError('サーバーから不正な応答が返されました。時間をおいて再度お試しください。');
        return;
      }
      if (!data.ok) {
        setError(data.error);
        return;
      }
      if (!response.ok) {
        setError('チェックに失敗しました。時間をおいて再度お試しください。');
        return;
      }

      setResult(data);
      setHostnameInput(formatHostAndPort(data.hostname, data.port));
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') {
        setError('チェックがタイムアウトしました。時間をおいて再度お試しください。');
      } else {
        setError('ネットワークエラーが発生しました。時間をおいて再度お試しください。');
      }
    } finally {
      clearTimeout(timeoutId);
      setPending(false);
    }
  }

  const affected = result?.verdict === 'reissue-required';
  const describedBy = error ? `${hintId} ${errorId}` : hintId;

  return (
    <Theme asChild appearance="light" accentColor="teal" grayColor="slate" radius="none">
      <div className="site-shell">
        <header className="site-header">
          <Container size="3" px={{ initial: '4', sm: '5' }}>
            <Flex align="center" justify="between" gap="4" className="header-inner">
              <Flex align="center" gap="2">
                <span className="brand-mark" aria-hidden="true">
                  <LockClosedIcon width={18} height={18} />
                </span>
                <Box>
                  <Text as="p" className="brand-name">
                    SECOM(セコムパスポート・JPRS・NII UPKI)証明書チェッカー
                  </Text>
                  <Text as="p" size="1" color="gray" className="brand-sub">
                    非公式・公開情報ベース
                  </Text>
                </Box>
              </Flex>
              <div className="header-nav">
                <Link href="/analysis/" size="2" weight="bold" className="header-link">
                  <BarChartIcon width={14} height={14} aria-hidden="true" />
                  事後分析レポート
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
          <Container size="3" px={{ initial: '4', sm: '5' }} className="layout-main">
            <section className="hero">
              <Heading as="h1" size={{ initial: '8', sm: '9' }} className="hero-title">
                <span className="hero-kicker">非公式</span>
                <span style={{ display: 'block' }}>サーバー証明書</span>
                <span style={{ display: 'block' }}>再発行チェッカー</span>
              </Heading>
              <Text as="p" size="4" className="hero-lead">
                SECOMのシリアル番号生成不備（Mozilla Bugzilla 2096366）で失効対象となるサーバー証明書かを、実際のTLS接続で確認します。
              </Text>
            </section>

            <Callout.Root color="teal" variant="soft" size="2" role="note" className="deadline-callout">
              <Callout.Icon>
                <BarChartIcon width={16} height={16} aria-hidden="true" />
              </Callout.Icon>
              <Callout.Text>
                <Text weight="bold">
                  中間CA・分野別の影響と更新・他社CA移行の「事後分析レポート」を公開しました。
                </Text>
                <Text as="p" size="2">
                  認証局側の失効処理は2026年12月26日に全件完了しましたが、Webサーバー側で旧証明書のまま残っているサイト（CRL/OCSP上は失効済みでもChrome等では警告が出ないケース）が現在も一部残存しています。全体の傾向分析は{" "}
                  <Link href="/analysis/" weight="bold">
                    インシデント事後分析レポート（/analysis/）
                  </Link>
                  {" "}をご覧ください。
                </Text>
              </Callout.Text>
            </Callout.Root>

            <Callout.Root color="red" variant="soft" size="2" role="note" className="deadline-callout">
              <Callout.Icon>
                <ExclamationTriangleIcon width={16} height={16} aria-hidden="true" />
              </Callout.Icon>
              <Callout.Text>
                <Text weight="bold">
                  対象証明書は{INCIDENT_DEADLINE_LABEL}から順次失効しました（12月26日完了）。
                </Text>
                <Text as="p" size="2">
                  JPRSは一部の証明書の失効日を2026年12月22日（火）・26日（土）に延期しました。SECOMの公開告知とNII UPKIのお知らせは{INCIDENT_DEADLINE_LABEL}（一部12月26日延期）です。現在も「再発行が必要」と表示される場合、すでに失効済みの旧証明書をサーバーが提示し続けています。
                </Text>
              </Callout.Text>
            </Callout.Root>

            <Card size="4" className="checker-card">
              <Box mb="4">
                <Heading as="h2" size="5">
                  FQDNを入力してチェック
                </Heading>
                <Text as="p" size="2" color="gray" mt="1">
                  対象サイトのサーバー証明書を取得し、発行元の中間CAと発行日時から判定します。
                </Text>
              </Box>

              <form onSubmit={handleSubmit} noValidate aria-busy={pending}>
                <label className="field-label" htmlFor={inputId}>
                  確認するFQDN
                </label>
                <div className="form-row">
                  <div className="input-wrap">
                    <TextField.Root
                      id={inputId}
                      name="hostname"
                      className="hostname-input"
                      type="text"
                      inputMode="url"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="example.ac.jp"
                      size="3"
                      value={hostnameInput}
                      onChange={(event) => {
                        setHostnameInput(event.currentTarget.value);
                        if (error) {
                          setError(null);
                        }
                      }}
                      disabled={pending}
                      aria-invalid={error ? 'true' : undefined}
                      aria-describedby={describedBy}
                    />
                    <Text as="p" id={hintId} className="hint">
                      https:// は省略できます。https://example.com:8443 や example.com:8443 の形式で入力でき、ポート省略時は443番にTLS接続して、サーバーが提示している証明書を確認します。
                    </Text>
                    {error && (
                      <Callout.Root
                        id={errorId}
                        color="red"
                        variant="soft"
                        size="1"
                        role="alert"
                        className="error-callout"
                      >
                        <Callout.Icon>
                          <CrossCircledIcon width={14} height={14} aria-hidden="true" />
                        </Callout.Icon>
                        <Callout.Text>{error}</Callout.Text>
                      </Callout.Root>
                    )}
                  </div>
                  <Button
                    type="submit"
                    size="3"
                    className="submit-button"
                    disabled={pending}
                    aria-busy={pending}
                  >
                    {pending ? (
                      <>
                        <Spinner size="2" />
                        チェック中…
                      </>
                    ) : (
                      <>
                        <MagnifyingGlassIcon width={16} height={16} aria-hidden="true" />
                        チェック
                      </>
                    )}
                  </Button>
                </div>
              </form>

              <Box className="result-area" aria-live="polite">
                {result && (
                  <>
                    <Callout.Root
                      color={affected ? 'red' : 'green'}
                      variant="surface"
                      size="3"
                      highContrast
                    >
                      <Callout.Icon>
                        {affected ? (
                          <ExclamationTriangleIcon width={22} height={22} aria-hidden="true" />
                        ) : (
                          <CheckCircledIcon width={22} height={22} aria-hidden="true" />
                        )}
                      </Callout.Icon>
                      <Callout.Text>
                        <Text as="p" size="6" weight="bold" className="verdict-title">
                          {result.verdictLabel}
                        </Text>
                        <Text as="p" size="2">
                          {reasonText(result)}
                        </Text>
                      </Callout.Text>
                    </Callout.Root>

                    <Card size="3" className="details-card">
                      <Flex justify="between" align="start" gap="3" wrap="wrap">
                        <Box>
                          <Text size="1" color="gray" weight="medium">
                            検査したFQDN
                          </Text>
                          <Heading
                            as="h2"
                            size="5"
                            weight="bold"
                            style={{ overflowWrap: 'anywhere' }}
                          >
                            {result.hostname}
                          </Heading>
                        </Box>
                        <Badge
                          color={affected ? 'red' : 'green'}
                          size="2"
                          variant="soft"
                        >
                          {result.verdictLabel}
                        </Badge>
                      </Flex>

                      <Separator size="4" my="4" />

                      <DataList.Root
                        orientation={{ initial: 'vertical', sm: 'horizontal' }}
                        size="2"
                        className="result-data"
                      >
                        <DataList.Item>
                          <DataList.Label>対象の中間CA</DataList.Label>
                          <DataList.Value>
                            {result.matchedCa ? (
                              <Flex align="center" gap="2" wrap="wrap">
                                <Badge color={brandColor(result.matchedCa.brand)}>
                                  {result.matchedCa.brand}
                                </Badge>
                                <Text size="2" weight="medium">
                                  {result.matchedCa.cn}
                                </Text>
                              </Flex>
                            ) : (
                              <Text size="2">対象CAに一致しません</Text>
                            )}
                          </DataList.Value>
                        </DataList.Item>
                        <DataList.Item>
                          <DataList.Label>証明書の発行日時</DataList.Label>
                          <DataList.Value>{formatJst(result.certificate.notBefore)}</DataList.Value>
                        </DataList.Item>
                        <DataList.Item>
                          <DataList.Label>対象期間の境界</DataList.Label>
                          <DataList.Value>
                            {result.matchedCa
                              ? `${result.matchedCa.cutoffJstLabel}より前`
                              : '—'}
                          </DataList.Value>
                        </DataList.Item>
                        {affected && result.matchedCa && (
                          <DataList.Item>
                            <DataList.Label>失効予定日</DataList.Label>
                            <DataList.Value>
                              {REVOCATION_SCHEDULES[result.matchedCa.brand].displayLabel}
                            </DataList.Value>
                          </DataList.Item>
                        )}
                        <DataList.Item>
                          <DataList.Label>有効期限</DataList.Label>
                          <DataList.Value>
                            <Flex align="center" gap="2" wrap="wrap">
                              <Text size="2">{formatJst(result.certificate.notAfter)}</Text>
                              {result.certificate.expired && (
                                <Badge color="orange" variant="soft">
                                  期限切れ
                                </Badge>
                              )}
                            </Flex>
                          </DataList.Value>
                        </DataList.Item>
                        <DataList.Item>
                          <DataList.Label>接続ポート</DataList.Label>
                          <DataList.Value>{result.port}</DataList.Value>
                        </DataList.Item>
                        <DataList.Item>
                          <DataList.Label>接続方式</DataList.Label>
                          <DataList.Value>
                            <Badge color="gray" variant="soft">
                              {result.tlsProtocol}
                            </Badge>
                          </DataList.Value>
                        </DataList.Item>
                        <DataList.Item>
                          <DataList.Label>証明書チェーン</DataList.Label>
                          <DataList.Value>{result.certificate.chainLength} 枚</DataList.Value>
                        </DataList.Item>
                        {result.matchedCa && (
                          <DataList.Item>
                            <DataList.Label>発行元の告知</DataList.Label>
                            <DataList.Value>
                              <Link
                                href={result.matchedCa.noticeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                size="2"
                                className="source-link"
                              >
                                告知を確認
                                <ExternalLinkIcon width={12} height={12} aria-hidden="true" />
                              </Link>
                            </DataList.Value>
                          </DataList.Item>
                        )}
                      </DataList.Root>

                      {result.notes.length > 0 && (
                        <Flex direction="column" gap="2" mt="4">
                          {result.notes.map((note) => (
                            <Callout.Root key={note} color="amber" variant="soft" size="2">
                              <Callout.Icon>
                                <InfoCircledIcon width={14} height={14} aria-hidden="true" />
                              </Callout.Icon>
                              <Callout.Text>{note}</Callout.Text>
                            </Callout.Root>
                          ))}
                        </Flex>
                      )}

                      <details className="tech-details">
                        <summary>技術情報を表示</summary>
                        <DataList.Root orientation="vertical" size="1">
                          <DataList.Item>
                            <DataList.Label>証明書の発行者</DataList.Label>
                            <DataList.Value>
                              <Text
                                size="2"
                                style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
                              >
                                {result.certificate.issuer}
                              </Text>
                            </DataList.Value>
                          </DataList.Item>
                          <DataList.Item>
                            <DataList.Label>中間CA証明書のSubject CN</DataList.Label>
                            <DataList.Value>
                              {result.certificate.intermediateSubjectCn ?? '取得できません'}
                            </DataList.Value>
                          </DataList.Item>
                          <DataList.Item>
                            <DataList.Label>リーフ証明書のSubject</DataList.Label>
                            <DataList.Value>
                              <Text
                                size="2"
                                style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
                              >
                                {result.certificate.subject}
                              </Text>
                            </DataList.Value>
                          </DataList.Item>
                          <DataList.Item>
                            <DataList.Label>シリアル番号</DataList.Label>
                            <DataList.Value>
                              <Code size="1" className="wrap-code">
                                {result.certificate.serialNumber}
                              </Code>
                            </DataList.Value>
                          </DataList.Item>
                          <DataList.Item>
                            <DataList.Label>SHA-256フィンガープリント</DataList.Label>
                            <DataList.Value>
                              <Code size="1" className="wrap-code">
                                {result.certificate.fingerprintSha256}
                              </Code>
                            </DataList.Value>
                          </DataList.Item>
                          <DataList.Item>
                            <DataList.Label>確認日時</DataList.Label>
                            <DataList.Value>{formatJst(result.checkedAt)}</DataList.Value>
                          </DataList.Item>
                        </DataList.Root>
                      </details>
                    </Card>
                  </>
                )}
              </Box>
            </Card>

            <section className="section" aria-labelledby="how-it-works-heading">
              <Heading as="h2" size="5" id="how-it-works-heading" className="section-heading">
                判定のしくみ
              </Heading>
              <Text as="p" className="section-lead">
                Cloudflare Workerが対象サイトへ直接TLS接続し、Chromeなどのブラウザーを介さずに判定します。
              </Text>
              <Grid columns={{ initial: '1', sm: '3' }} gap="3" className="steps">
                <Card size="2" className="step-card">
                  <Flex align="center" gap="2" mb="3">
                    <span className="step-number">1</span>
                    <Text as="p" className="step-title">
                      サーバー証明書を取得
                    </Text>
                  </Flex>
                  <Text as="p" className="step-text">
                    対象FQDNの指定ポート（省略時は443番）へTLS 1.2またはTLS 1.3で接続し、サーバーが提示した証明書チェーンを取得します。
                  </Text>
                </Card>
                <Card size="2" className="step-card">
                  <Flex align="center" gap="2" mb="3">
                    <span className="step-number">2</span>
                    <Text as="p" className="step-title">
                      対象の中間CAを確認
                    </Text>
                  </Flex>
                  <Text as="p" className="step-text">
                    リーフ証明書のissuerに含まれるCNが、Bugzilla 2096366に記載された対象の中間CAかを判定します。
                  </Text>
                </Card>
                <Card size="2" className="step-card">
                  <Flex align="center" gap="2" mb="3">
                    <span className="step-number">3</span>
                    <Text as="p" className="step-title">
                      発行日時と境界を比較
                    </Text>
                  </Flex>
                  <Text as="p" className="step-text">
                    証明書のnotBeforeを、発行元CAごとの対象期間の境界と比較します。境界より前なら「再発行が必要」と表示します。
                  </Text>
                </Card>
              </Grid>
            </section>

            <section className="section" aria-labelledby="affected-ca-heading">
              <Heading as="h2" size="5" id="affected-ca-heading" className="section-heading">
                対象となる中間CA
              </Heading>
              <Text as="p" className="section-lead">
                サーバー証明書の判定に使う中間CAは13件です。証明書の発行日時が、それぞれの境界より前の場合に対象となります。
              </Text>
              <details className="ca-details">
                <summary>対象となるサーバー証明書用の中間CA（{TLS_CAS.length}件）を表示</summary>
                <Box className="ca-table-wrap">
                  <Table.Root variant="surface" size="2">
                    <Table.Header>
                      <Table.Row>
                        <Table.ColumnHeaderCell>ブランド</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>中間CA名（CN）</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>発行日時の境界（JST）</Table.ColumnHeaderCell>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {TLS_CAS.map((ca) => (
                        <Table.Row key={ca.cn}>
                          <Table.RowHeaderCell>
                            <Badge color={brandColor(ca.brand)}>{ca.brand}</Badge>
                          </Table.RowHeaderCell>
                          <Table.Cell>
                            <Code size="1" className="wrap-code">
                              {ca.cn}
                            </Code>
                          </Table.Cell>
                          <Table.Cell>
                            <Text size="2">{ca.cutoffJstLabel}より前</Text>
                          </Table.Cell>
                        </Table.Row>
                      ))}
                    </Table.Body>
                  </Table.Root>
                </Box>
                <Text as="span" className="ca-note">
                  JPRSの6CAはJPRS告知の23:00 JST、それ以外は各告知の19:57 JSTを境界としています。JPRSはSECOMのBugzilla記載（19:57 JST）と差があるため、安全側の23:00 JSTで判定します。S/MIME用の中間CA（2件）はこのサイトチェッカーの対象外です。
                </Text>
              </details>
            </section>

            <section className="section" aria-labelledby="schedule-heading">
              <Heading as="h2" size="5" id="schedule-heading" className="section-heading">
                失効スケジュール
              </Heading>
              <Text as="p" className="section-lead">
                JPRSは2026年12月18日付で失効スケジュールを変更しました。SECOMの公開告知とNII UPKIのお知らせは
                {INCIDENT_DEADLINE_LABEL}のままです（2026年12月19日時点）。
              </Text>
              <Card size="3">
                <Box className="ca-table-wrap">
                  <Table.Root variant="surface" size="2">
                    <Table.Header>
                      <Table.Row>
                        <Table.ColumnHeaderCell>ブランド</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>失効予定日</Table.ColumnHeaderCell>
                        <Table.ColumnHeaderCell>対象</Table.ColumnHeaderCell>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {REVOCATION_BRANDS.flatMap((brand) =>
                        REVOCATION_SCHEDULES[brand].entries.map((entry) => (
                          <Table.Row key={`${brand}-${entry.dateLabel}`}>
                            <Table.RowHeaderCell>
                              <Badge color={brandColor(brand)}>{brand}</Badge>
                            </Table.RowHeaderCell>
                            <Table.Cell>
                              <Text size="2" weight="medium">
                                {entry.dateLabel}
                              </Text>
                            </Table.Cell>
                            <Table.Cell>
                              <Text size="2">{entry.condition}</Text>
                            </Table.Cell>
                          </Table.Row>
                        ))
                      )}
                    </Table.Body>
                  </Table.Root>
                </Box>
                <Flex direction="column" gap="2" mt="3">
                  {REVOCATION_BRANDS.flatMap((brand) =>
                    REVOCATION_SCHEDULES[brand].notes.map((note) => (
                      <Callout.Root key={note} color="amber" variant="soft" size="1">
                        <Callout.Icon>
                          <InfoCircledIcon width={14} height={14} aria-hidden="true" />
                        </Callout.Icon>
                        <Callout.Text>{note}</Callout.Text>
                      </Callout.Root>
                    ))
                  )}
                </Flex>
              </Card>
            </section>

            <section className="section" aria-labelledby="cautions-heading">
              <Heading as="h2" size="5" id="cautions-heading" className="section-heading">
                注意事項
              </Heading>
              <Card size="3">
                <ul className="notice-list">
                  <li>
                    CDNやリバースプロキシがTLSを終端している場合、オリジンサーバーの証明書ではなく、CDN等が提示する証明書を判定します。
                  </li>
                  <li>
                    CloudflareでプロキシされたFQDNは、Cloudflare WorkerのTCP接続制限（Cloudflare IP宛の接続不可）により判定できない場合があります。
                  </li>
                  <li>
                    証明書チェーンの信頼性検証や、失効状態（OCSP/CRL）の確認は行いません。検査時点で対象サイトがTLS接続で提示したリーフ証明書の発行元と有効期間開始日時を確認します。
                  </li>
                  <li>
                    TLS 1.2またはTLS 1.3で接続できる公開FQDNのみ対応しています。ポートは1〜65535で指定でき、省略時は443番です。IPv4/IPv6アドレス、パスを含むURLは指定できません。
                  </li>
                  <li>
                    すでに有効期限が切れている証明書には注記を表示します。失効の実施時刻は発行元によって指定できないため、対象と判定された場合は早めに再発行してください。
                  </li>
                  <li>
                    表示する判定は公開情報に基づく参考情報です。最終的な対象可否は、各発行元の案内や発行済み証明書一覧で確認してください。
                  </li>
                </ul>
              </Card>
            </section>

            <section className="section" aria-labelledby="sources-heading">
              <Heading as="h2" size="5" id="sources-heading" className="section-heading">
                公式情報
              </Heading>
              <div className="sources">
                {INCIDENT_SOURCES.map((source) => (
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
          <Container size="3" px={{ initial: '4', sm: '5' }}>
            <div className="footer-row">
              <Text as="p" className="footer-meta">
                データ更新: {INCIDENT_UPDATED_LABEL} ・ 失効予定日:{' '}
                {INCIDENT_DEADLINE_SUMMARY_LABEL}
              </Text>
              <Flex gap="4" wrap="wrap" align="center">
                <Link href="/analysis/" weight="medium" className="footer-link">
                  事後分析レポート（/analysis/）
                </Link>
                <Link
                  href={REPOSITORY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-link"
                >
                  ソースコード（GitHub）
                  <ExternalLinkIcon width={12} height={12} aria-hidden="true" />
                </Link>
              </Flex>
            </div>
            <Text as="p" className="footer-disclaimer">
              本ツールは、公開情報をもとに作成した非公式のチェッカーです。セコムトラストシステムズ株式会社、国立情報学研究所、株式会社日本レジストリサービスとは関係ありません。
            </Text>
          </Container>
        </footer>
      </div>
    </Theme>
  );
}
