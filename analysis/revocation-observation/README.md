# 中間CAの失効スナップショット観測（CRL / OCSP）

- ステータス: **定期観測終了**（2026-12-29に自動実行タスクを停止）
- 最終更新: 2026-12-29 03:30 JST
- 観測期間: 2026-12-19 20:15:53 JST 〜 2026-12-29 02:00:03 JST（全56スナップショット）
- 最終スナップショット: 2026-12-29 02:00:03 JST（`snapshots/20261228T170003Z/`）
- 初回スナップショット: 2026-12-19 20:15:53 JST（`snapshots/20261219T111553Z/`）

## 結論

- **本インシデントの対象証明書の失効完了を確認し、定期観測を終了した**。Bugzilla 2096366 のTLS対象中間CA 13件について、12/19〜12/29にかけて計56回のCRL/OCSPスナップショットを取得・検証した。
- **公式報告でも全件失効完了が確定**。[Mozilla Bugzilla 2104473 (Comment 15)](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c15) において、SECOMは **2026-12-26 13:14:17 JST（04:14:17Z）** に猶予分を含む全対象証明書の失効完了（未失効0件）を報告。[JPRS告知（12/22更新）](https://jprs.jp/pubcert/info/notice/20261213-certificate-reissue.html)・[NII UPKI告知（12/28）](https://certs.nii.ac.jp/news/20261228)でもそれぞれの失効完了が公表された。
- **2026-12-22（JST）にJPRS 4 CAで大規模な追加失効を確認**。12/22終日での新規失効は **10,881件**（うちJPRS 4 CAが **10,869件**：JPRS DV G4 10,042、JPRS OV G4 88、JPRS DV RSA 2024 712、JPRS OV RSA 2024 27。その他 SECOM OV RSA 2024 2、NII G8 RSA 8、NII G8 ECC 1、NII G7 RSA 1）。11:00 JSTスナップショット時点のJPRS 4 CA合計は **10,855件**で、Bugzilla報告件数と完全に一致した。
- **2026-12-26（JST）にSECOM 2 CA・NII 4 CAで大規模な追加失効（計4,093件）を確認**。12/26の12:00:05〜13:14:17 JSTにかけて集中実施され、内訳は SECOM 計 **2,339件**（SR3 869、OV RSA 2024 1,470）、NII 計 **1,754件**（G8 RSA 1,647、G8 ECC 2、G7 RSA 102、G7 ECC 3）。一方、JPRS 6 CAの12/26新規失効は **0件**。最終失効時刻（13:14:17 JST）はBugzillaの完了報告と秒単位で一致した。
- **12/27以降は通常運用レベルに収束**。12/27は0件、12/28に失効したと記録された追加掲載は28件、12/29 02:00 JST時点の12/29分は0件。
- 最新CRLの掲載総数は **103,997件**（11/5以降の失効時刻を持つものは102,566件）。12/27 04:09 JSTの前回README集計から28件追加、1,543件削除（差し引き1,515件減）。いずれも本件以外の失効を含む。
- 初回以降のスナップショット間の差分を合計すると、CRLへの追加は **15,145件**、削除は **4,765件**。初回の93,617件に対し10,380件増加した。
- **プローブ17件はすべてREVOKEDとなった（17/17 REVOKED、GOOD 0）**。最後までGOODだった `road-faq.mlit.go.jp`（SECOM SR3）も **2026-12-26 12:57:43 JST** に失効（reason: `superseded`）した。CRL掲載とOCSP状態は17/17件で一致、署名検証はCRL 13/13・OCSP 17/17で有効。
- 最新CRLの`thisUpdate`は **2026-12-29 01:34〜01:49 JST**。

詳細は最新の [summary.md](snapshots/20261228T170003Z/summary.md) と初回の [summary.md](snapshots/20261219T111553Z/summary.md) を参照。

## 公式報告・各CA告知とのクロス分析（観測終了まとめ）

本観測（TLS 13 CAのCRL/OCSP実測）と、Mozilla Bugzilla（[Bug 2096366](https://bugzilla.mozilla.org/show_bug.cgi?id=2096366)・[Bug 2104473](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473)）および各事業者（JPRS・NII UPKI・SECOM）の公式告知を突き合わせた総括は以下のとおり。

### 1. 公式報告における失効進捗の推移（Bugzilla 2104473）

SECOMが [Bug 2104473](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473) で報告した、是正完了時点（TLS: 2026-11-05 10:57Z、S/MIME: 13:00Z）に有効期間内だった対象証明書の推移。

| 基準時刻 (UTC / JST) | 出典 | TLS 失効済 | TLS 未失効 | TLS 期限切れ | S/MIME 失効済 / 未失効 | 備考 |
| --- | --- | ---: | ---: | ---: | --- | --- |
| 12/18 05:53Z (14:53) | [Comment 3](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c3) | 5,551 | 103,483 | 43,883 | 402 / 1,926 | 一括失効前（計152,917 TLS + 2,341 S/MIME） |
| 12/19 12:56Z (21:56) | [Comment 7](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c7) | 92,950 | 15,110 | 44,857 | 2,327 / 0 | 12/19 09:00Z 一括失効完了、S/MIME全件完了 |
| 12/22 08:17Z (17:17) | [Comment 11](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c11) | 101,380 | 4,170 | 47,367 | 2,327 / 0 | JPRS報告分 10,855件の失効完了後 |
| 12/25 01:47Z (10:47) | [Comment 14](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c14) | 99,059 | 4,028 | 49,833 | 2,322 / 0 | 最終証明書のないprecertificate 3件を追加（TLS母数 152,920、12/24失効済） |
| 12/26 04:14Z (13:14) | [Comment 15](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c15) | 102,062 | **0** | 50,858 | 2,322 / **0** | **猶予対象を含む全件の失効完了** |

- 期限切れになった証明書は失効済みであっても `Expired` 側に計上されるため、`Revoked` 欄は12/22→12/25で一時減少している。
- 影響総数（過去発行分すべて）は [Bug 2096366 Comment 16](https://bugzilla.mozilla.org/show_bug.cgi?id=2096366#c16)（改訂Full Incident Report）で **1,010,205件**（TLS最終証明書 1,005,673、最終証明書のないprecertificate 3、S/MIME 4,276、OCSPレスポンダー証明書 253）。うち OCSPレスポンダー証明書の有効15件は失効ではなく新証明書への差替えで対応し、**12/17 11:58Z（20:58 JST）** に完了している。

### 2. 本観測データと公式ソースの照合

| 節目 (JST) | 公式ソースの記載 | 本観測（CRL/OCSP）の実測 | 照合結果 |
| --- | --- | --- | --- |
| 12/19 一括失効 | 12/19 18:00 JST（09:00Z）に一括失効完了、TLS累積失効 92,950件・猶予除外 15,110件（[Bug 2104473 #c7](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c7)） | 初回20:15 JST時点で12/19当日失効 **87,846件**、11/5以降 **92,103件**（JPRS DV RSA 2024 は18:06 JSTまで記録） | 大規模一括失効の規模・時刻が整合 |
| 12/20 個別指摘分 | 外部指摘の `staff-survey2026.go.jp`（JPRS OV RSA 2024）を **12/20 13:55:43 JST（04:55:43Z）** に失効（[Bug 2104473 #c10](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c10)） | 12/20に観測した唯一の追加掲載1件が `jprs-ov-rsa-2024-g1`（`D23BD3EECB44592E64DF3EF9D8E7E54`）、失効時刻 **13:55:43 JST** | **件数・時刻（秒単位）が完全一致** |
| 12/22 JPRS 第2波 | JPRS報告分 **10,855件** を12/22に全件失効（[Bug 2104473 #c14](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c14)）。[JPRS告知（12/22更新）](https://jprs.jp/pubcert/info/notice/20261213-certificate-reissue.html)でも全件完了・12/26実施分なしと公表 | 12/22 11:00 JSTスナップショットのJPRS 4 CA合計が **ちょうど10,855件**（終日計10,869件）。12/26のJPRS新規失効は **0件**。JPRS G4/OV G4の未失効プローブ7件も09:14〜09:33 JSTに全件REVOKED | **バッチ件数・12/26実施なしが完全一致** |
| 12/24 precertificate 3件 | 最終証明書のない SECOM SR3 precertificate 3件を **12/24 16:37:10 JST（07:37:10Z）** に失効完了（[Bug 2104473 #c12](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c12)–[#c13](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c13)） | `secom-sr3` で **12/24 16:37:08〜16:37:10 JST** にちょうど **3件**（`575AE3BF...`・`765D45FB...`・`7EAED484...`、`superseded`）を観測 | **件数・3シリアル・完了時刻（秒単位）が完全一致** |
| 12/26 猶予対象の最終失効 | 残り4,028件の失効を **12/26 13:14:17 JST（04:14:17Z）** に完了し未失効0件（[Bug 2104473 #c15](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473#c15)）。[NII UPKI（12/28）](https://certs.nii.ac.jp/news/20261228)も12/26延期分の完了を公表 | 12/26 12:00:05〜**13:14:17 JST** に SECOM 2 CA **2,339件**・NII 4 CA **1,754件**の計 **4,093件**（すべて`superseded`）を観測。最後のGOODプローブ `road-faq.mlit.go.jp` も12:57:43 JSTに失効 | **最終完了時刻が秒単位で完全一致**（65件差は通常運用分等を含むため） |

### 3. 他ソースから見えた運用上の補足・限界

- **NII UPKIの猶予対応とシステム反映遅延**: [12/17告知](https://certs.nii.ac.jp/news/20261217)時点では猶予決定なしとされていたが、[12/21告知](https://certs.nii.ac.jp/news/20261221)で一部サーバ証明書の12/26延期が公表され、本観測でも12/26にNII 4 CAで1,754件の失効を確認した。[12/28告知](https://certs.nii.ac.jp/news/20261228)によれば、12/19〜12/28 15:20まで失効結果がUPKI支援システムに未反映で、失効済み証明書に対する失効申請・期限通知メールが送信された機関があった。
- **SECOM公開告知とBugzillaの情報差**: [SECOMの公開トピックス（12/12）](https://www.secomtrust.net/topics/2026/topics_012/)は12/19一括失効案内のまま据え置かれており、12/26猶予基準・precertificate 3件の追加（改訂対象リスト `TLS_20261224.zip`）・最終完了報告の詳細は Mozilla Bugzilla 側で開示された。
- **CRL掲載件数と公式Revoked件数の違い**: CRLには本件以外の通常運用失効が含まれる一方、有効期限切れのシリアルは順次削除される（本観測期間で累計4,765件削除）。最終スナップショット（12/29 02:00 JST）の11/5以降CRL掲載 **102,566件**は、Bugzilla 12/26時点のTLS失効数 **102,062件**に近いが、他要因の失効追加と期限切れ削除が混在しているため直接同一の指標ではない。
- **CA側で継続中の再発防止タスク**: 対象証明書の失効自体は12/26で完了したが、[Bug 2104473](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473) の Action Item #4（大規模失効計画の改訂、2027-01-15期限）・#5（再発行ボトルネック改善計画、2027-01-29期限）、および [Bug 2096366](https://bugzilla.mozilla.org/show_bug.cgi?id=2096366) の Action Item #9（対象範囲特定手順の改訂、2027-01-15期限）が継続中（次回Bugzilla更新予定: 2027-01-15）。
- **観測終了の判断とアーカイブ容量**: 公式に未失効0件が報告され、12/27以降の実測も通常運用レベル（12/27: 0件、12/28: 28件、12/29 02:00時点: 0件）に収束したため、**2026-12-29に3時間ごとの自動取得スケジュールを停止**した。全56スナップショットの保存容量は `analysis/revocation-observation/` 約131MB（`.git` 約143MB）。今後は必要時のみ手動で取得する。

### 4. 主な参照ソース

- [Mozilla Bugzilla 2096366](https://bugzilla.mozilla.org/show_bug.cgi?id=2096366)（原因・影響範囲・改訂Full Incident Report、2026-12-24 / 12-26更新）
- [Mozilla Bugzilla 2104473](https://bugzilla.mozilla.org/show_bug.cgi?id=2104473)（遅延失効レポート・進捗・12/26完了報告）
- [JPRS サーバー証明書失効対応のご案内（2026-12-13公開、12-22更新）](https://jprs.jp/pubcert/info/notice/20261213-certificate-reissue.html)
- [NII UPKI 証明書の失効の実施結果と延期分の失効日（2026-12-21）](https://certs.nii.ac.jp/news/20261221) / [失効完了のお知らせ（2026-12-28）](https://certs.nii.ac.jp/news/20261228)
- [セコムトラストシステムズ 公開告知（2026-12-12）](https://www.secomtrust.net/topics/2026/topics_012/)

## CRL集計（最新スナップショット: 2026-12-29 02:00:03 JST）

CRLは中間CAが発行する全失効証明書を含む。下の「最新失効総数」には本件インシデント以外の失効も含まれる。日付列は最新CRLに残っている失効時刻（JST）の日別件数。

| ブランド | 中間CA | 最新失効総数 | 11/5以降 | 12/19 | 12/20 | 12/21 | 12/22 | 12/23 | 12/24 | 12/25 | 12/26 | 12/27 | 12/28 | 12/29 | CRL thisUpdate(JST) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| JPRS | JPRS Domain Validation Authority - G4 | 17,815 | 17,397 | 6,663 | 0 | 1 | 10,042 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2026-12-29 01:34:04 |
| JPRS | JPRS Organization Validation Authority - G4 | 727 | 703 | 599 | 0 | 0 | 88 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2026-12-29 01:34:03 |
| JPRS | JPRS DV RSA CA 2024 G1 | 52,247 | 51,889 | 48,971 | 0 | 5 | 712 | 3 | 5 | 22 | 0 | 0 | 21 | 0 | 2026-12-29 01:34:07 |
| JPRS | JPRS OV RSA CA 2024 G1 | 2,125 | 2,116 | 1,978 | 1 | 1 | 27 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 2026-12-29 01:49:05 |
| JPRS | JPRS DV ECC CA 2024 G1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2026-12-29 01:49:08 |
| JPRS | JPRS OV ECC CA 2024 G1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2026-12-29 01:49:05 |
| SECOM | SECOM Passport for Web SR 3.0 CA | 3,370 | 3,310 | 2,467 | 0 | 0 | 0 | 0 | 3 | 0 | 837 | 0 | 0 | 0 | 2026-12-29 01:49:02 |
| SECOM | SECOM Passport for Web OV RSA CA 2024 | 6,383 | 6,314 | 4,802 | 0 | 2 | 2 | 0 | 0 | 1 | 1,460 | 0 | 4 | 0 | 2026-12-29 01:49:09 |
| SECOM | SECOM Passport for Web OV ECC CA 2024 | 10 | 10 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 2026-12-29 01:49:10 |
| NII | NII Open Domain CA - G8 RSA | 19,754 | 19,328 | 16,640 | 0 | 9 | 7 | 65 | 11 | 5 | 1,632 | 0 | 1 | 0 | 2026-12-29 01:49:11 |
| NII | NII Open Domain CA - G8 ECC | 297 | 288 | 265 | 0 | 0 | 1 | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 2026-12-29 01:49:12 |
| NII | NII Open Domain CA - G7 RSA | 1,129 | 1,091 | 904 | 0 | 1 | 0 | 1 | 1 | 0 | 102 | 0 | 0 | 0 | 2026-12-29 01:49:02 |
| NII | NII Open Domain CA - G7 ECC | 140 | 120 | 106 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 0 | 0 | 2026-12-29 01:49:03 |

- 直前のスナップショット（12/28 23:00 JST）との差分は、追加0件・削除719件。
- 最新CRLに残る12/19分は83,395件（初回掲載87,846件）、12/22分は10,879件（観測10,881件）、12/26分は4,036件（観測4,093件）。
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
| 12/27 | 0 | 追加掲載なし |
| 12/28 | 28 | JPRS DV RSA 2024 21、SECOM OV RSA 2024 4、SECOM OV ECC 2024 2、NII G8 RSA 1 |
| 12/29 | 0 | 02:00 JST時点で追加掲載なし |

- 12/19は初回スナップショットの掲載件数。それ以降はスナップショットの差分で観測した追加掲載を、CRLに記録された失効日（JST）で集計した。後日削除されたものも含むため、最新CRLに残る件数とは異なる。
- 12/22のJPRS 4 CAの失効時刻は、JPRS DV G4 08:54〜09:30 JST、JPRS OV G4 09:33 JST、JPRS DV RSA 2024 09:30〜23:01 JST（大半は午前中）、JPRS OV RSA 2024 09:33〜11:09 JST。
- 12/22の新規失効は11:00 JST時点で10,856件、14:00 JST時点で追加13件、その後17:00〜翌02:00 JSTのスナップショットで計12件（JPRS DV RSA 2024 +3、NII G8 RSA +7、NII G8 ECC +1、NII G7 RSA +1）を確認した。
- 12/24〜12/26の観測間隔が空いた期間は、12/25 11:49 JSTと12/27 04:09 JSTに手動取得して差分を確認した。
- 12/26の失効時刻は、SECOM OV RSA 2024 12:00〜13:14 JST、SECOM SR3 12:55〜13:07 JST、NII G8 ECC 12:29 JST、NII G7 ECC 12:29 JST、NII G8 RSA 12:30〜12:51 JST、NII G7 RSA 12:30〜12:31 JST。JPRS 6 CAの12/26新規失効は0件だった。

## プローブ証明書（OCSP）

| 発行CA | プローブ数 | OCSP結果（2026-12-29 02:00 JST時点） |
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
- 全17件のプローブと完全なOCSP結果は [最新スナップショットのsummary.md](snapshots/20261228T170003Z/summary.md) を参照。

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

- 全 **56スナップショット**（2026-12-19 20:15:53 JST〜2026-12-29 02:00:03 JST、保存容量約131MB）。初回は `snapshots/20261219T111553Z/`、最終は `snapshots/20261228T170003Z/`。
- 観測期間中は3時間ごとの定期実行でスナップショット取得・PR作成・代理mergeを実施していた（2026-12-29に停止済み）。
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

### 3時間ごとの自動実行（2026-12-29に停止済み）

観測期間中、`run-and-push.sh` を3時間ごとに自動実行し、スナップショット取得・コミット・`origin` へのpush・PRの代理mergeを行っていた。全対象証明書の失効完了を受け、2026-12-29に定期実行スケジュールは停止した（手動での単発実行は引き続き可能）。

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
| CA告知・Bugzilla・CCADB | 失効スケジュール・例外・公式完了件数・再発防止策 | 証明書単位の状態ではない | 併用。CRL/OCSP実測の裏付け・完了確認に使用 |
| 定期的なTLSスキャン | 実際に提示されている証明書、入れ替え状況 | 失効の全集計はできない | 補助（今回のプローブ取得で実施） |

### 特記事項

- **失効件数の全体像はCRLが適している。** OCSPはシリアル指定の問い合わせなので、全件を数えるには全シリアル分の問い合わせが必要になる。
- **JPRSのCRLはCloudFront経由。** 取得したCRLが古い場合があるため、`thisUpdate`と`Age`を必ず記録する。今回のスクリプトは記録済み。
- **CRLの失効時刻とCRLの更新時刻は別。** 12/22に失効した証明書がCRLに載るのは、そのCRLが再発行された後。正確な「いつから失効したか」はOCSP/CRLを高頻度にポーリングし、状態が変わった最初の観測時刻を記録する必要がある。
- **`good`は将来も有効という意味ではない。** 12/19・12/22の段階的失効後もGOODだった `road-faq.mlit.go.jp`（SECOM SR3）は12/26にREVOKEDとなり、プローブ17件すべてが失効した。
- **分析データにはシリアル番号がない。** そのため、CRLの件数をaffected証明書だけに絞ることはできない。全affectedの失効率を出すには、証明書のシリアル一覧を別途取得してCRLと突合する必要がある。
- **CRLからシリアルが消えることもある。** 期限切れなどで掲載が終了する場合があるため、差分は追加・削除の両方を記録している。掲載終了は失効の取り消しを意味しない。
- **S/MIME用の中間CA 2件は対象外。** このコレクターはTLS対象の13件を扱う。
