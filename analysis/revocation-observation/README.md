# 中間CAの失効スナップショット観測（CRL / OCSP）

最終更新: 2026-12-27 04:11 JST
最新スナップショット: 2026-12-27 04:09:34 JST（`snapshots/20261226T190934Z/`）
初回スナップショット: 2026-12-19 20:15:53 JST（`snapshots/20261219T111553Z/`）

## 結論

- **可能**。Bugzilla 2096366 のTLS対象中間CA 13件について、CRLとOCSPを取得し、時刻付きで保存するコレクターを追加した。
- **2026-12-22（JST）にJPRS 4 CAで大規模な追加失効を確認**。12/22終日での新規失効は **10,881件**（うちJPRS 4 CAが **10,869件**：JPRS DV G4 10,042、JPRS OV G4 88、JPRS DV RSA 2024 712、JPRS OV RSA 2024 27。その他 SECOM OV RSA 2024 2、NII G8 RSA 8、NII G8 ECC 1、NII G7 RSA 1）。
- **2026-12-26（JST）にSECOM 2 CA・NII 4 CAで大規模な追加失効（計4,093件）を確認**。12/26の12:00〜13:14 JSTにかけて集中実施され、内訳は SECOM 計 **2,339件**（SR3 869、OV RSA 2024 1,470）、NII 計 **1,754件**（G8 RSA 1,647、G8 ECC 2、G7 RSA 102、G7 ECC 3）。一方、JPRS 6 CAの12/26新規失効は **0件**。
- **2026-12-27（JST）の新規失効は0件**（04:09 JST時点）。12/23〜12/25も小規模な追加（70件・20件・28件）にとどまった。
- 最新スナップショットの失効総数は **105,512件**（11/5以降104,068件）。本件以外の失効も含む。
- 初回以降の新規失効は累計 **15,117件**（12/20 1件、12/21 24件、12/22 10,881件、12/23 70件、12/24 20件、12/25 28件、12/26 4,093件、12/27 0件）。一方、CRLからの削除は累計 **3,222件**（期限切れ等）あり、最新CRLに残っている12/19分は84,839件（初回時87,846件から3,007件減）、12/21分は21件、12/22分は10,880件。
- **プローブ17件はすべてREVOKEDとなった（17/17 REVOKED、GOOD 0）**。最後までGOODだった `road-faq.mlit.go.jp`（SECOM SR3）も **2026-12-26 12:57:43 JST** に失効（reason: `superseded`）した。CRL掲載とOCSP状態は17/17件で一致、署名検証はCRL 13/13・OCSP 17/17で有効。
- 最新CRLの`thisUpdate`は **2026-12-27 03:49〜04:04 JST**。12/19・12/22・12/26の段階的失効スケジュール（重要インフラ等の猶予期限含む）のすべてを通過した。

詳細は最新の [summary.md](snapshots/20261226T190934Z/summary.md) と初回の [summary.md](snapshots/20261219T111553Z/summary.md) を参照。

## CRL集計（最新スナップショット: 2026-12-27 04:09:34 JST）

CRLは中間CAが発行する全失効証明書を含む。下の「最新失効総数」には本件インシデント以外の失効も含まれる。日付列は最新CRLに残っている失効時刻（JST）の日別件数。

| ブランド | 中間CA | 最新失効総数 | 11/5以降 | 12/19 | 12/20 | 12/21 | 12/22 | 12/23 | 12/24 | 12/25 | 12/26 | 12/27 | CRL thisUpdate(JST) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| JPRS | JPRS Domain Validation Authority - G4 | 17,815 | 17,397 | 6,663 | 0 | 1 | 10,042 | 0 | 0 | 0 | 0 | 0 | 2026-12-27 03:49:04 |
| JPRS | JPRS Organization Validation Authority - G4 | 727 | 703 | 599 | 0 | 0 | 88 | 0 | 0 | 0 | 0 | 0 | 2026-12-27 03:49:03 |
| JPRS | JPRS DV RSA CA 2024 G1 | 53,362 | 53,000 | 50,100 | 0 | 5 | 712 | 3 | 5 | 22 | 0 | 0 | 2026-12-27 03:49:08 |
| JPRS | JPRS OV RSA CA 2024 G1 | 2,125 | 2,116 | 1,978 | 1 | 1 | 27 | 1 | 0 | 0 | 0 | 0 | 2026-12-27 03:49:05 |
| JPRS | JPRS DV ECC CA 2024 G1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2026-12-27 04:04:09 |
| JPRS | JPRS OV ECC CA 2024 G1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2026-12-27 03:49:06 |
| SECOM | SECOM Passport for Web SR 3.0 CA | 3,466 | 3,405 | 2,530 | 0 | 0 | 0 | 0 | 3 | 0 | 869 | 0 | 2026-12-27 04:04:02 |
| SECOM | SECOM Passport for Web OV RSA CA 2024 | 6,453 | 6,382 | 4,861 | 0 | 2 | 2 | 0 | 0 | 1 | 1,470 | 0 | 2026-12-27 04:04:10 |
| SECOM | SECOM Passport for Web OV ECC CA 2024 | 10 | 10 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2026-12-27 04:04:11 |
| NII | NII Open Domain CA - G8 RSA | 19,977 | 19,545 | 16,823 | 0 | 9 | 8 | 65 | 11 | 5 | 1,647 | 0 | 2026-12-27 04:04:12 |
| NII | NII Open Domain CA - G8 ECC | 302 | 293 | 270 | 0 | 0 | 1 | 0 | 0 | 0 | 2 | 0 | 2026-12-27 04:04:13 |
| NII | NII Open Domain CA - G7 RSA | 1,132 | 1,094 | 907 | 0 | 1 | 0 | 1 | 1 | 0 | 102 | 0 | 2026-12-27 04:04:01 |
| NII | NII Open Domain CA - G7 ECC | 143 | 123 | 108 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 2026-12-27 04:04:02 |

- 最新の失効総数は初回（93,617件）から増減し、合計 **105,512件**（+11,895件）。初回比は JPRS DV G4 +10,043、JPRS OV G4 +88、JPRS DV RSA 2024 -1,479（期限切れ削除が上回った）、JPRS OV RSA 2024 +29、SECOM SR3 +750、SECOM OV RSA 2024 +1,322、NII G8 RSA +1,259、NII G8 ECC -8、NII G7 RSA -98、NII G7 ECC -11（JPRS ECC 2件と SECOM OV ECC は増減0）。
- 最新CRLに残っている12/19分は84,839件。初回時点の87,846件から3,007件がCRLから削除された。12/21分は21件（観測時24件から3件減）、12/22分は10,880件（1件減）、12/23分は70件、12/24分は20件、12/25分は28件、12/26分は4,093件。
- JPRS ECC 2件と SECOM OV ECC は12/22〜12/27の新規失効が0件。
- 失効総数・11/5以降の件数は本件以外の失効を含むため、**affected証明書だけの件数ではない**。

### 日別の新規失効（初回スナップショット以降に観測）

| 日付(JST) | 新規失効 | 主な内訳 |
| --- | ---: | --- |
| 12/19 | 87,846 | JPRS 61,537、SECOM 7,652、NII 18,657 |
| 12/20 | 1 | JPRS OV RSA 2024 1 |
| 12/21 | 24 | JPRS DV G4 1、JPRS DV RSA 2024 5、JPRS OV RSA 2024 1、SECOM OV RSA 2024 2、SECOM OV ECC 2024 2、NII G8 RSA 9、NII G7 RSA 4 |
| 12/22 | 10,881 | JPRS DV G4 10,042、JPRS OV G4 88、JPRS DV RSA 2024 712、JPRS OV RSA 2024 27、SECOM OV RSA 2024 2、NII G8 RSA 8、NII G8 ECC 1、NII G7 RSA 1 |
| 12/23 | 70 | JPRS DV RSA 2024 3、JPRS OV RSA 2024 1、NII G8 RSA 65、NII G7 RSA 1 |
| 12/24 | 20 | JPRS DV RSA 2024 5、SECOM SR3 3、NII G8 RSA 11、NII G7 RSA 1 |
| 12/25 | 28 | JPRS DV RSA 2024 22、NII G8 RSA 5、SECOM OV RSA 2024 1 |
| 12/26 | 4,093 | SECOM SR3 869、SECOM OV RSA 2024 1,470、NII G8 RSA 1,647、NII G8 ECC 2、NII G7 RSA 102、NII G7 ECC 3 |
| 12/27 | 0 | 04:09 JST時点で新規失効なし |

- 12/19の件数は初回スナップショットで確認した新規失効。最新CRLでは削除分を除き84,839件。
- 12/22のJPRS 4 CAの失効時刻は、JPRS DV G4 08:54〜09:30 JST、JPRS OV G4 09:33 JST、JPRS DV RSA 2024 09:30〜23:01 JST（大半は午前中）、JPRS OV RSA 2024 09:33〜11:09 JST。
- 12/22の新規失効は11:00 JST時点で10,856件、14:00 JST時点で追加13件、その後17:00〜翌02:00 JSTのスナップショットで計12件（JPRS DV RSA 2024 +3、NII G8 RSA +7、NII G8 ECC +1、NII G7 RSA +1）を確認した。
- 12/23は計70件。12/24 05:00 JST以降は定期実行が未配信のため、12/24分（20件）と12/25午前分（19件）は12/25 11:49 JST、12/25午後分（9件）と12/26分（4,093件）は12/27 04:09 JSTのスナップショット（前回比 +4,102 / -1,885）でまとめて確認した。
- 12/26の失効時刻は、SECOM OV RSA 2024 12:00〜13:14 JST、SECOM SR3 12:55〜13:07 JST、NII G8 ECC 12:29 JST、NII G7 ECC 12:29 JST、NII G8 RSA 12:30〜12:51 JST、NII G7 RSA 12:30〜12:31 JST。JPRS 6 CAの12/26新規失効は0件だった。

## プローブ証明書（OCSP）

| 発行CA | プローブ数 | OCSP結果（2026-12-27 04:09 JST時点） |
| --- | ---: | --- |
| JPRS Domain Validation Authority - G4 | 6 | REVOKED 6（12/19 1、12/22 5） |
| JPRS Organization Validation Authority - G4 | 2 | REVOKED 2（12/22） |
| JPRS DV RSA CA 2024 G1 | 2 | REVOKED 2（12/19） |
| SECOM Passport for Web SR 3.0 CA | 1 | REVOKED 1（12/26、`road-faq.mlit.go.jp`） |
| SECOM Passport for Web OV RSA CA 2024 | 2 | REVOKED 2（12/19） |
| NII Open Domain CA - G7 RSA | 1 | REVOKED 1（12/19） |
| NII Open Domain CA - G7 ECC | 1 | REVOKED 1（12/19） |
| NII Open Domain CA - G8 RSA | 2 | REVOKED 2（12/19） |

- JPRS G4/OV G4の8プローブは、`www.sgshop.jp`（12/19）を除き12/22 09:14〜09:33 JSTにREVOKEDとなった。12/22のJPRS失効予定と整合する。
- 12/25時点までGOODのまま残っていた `road-faq.mlit.go.jp`（SECOM SR3）も **2026-12-26 12:57:43 JST** にREVOKED（reason: `superseded`）となり、追跡対象17件すべてが失効した。SECOMの12/26猶予期限（Bugzilla 2104473）と整合する。
- プローブは初回取得時に旧証明書を提示していたホストを選び、TLSで取得したリーフ証明書と発行CA証明書を保存したもの。以後はホストが証明書を更新しても、保存済みのシリアルの失効状態を追跡できる。
- プローブのないCAは、旧証明書を提示するホストを確認できなかったため、CRL集計のみ。対象は JPRS OV RSA CA 2024 G1、JPRS DV ECC CA 2024 G1、JPRS OV ECC CA 2024 G1、SECOM Passport for Web OV ECC CA 2024、NII Open Domain CA - G8 ECC。
- 全17件のプローブと完全なOCSP結果は [最新スナップショットのsummary.md](snapshots/20261226T190934Z/summary.md) を参照。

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

- 現在 **40スナップショット**（2026-12-19 20:15:53 JST〜2026-12-27 04:09:34 JST）。初回は `snapshots/20261219T111553Z/`、最新は `snapshots/20261226T190934Z/`（12/24 05:00 JST以降は定期実行が未配信のため、12/25・12/27回は手動取得）。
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
| CA告知・Bugzilla・CCADB | 失効スケジュールや例外の変更 | 証明書単位の状態ではない | 併用。12/26の予定確認に必要 |
| 定期的なTLSスキャン | 実際に提示されている証明書、入れ替え状況 | 失効の全集計はできない | 補助（今回のプローブ取得で実施） |

### 特記事項

- **失効件数の全体像はCRLが適している。** OCSPはシリアル指定の問い合わせなので、全件を数えるには全シリアル分の問い合わせが必要になる。
- **JPRSのCRLはCloudFront経由。** 取得したCRLが古い場合があるため、`thisUpdate`と`Age`を必ず記録する。今回のスクリプトは記録済み。
- **CRLの失効時刻とCRLの更新時刻は別。** 12/22に失効した証明書がCRLに載るのは、そのCRLが再発行された後。正確な「いつから失効したか」はOCSP/CRLを高頻度にポーリングし、状態が変わった最初の観測時刻を記録する必要がある。
- **`good`は将来も有効という意味ではない。** 12/19・12/22の段階的失効後もGOODだった `road-faq.mlit.go.jp`（SECOM SR3）は12/26にREVOKEDとなり、プローブ17件すべてが失効した。
- **分析データにはシリアル番号がない。** そのため、CRLの件数をaffected証明書だけに絞ることはできない。全affectedの失効率を出すには、証明書のシリアル一覧を別途取得してCRLと突合する必要がある。
- **CRLからシリアルが消えることもある。** 期限切れ証明書の削除などにより前回から減る場合があるため、差分は追加・削除の両方を記録している。最新CRLでは12/19分が87,846件から84,839件に減っている。
- **S/MIME用の中間CA 2件は対象外。** このコレクターはTLS対象の13件を扱う。
