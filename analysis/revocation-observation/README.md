# 中間CAの失効スナップショット観測（CRL / OCSP）

最終更新: 2026-12-20 16:31 JST
最新スナップショット: 2026-12-20 14:00:02 JST（`snapshots/20261220T050002Z/`）
初回スナップショット: 2026-12-19 20:15:53 JST（`snapshots/20261219T111553Z/`）

## 結論

- **可能**。Bugzilla 2096366 のTLS対象中間CA 13件について、CRLとOCSPを取得し、時刻付きで保存するコレクターを追加した。
- 初回から最新スナップショットまで、**新たに失効が追加されたシリアルは0件**。12月19日の大規模失効は維持されている。
- 2026-12-19（JST）に失効が記録された中間CAは **10/13件**、合計 **87,846件**（本件以外の失効も含む）。
- 2026-12-20（JST）の新規失効は **0件**（14:00 JST時点）。CRLから一部のシリアルが削除されたため、失効総数は一部の中間CAで減少した。
- プローブ17件は **9件がREVOKED、8件がGOOD**で初回から変化なし。CRLの掲載状況とOCSPの状態は17件すべてで一致した。
- JPRSのG4系プローブではGOODが残っており、12月22日・26日の段階的失効待ちの状態。
- 最新スナップショットのCRLの`thisUpdate`は **2026-12-20 13:34〜13:49 JST**。

詳細は最新の [summary.md](snapshots/20261220T050002Z/summary.md) と初回の [summary.md](snapshots/20261219T111553Z/summary.md) を参照。

## CRL集計（最新スナップショット: 2026-12-20 14:00:02 JST）

CRLは中間CAが発行する全失効証明書を含む。下の「最新失効総数」には本件インシデント以外の失効も含まれる。

| ブランド | 中間CA | 最新失効総数 | 11/5以降 | 12/19失効 | 12/20失効 | CRL thisUpdate(JST) |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| JPRS | JPRS Domain Validation Authority - G4 | 7,772 | 7,354 | 6,663 | 0 | 2026-12-20 13:49:03 |
| JPRS | JPRS Organization Validation Authority - G4 | 639 | 615 | 599 | 0 | 2026-12-20 13:34:02 |
| JPRS | JPRS DV RSA CA 2024 G1 | 54,829 | 54,458 | 52,297 | 0 | 2026-12-20 13:34:06 |
| JPRS | JPRS OV RSA CA 2024 G1 | 2,096 | 2,087 | 1,978 | 0 | 2026-12-20 13:34:04 |
| JPRS | JPRS DV ECC CA 2024 G1 | 0 | 0 | 0 | 0 | 2026-12-20 13:34:08 |
| JPRS | JPRS OV ECC CA 2024 G1 | 0 | 0 | 0 | 0 | 2026-12-20 13:34:05 |
| SECOM | SECOM Passport for Web SR 3.0 CA | 2,715 | 2,651 | 2,648 | 0 | 2026-12-20 13:49:02 |
| SECOM | SECOM Passport for Web OV RSA CA 2024 | 5,126 | 5,053 | 5,004 | 0 | 2026-12-20 13:49:09 |
| SECOM | SECOM Passport for Web OV ECC CA 2024 | 10 | 8 | 0 | 0 | 2026-12-20 13:49:10 |
| NII | NII Open Domain CA - G8 RSA | 18,708 | 18,260 | 17,224 | 0 | 2026-12-20 13:49:11 |
| NII | NII Open Domain CA - G8 ECC | 310 | 300 | 280 | 0 | 2026-12-20 13:49:12 |
| NII | NII Open Domain CA - G7 RSA | 1,230 | 1,171 | 1,032 | 0 | 2026-12-20 13:49:01 |
| NII | NII Open Domain CA - G7 ECC | 154 | 133 | 121 | 0 | 2026-12-20 13:49:02 |

- 「12/19失効」は最新CRLに残っている12/19の失効件数。「12/20失効」は0件。
- 失効総数は初回から一部で減少した。新規失効ではなく、CRLからのシリアル削除による。JPRS DV RSA 2024は-12、SECOM SR3は-1、SECOM OV RSAは-5、NII G8 RSAは-10。
- JPRSのDV RSA 2024は、2026-11-05以降の失効が54,458件と大きい。12/19だけで52,297件。
- JPRS ECC 2件、SECOM OV ECC 1件は12/19の新規失効が0件。SECOM OV ECCはCRL全体でも10件（11/5以降8件）。
- 失効総数・11/5以降の件数は本件以外の失効を含むため、**affected証明書だけの件数ではない**。

### 初回からの変化（2026-12-19 20:15:53 JST → 2026-12-20 14:00:02 JST）

| 中間CA | 失効総数（初回→最新） | 差分 | 11/5以降（初回→最新） | 新規失効 |
| --- | --- | ---: | --- | ---: |
| JPRS DV RSA CA 2024 G1 | 54,841 → 54,829 | -12 | 54,458 → 54,458 | 0 |
| SECOM Passport for Web SR 3.0 CA | 2,716 → 2,715 | -1 | 2,651 → 2,651 | 0 |
| SECOM Passport for Web OV RSA CA 2024 | 5,131 → 5,126 | -5 | 5,056 → 5,053 | 0 |
| NII Open Domain CA - G8 RSA | 18,718 → 18,708 | -10 | 18,270 → 18,260 | 0 |
| その他9件 | 変更なし | 0 | 変更なし | 0 |

- 初回を除く10スナップショットすべてで、前回から追加された失効シリアルは0件。
- 削除は12/20 02:00 JST以降のスナップショットで観測された。

## プローブ証明書（OCSP）

| 発行CA | プローブ数 | OCSP結果（2026-12-20 14:00 JST時点） |
| --- | ---: | --- |
| JPRS Domain Validation Authority - G4 | 6 | GOOD 5、REVOKED 1（`www.sgshop.jp`） |
| JPRS Organization Validation Authority - G4 | 2 | GOOD 2 |
| JPRS DV RSA CA 2024 G1 | 2 | REVOKED 2 |
| SECOM Passport for Web SR 3.0 CA | 1 | GOOD 1 |
| SECOM Passport for Web OV RSA CA 2024 | 2 | REVOKED 2 |
| NII Open Domain CA - G7 RSA | 1 | REVOKED 1 |
| NII Open Domain CA - G7 ECC | 1 | REVOKED 1 |
| NII Open Domain CA - G8 RSA | 2 | REVOKED 2 |

- プローブは初回取得時に旧証明書を提示していたホストを選び、TLSで取得したリーフ証明書と発行CA証明書を保存したもの。以後はホストが証明書を更新しても、保存済みのシリアルの失効状態を追跡できる。
- プローブ17件の状態は初回から変わっていない。JPRSのGOODプローブは12/22・26の失効予定を追跡する。
- プローブのないCAは、旧証明書を提示するホストを確認できなかったため、CRL集計のみ。対象は JPRS OV RSA CA 2024 G1、JPRS DV ECC CA 2024 G1、JPRS OV ECC CA 2024 G1、SECOM Passport for Web OV ECC CA 2024、NII Open Domain CA - G8 ECC。
- 全17件のプローブと完全なOCSP結果は [最新スナップショットのsummary.md](snapshots/20261220T050002Z/summary.md) を参照。

## 出力ファイル

```text
analysis/revocation-observation/
├── README.md
├── cas.json                  # 対象中間CAとCRL/OCSP/発行CA証明書URL
├── probes.json               # OCSPで追跡するホストと発行CA
├── collect.py                # 取得・検証・差分・レポート生成
├── run-and-push.sh           # 取得・commit・push・PR作成・代理mergeの自動実行
├── PR_BODY.md                # 自動実行で作成するPRの本文
├── probes/<host>/
│   ├── leaf.der             # TLSで取得したリーフ証明書
│   ├── issuer.der           # 発行CA証明書
│   └── ocsp.der             # 最新のOCSP応答
├── history/
│   ├── crl-history.csv       # 実行ごとのCRL集計
│   └── ocsp-history.csv      # 実行ごとのプローブOCSP結果
└── snapshots/<UTC時刻>/
    ├── manifest.json         # 取得時刻・HTTPヘッダ・CRL/OCSP検証結果・前回比
    ├── summary.md            # 集計表
    ├── crls/<slug>.crl.gz    # 取得したCRL（gzip）
    ├── issuers/<slug>.der    # 検証に使った発行CA証明書
    ├── ocsp/<host>.der       # そのスナップショットのOCSP応答
    └── new-revocations/      # 前回から増えたシリアル（差分がある場合）
```

- 現在 **11スナップショット**（2026-12-19 20:15:53 JST〜2026-12-20 14:00:02 JST）。初回は `snapshots/20261219T111553Z/`、最新は `snapshots/20261220T050002Z/`。
- 定期実行により3時間ごとにスナップショットとPRが作成・代理mergeされている。
- `snapshots/<id>/ocsp/` は3回目以降のスナップショットから保存する。初回・2回目の生OCSP応答は `probes/<host>/ocsp.der`（最新のみ）にあり、manifestの`response_sha256`に取得時のハッシュを記録している。
- `manifest.json` には、CRLの`thisUpdate`/`nextUpdate`、HTTPの`Last-Modified`/`ETag`/`Age`、失効日ごとの件数、CRL署名検証結果、OCSPの`producedAt`/`thisUpdate`/`nextUpdate`、応答者証明書の検証結果を記録している。
- `history/crl-history.csv` と `history/ocsp-history.csv` は実行ごとに追記される。

## 再実行

```bash
python3 analysis/revocation-observation/collect.py
```

- 実行のたびに `snapshots/<UTC時刻>/` を作成し、前回スナップショットとのシリアル差分を計算する。
- プローブは初回に取得した証明書を保存して使う。ホストの現在の証明書を取得し直す場合は `--refresh-probes`。
- プローブを取得しない場合は `--no-probes`。
- `cas.json` にCAを追加でき、`probes.json` にホストと発行CAの組を追加できる。
- 依存: Python 3.11以降、`requests`、`cryptography`。

定期観測の目安:

- 12/19〜12/26は1〜4時間ごと。12/22と12/26の前後は短めに。
- 1回のスナップショットは約2.1MB（CRL 13件）。高頻度に実行する場合はリポジトリ容量に注意し、必要なら古いスナップショットを整理する。
- CRLの`thisUpdate`と`Last-Modified`が更新されているかを見る。JPRSはCloudFront経由で、初回取得時に`Age: 652`（約11分キャッシュ）を観測した。

### 3時間ごとの自動実行

`run-and-push.sh` は、スナップショットを取得し、変更があれば現在のブランチにコミットして `origin` へpushし、PRを代理mergeする。

```bash
bash analysis/revocation-observation/run-and-push.sh
```

- ロックファイル `.git/revocation-observation.lock` で二重起動を防ぐ。
- `analysis/ca-revocation-snapshots` ブランチを取得して `origin` と同期してから実行する。
- 実行ログは `history/run-and-push.log` に追記する（`*.log` のためgit管理外）。
- push前に `git pull --rebase` し、pushが競合した場合は最大3回までrebaseして再試行する。
- push後、`gh pr list` でオープンなPRを確認し、なければ `gh pr create` で `main` 向けのPRを作成する。既存のPRは後続コミットで更新される。
- PR作成後、`gh pr merge --merge` で代理mergeする。merge状態を確認したうえでブランチを `origin/main` に同期し、次回以降のスナップショットがmain起点になるようにする。
- PRのタイトルは「中間CAの失効スナップショット更新 `<スナップショットID>`」、本文は `PR_BODY.md` を使う。
- 新しいスナップショットがなく、`main` より進んだコミットもない回は、PRを作成せず終了する。

## 代替・補完手段の提案

| 方法 | わかること | 限界 | このタスクでの扱い |
| --- | --- | --- | --- |
| CRLポーリング | 各中間CAが失効させた全シリアルと失効時刻 | 更新遅延、CDNキャッシュ、全件取得。本件以外の失効を含む | 実装済み。**件数の推移を見る主力** |
| OCSPポーリング | 特定リーフのGOOD/REVOKED/UNKNOWNと失効時刻 | 全件列挙はできない。証明書と発行CA証明書が必要。応答キャッシュあり | 実装済み。**特定シリアルの追跡に有効** |
| OCSPステープリング/TLSハンドシェイク | クライアントが実際に受け取るステープル状態 | サーバ設定依存。リーフ単位で全件は無理 | 未実装。補助 |
| Certificate Transparency（CTログ、crt.sh） | 再発行・入れ替えの検出、新しいシリアル | 失効状態はわからない。crt.shはデータ遅延が大きい | 提案。CRLと突合して「再発行済みだが旧証明書が未失効」を測れる |
| ARI（ACME Renewal Information） | ACME証明書の更新推奨時期 | 失効状態ではない | 提案。JPRSのACME証明書の更新進捗の補助 |
| ルートCAのCRL/OCSP | 中間CA自身の失効 | 今回のリーフ失効とは別レイヤー | 提案。中間CAの失効を別途確認する場合 |
| CA告知・Bugzilla・CCADB | 失効スケジュールや例外の変更 | 証明書単位の状態ではない | 併用。12/22・26の予定確認に必要 |
| 定期的なTLSスキャン | 実際に提示されている証明書、入れ替え状況 | 失効の全集計はできない | 補助（今回のプローブ取得で実施） |

### 特記事項

- **失効件数の全体像はCRLが適している。** OCSPはシリアル指定の問い合わせなので、全件を数えるには全シリアル分の問い合わせが必要になる。
- **JPRSのCRLはCloudFront経由。** 取得したCRLが古い場合があるため、`thisUpdate`と`Age`を必ず記録する。今回のスクリプトは記録済み。
- **CRLの失効時刻とCRLの更新時刻は別。** 12/19に失効した証明書がCRLに載るのは、そのCRLが再発行された後。正確な「いつから失効したか」はOCSP/CRLを高頻度にポーリングし、状態が変わった最初の観測時刻を記録する必要がある。
- **`good`は将来も有効という意味ではない。** JPRSは12/19に一部のみ失効させ、12/22・26に残りを失効させる予定。今回のGOODプローブも今後REVOKEDになる可能性がある。
- **分析データにはシリアル番号がない。** そのため、CRLの件数をaffected証明書だけに絞ることはできない。全affectedの失効率を出すには、証明書のシリアル一覧を別途取得してCRLと突合する必要がある。
- **CRLからシリアルが消えることもある。** 期限切れ証明書の削除などにより前回から減る場合があるため、差分は追加・削除の両方を記録している。今回の減少も新規失効ではなく削除によるもの。
- **S/MIME用の中間CA 2件は対象外。** このコレクターはTLS対象の13件を扱う。
