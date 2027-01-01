# SECOM サーバー証明書 再発行チェッカー & 事後分析レポート

SECOM Trust Systems のシリアル番号生成不備（[Mozilla Bugzilla 2096366](https://bugzilla.mozilla.org/show_bug.cgi?id=2096366) / [Bugzilla 2104473](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473)）により失効対象となった **SSL/TLS サーバー証明書** を実際の TLS 接続で確認するチェッカー（`/`）と、失効完了後の全体傾向をまとめた**インシデント事後分析レポート**（`/analysis/`）です。

- **トップページ（チェッカー）:** https://secom-cert-reissue-checker.yuuturn5.workers.dev/
  - FQDN を入力して「チェック」を押すと、Cloudflare Worker が対象サイトの指定ポート（省略時は 443 番）へ直接 TLS 接続し、失効対象の旧証明書が現在もサーバー上に残っていないかを判定します。
- **事後分析レポート:** https://secom-cert-reissue-checker.yuuturn5.workers.dev/analysis/
  - **13中間CA × 10ドメイン分野の影響構造**（`analysis/bugzilla-2096366-tls/`：CT一致 57,101件・未ペアprecert 26,716件）
  - **CRL / OCSP 56回定点観測による失効推移**（`analysis/revocation-observation/`：12/19・12/22・12/26の3段階失効波、公式報告との秒単位照合、失効理由コード分析）
  - **失効完了後の更新・他社CA移行調査**（`analysis/post-revocation-survey/`：有効期限内FQDN 1,572件の層化TLS実測による同一CA更新・新世代CA移行・GlobalSign一時切替DV / Let's Encrypt等への移行・OV→DV変化・2027年3月/7月の満了集中分析）

![チェック結果の例](docs/screenshot.png)

> 本ツールは公開情報をもとに作成した非公式のチェッカーです。セコムトラストシステムズ株式会社、国立情報学研究所、株式会社日本レジストリサービスとは関係ありません。

## 判定ルール

1. リーフ証明書の issuer DN から CN を取り出す。
2. CN が Bugzilla 2096366 に記載された対象中間 CA のいずれかに一致するか確認する。
3. 一致した CA について、証明書の `notBefore` がその CA の境界日時より **厳密に前** なら「再発行が必要」とする。
4. 中間 CA が対象外、または `notBefore` が境界以降なら「問題なし」とする。

対象証明書の失効予定日は、発行元や証明書の利用状況によって異なります。JPRS は 2026年12月18日付でスケジュールを変更し、ACME対応版で発行されたものと、従来版で再発行・更新発行が完了しているものは **2026年12月19日（土）**、それ以外の従来版は **2026年12月22日（火）**、人命・重要インフラ等への重大な影響が確認できたものは **2026年12月26日（土）** に失効すると案内しています。SECOM（セコムパスポート）の公開告知と NII UPKI のお知らせは **2026年12月19日（土）** のままです（SECOM は Mozilla Bugzilla 2104473 の 2026年12月18日更新で、人命・重要インフラ等に該当する証明書を 2026年12月26日（土）まで延期する場合があるとしています）。

このチェッカーはサーバーが提示した証明書の issuer と notBefore のみを確認しており、発行版（ACME対応版・従来版）や再発行の完了状況、人命・重要インフラ等への影響は判別できません。そのため、対象と判定された場合は、最も早い **2026年12月19日（土）** までの再発行・入れ替えを推奨します。失効処理の実施時刻は発行元によって指定できません。

### 対象中間 CA と境界

Bugzilla 2096366 に記載された 15 件の中間 CA を扱っています。このうちサイトチェッカーで通常使用されるサーバー証明書用は 13 件です。

| ブランド | 中間 CA 名（CN） | 種別 | 境界（JST） |
| --- | --- | --- | --- |
| SECOM | SECOM Passport for Web SR 3.0 CA | TLS | 2026-11-05 19:57 より前 |
| SECOM | SECOM Passport for Web OV RSA CA 2024 | TLS | 2026-11-05 19:57 より前 |
| SECOM | SECOM Passport for Web OV ECC CA 2024 | TLS | 2026-11-05 19:57 より前 |
| JPRS | JPRS Organization Validation Authority - G4 | TLS | 2026-11-05 23:00 より前 |
| JPRS | JPRS Domain Validation Authority - G4 | TLS | 2026-11-05 23:00 より前 |
| JPRS | JPRS OV RSA CA 2024 G1 | TLS | 2026-11-05 23:00 より前 |
| JPRS | JPRS OV ECC CA 2024 G1 | TLS | 2026-11-05 23:00 より前 |
| JPRS | JPRS DV RSA CA 2024 G1 | TLS | 2026-11-05 23:00 より前 |
| JPRS | JPRS DV ECC CA 2024 G1 | TLS | 2026-11-05 23:00 より前 |
| NII | NII Open Domain CA - G8 RSA | TLS | 2026-11-05 19:57 より前 |
| NII | NII Open Domain CA - G8 ECC | TLS | 2026-11-05 19:57 より前 |
| NII | NII Open Domain CA - G7 RSA | TLS | 2026-11-05 19:57 より前 |
| NII | NII Open Domain CA - G7 ECC | TLS | 2026-11-05 19:57 より前 |
| SECOM | SECOM Passport for PublicID SMIME RSA CA 2023 | S/MIME | 2026-11-05 22:00 より前 |
| SECOM | SECOM Passport for PublicID SMIME RSA CA 2024 | S/MIME | 2026-11-05 22:00 より前 |

**JPRS の境界について:** SECOM の Bugzilla には TLS 環境の是正完了が 2026-11-05 19:57 JST と記載されていますが、JPRS の告知は 2026-11-05 23:00 JST より前を対象としています。このツールは JPRS の告知を優先して 23:00 JST を境界とし、19:57〜23:00 JST に発行された JPRS 証明書には安全側の判定である旨を注記します。S/MIME 用の 2 中間 CA はサイトチェックの主対象ではありませんが、発見した場合は同じルールで判定します。

## チェック方法の詳細

Cloudflare Workers の `fetch()` や `cloudflare:sockets` の TLS 接続からは、ピア証明書を取得できません。そこで Worker は `cloudflare:sockets` でプレーン TCP を開き、`worker/tls/client.ts` で TLS ハンドシェイクを自分で行います。

- **TLS 1.2** — ServerHello の後に平文で送られる Certificate メッセージからチェーンを取得
- **TLS 1.3** — ECDH（secp256r1）の key share からハンドシェイクトラフィックキーを導出し、暗号化された Certificate メッセージを復号
- 対応 TLS は 1.2 と 1.3、鍵交換は secp256r1 の P-256 key share のみ
- サーバー証明書の署名検証、ルート CA までの信頼検証、OCSP/CRL の確認は行わない
- ハンドシェイクは Certificate を受け取った時点で終了し、接続を閉じる
- 証明書の issuer/notBefore は Workers の `node:crypto` の `X509Certificate` で解析

## 制約と注意事項

- 対象は公開 FQDN です。ポートは 1〜65535 の範囲で指定でき、省略時は 443 番に接続します。SNI にはポートを除いた FQDN を使います。IPv4/IPv6 アドレス、パスを含む URL は指定できません。
- TLS 1.2 または TLS 1.3 に対応している必要があります。TLS 1.3 で secp256r1 以外の key share を要求する HelloRetryRequest には対応していません。
- CDN やリバースプロキシが TLS を終端している場合、オリジン証明書ではなく CDN 等が提示する証明書を判定します。
- **Cloudflare でプロキシされた FQDN** は、Cloudflare Worker の outbound TCP 制限（Cloudflare IP レンジ宛の接続不可）により判定できない場合があります。この場合はエラーになります。
- 証明書チェーンの信頼性は検証しません。検査時点でサーバーが提示したリーフ証明書の issuer と有効期間開始日時のみを見ます。
- 有効期限切れの証明書には注記を表示しますが、インシデントの対象期間判定は `notBefore` で行います。失効済みかどうかは OCSP/CRL を確認していません。
- 判定は公開情報に基づく参考情報です。最終的な対象可否は、各発行元の案内や発行済み証明書一覧で確認してください。

## 技術構成

- **Astro 7 + @astrojs/cloudflare** — ページを prerender し、Cloudflare adapter で Build Output を生成
- **React 19 + Radix UI Themes 3** — フォーム、ボタン、カード、Callout、DataList、Table などのアクセシブルな UI
- **Cloudflare Workers** — `worker/index.ts` が `/api/check` と `/api/health` を処理し、それ以外のリクエストは Astro の Cloudflare handler に委譲
- **Cloudflare CLI (`cf`)** — `cf build` / `cf deploy` で Worker と静的アセットをビルド・デプロイ
- **Vitest 5** — 判定ロジック、X.509 解析、TLS 1.2/1.3 のローカルサーバーを使ったチェーン取得、HTTP ハンドラーのテスト

リクエストボディは 4 KiB に制限し、`Content-Type: application/json` を必須にしています。ブラウザー以外のクロスオリジン読み取りを許可する CORS ヘッダーは返しません。HTML の入力値は React のテキストとして描画します。

SVGO の推移依存にある既知の脆弱性を解消するため、`package.json` の `overrides` で `css-what` を 8.1.0 以上に固定しています。

## API

### `POST /api/check`

リクエスト:

```json
{ "hostname": "www.example.ac.jp:8443" }
```

`hostname` にはポートを `:8443` のように付けて指定できます。`https://` スキーム付きの入力にも対応しています。ポートを省略すると 443 番に接続します。

成功時は `200` と判定結果を返します。対象証明書でも `200` です。

```json
{
  "ok": true,
  "hostname": "www.example.ac.jp",
  "port": 443,
  "verdict": "reissue-required",
  "verdictLabel": "再発行が必要",
  "reason": "affected-ca-before-cutoff",
  "matchedCa": {
    "cn": "NII Open Domain CA - G8 RSA",
    "brand": "NII",
    "certificateType": "TLS",
    "cutoffUtc": "2026-11-05T10:57:00.000Z",
    "cutoffJstLabel": "2026年11月5日 19:57 JST",
    "noticeUrl": "https://certs.nii.ac.jp/news/20261212"
  },
  "notes": [],
  "certificate": {
    "issuer": "C=JP\nO=SECOM Trust Systems Co., Ltd.\nCN=NII Open Domain CA - G8 RSA",
    "issuerCn": "NII Open Domain CA - G8 RSA",
    "issuerOrganization": "SECOM Trust Systems Co., Ltd.",
    "subject": "CN=www.example.ac.jp",
    "subjectCn": "www.example.ac.jp",
    "notBefore": "2026-01-01T00:00:00.000Z",
    "notAfter": "2027-04-01T00:00:00.000Z",
    "serialNumber": "0123456789ABCDEF",
    "fingerprintSha256": "AA:BB:...",
    "chainLength": 3,
    "intermediateSubjectCn": "NII Open Domain CA - G8 RSA",
    "expired": false
  },
  "tlsProtocol": "TLS 1.3",
  "checkedAt": "2026-12-15T00:00:00.000Z"
}
```

`reason` は次のいずれかです。

| reason | 意味 |
| --- | --- |
| `affected-ca-before-cutoff` | 対象 CA に一致し、発行日時が境界より前 |
| `affected-ca-after-cutoff` | 対象 CA に一致するが、発行日時が境界以降 |
| `issuer-not-affected` | issuer CN が対象 CA に一致しない |

失敗時は `{ "ok": false, "code": "...", "error": "..." }` を返します。主なコードは `INVALID_HOSTNAME`（400）、`BAD_REQUEST`（400）、`PAYLOAD_TOO_LARGE`（413）、`TLS_TIMEOUT`（504）、`TLS_CONNECTION_FAILED`（502）、`TLS_UNSUPPORTED`（502）、`TLS_HANDSHAKE_FAILED`（502）、`CERTIFICATE_PARSE_FAILED`（502）、`INTERNAL_ERROR`（500）です。

### `GET /api/health`

Worker の起動確認用です。`{ "ok": true, "service": "secom-cert-reissue-checker", "now": "..." }` を返します。

## 開発

Node.js 22.23.4 以上（動作確認は Node.js 24）が必要です。

```bash
npm install

# Cloudflare Workers ランタイムで UI と API をローカル実行する
npm run dev

# 型と Astro ファイルのチェック、テスト、ビルド
npm run check
npm test
npm run build

# Build Output の検証（デプロイなし）
npm run deploy:dry-run
```

`npm run dev` は `cf dev` を実行し、Astro の Cloudflare adapter を通じて UI と API Worker を同じ Workers ランタイムで起動します。既定では `http://localhost:4321` で待ち受けます。`npm run build` は `cf build` を実行し、`.cloudflare/output/v1/` に Build Output を生成します。`npm run check` と `npm run typecheck` は先に `cf workers types` で型を生成します。

テスト用の証明書と秘密鍵は `tests/fixtures/` にあります。テスト専用で、対応する CA は実際の SECOM とは無関係です。秘密鍵を本番や実サイトの検証に使わないでください。

## Cloudflare Workers へのデプロイ

GitHub の `main` ブランチへ push すると、Cloudflare Workers Builds が Cloudflare 上でビルドとデプロイを実行します。Workers Builds の Git 接続とビルド設定は Cloudflare 側で管理し、Worker の設定は [cloudflare.config.ts](cloudflare.config.ts) に、Astro の設定は [astro.config.mjs](astro.config.mjs) にあります。

- 対象リポジトリ: `yuuturn/chek-certificate-secom-revoke`
- 対象ブランチ: `main`
- ビルドコマンド: `npm run build`（`cf build`）
- デプロイコマンド: `npx cf deploy --prebuilt`

初回は Cloudflare ダッシュボードの Workers & Pages → 対象 Worker → Settings → Builds から GitHub を接続し、上記のビルド／デプロイコマンドを設定します。デプロイには Cloudflare のビルドトークンを使用します。

手元から手動でデプロイする場合は、Cloudflare CLI の認証情報を用意してから、リポジトリのルートで実行します。

```bash
npx cf auth login
npm run deploy
```

または、Workers Scripts の編集権限がある API トークンを `CLOUDFLARE_API_TOKEN` に、対象アカウントを `CLOUDFLARE_ACCOUNT_ID` に設定して `npm run deploy` を実行します。

- Worker 名: `secom-cert-reissue-checker`
- Astro が prerender した静的ファイルを `ASSETS` binding として配信
- `cloudflare.config.ts` の `assets.runWorkerFirst` で `/api/*` を Worker にルーティング
- Worker のエントリーは `worker/index.ts`
- 現在の公開 URL は https://secom-cert-reissue-checker.yuuturn5.workers.dev です
- 独自ドメインは Cloudflare ダッシュボードで追加できます

本番運用では、任意の FQDN に接続する検査 API であるため、Cloudflare の Rate Limiting や Turnstile などで公開範囲・呼び出し頻度を制御することを検討してください。

## GitHub のセキュリティ設定

リポジトリの公開後に、GitHub Security Lab の [`gh secure`](https://github.com/GitHubSecurityLab/gh-secure) でブランチ保護、脆弱性報告、秘密スキャン、Dependabot、CodeQL を有効化しています。

```bash
gh secure --repo yuuturn/chek-certificate-secom-revoke --yes
gh secure status --repo yuuturn/chek-certificate-secom-revoke
```

## 公式情報

- [Mozilla Bugzilla 2096366 — SECOM: Predictable subscriber certificate serial numbers](https://bugzilla.mozilla.org/show_bug.cgi?id=2096366)
- [Mozilla Bugzilla 2104473 — SECOM: Delayed revocation of TLS and S/MIME subscriber certificates with predictable serial numbers](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473)
- [セコムトラストシステムズ — SSL/TLS サーバー証明書の一部におけるシリアル番号生成の不備と失効・切り替えのお願い（2026.12.12）](https://www.secomtrust.net/topics/2026/901277bb7b46884c55d60beaa938d94934c55b5a/)
- [NII UPKI 電子証明書発行サービス — 証明書の失効と再発行のお願い（2026-12-12）](https://certs.nii.ac.jp/news/20261212)
- [NII UPKI 電子証明書発行サービス — 12月19日（土）の証明書失効に向けた、入れ替えの最終確認のお願い（2026-12-17）](https://certs.nii.ac.jp/news/20261217)
- [JPRS — サーバー証明書のシリアル番号に関するインシデントに伴う失効対応（2026-12-13、2026-12-18更新）](https://jprs.jp/pubcert/info/notice/20261213-certificate-reissue.html)

## 調査資料

2026-12-16 時点で、Bugzilla 2096366 の `TLS.zip` に収録された 152,917 件の SHA-256 を crt.sh と ctlogs.dev で照合した調査結果を [analysis/bugzilla-2096366-tls/summary.md](analysis/bugzilla-2096366-tls/summary.md) に置いています。

- TLS.txt の SHA-256: 152,917 件
- Common Name を取得できた件数: **57,101 件**（crt.sh 57,094 件、[ctlogs.dev](https://ctlogs.dev/) 7 件）
- 未取得: 95,816 件
- ユニーク Common Name: 55,747 件
- 取得元: [crt.sh](https://crt.sh/) の公開 PostgreSQL リードレプリカ、[ctlogs.dev](https://ctlogs.dev/)（無料プラン）

無料プランのクレジット上限と、CT 上に最終証明書が存在しない証明書があるため、全件の Common Name は取得できていません。調査の制約とファイル一覧は [summary.md](analysis/bugzilla-2096366-tls/summary.md) を参照してください。

## ディレクトリ構成

```text
.
├── src/                     # Astro / React / Radix UI
│   ├── components/Checker.tsx
│   ├── layouts/Layout.astro
│   ├── pages/index.astro
│   └── styles/global.css
├── shared/                  # フロントと Worker で共有するルール
│   ├── dn.ts                # issuer DN の CN/O 抽出
│   ├── hostname.ts          # FQDN の正規化と検証
│   ├── incident.ts          # 対象 CA、境界、判定
│   └── types.ts
├── worker/
│   ├── index.ts             # Worker エントリー
│   ├── http.ts              # API ルーティングと入力検証
│   ├── check-core.ts        # 判定の組み立て
│   ├── check.ts             # cloudflare:sockets を使う既定の入口
│   ├── parse.ts             # node:crypto による X.509 解析
│   ├── cf-connector.ts      # cloudflare:sockets アダプター
│   └── tls/client.ts        # TLS 1.2/1.3 の Certificate 取得
├── tests/                   # Vitest のテストとテスト用証明書
├── analysis/                # 調査資料
│   └── bugzilla-2096366-tls/ # TLS.zip の CN 調査結果
├── public/                  # favicon、_headers
├── cloudflare.config.ts     # Worker 設定とバインディング
└── astro.config.mjs         # Astro と Cloudflare adapter の設定
```
