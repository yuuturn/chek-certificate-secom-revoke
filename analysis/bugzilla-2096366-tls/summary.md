# SECOM / Bugzilla 2096366 TLS証明書 Common Name 一覧（部分結果）

最終更新: 2026-12-16（crt.sh の公開 PostgreSQL リードレプリカ、および ctlogs.dev を照会）

## 取得結果

- TLS.zip（TLS.txt）のSHA-256: **152,917 件**（すべて一意）
- crt.sh データベースで一致: **57,094 件**
- ctlogs.dev で追加取得: **7 件**
- 合計（TLS.txt一致）: **57,101 件**
- 未一致: **95,816 件**
- crt.sh で取得できたが TLS.txt にない行: **81,676 件**（サンプル確認ではすべて precertificate）
- うち最終証明書がcrt.shに見つからないprecertificate候補: **26,716 件**（CN候補。fingerprint対応は未確定）
- Common Name のユニーク数: **55,747 件**（照合できた範囲。CNが空の証明書: 0 件、ワイルドカードCN: 1,143 件）

## affected の内訳

Bugzilla の incident heuristic（TLS は 2026-11-05T10:57:00Z）で判定（照合できた範囲のみ）:

- affected: **57,101 件**
- unaffected: **0 件**
- affected のユニークCN: **55,747 件** / unaffected: **0 件**

> 注意: 未一致が 95,816 件あるため、レポートの currently valid TLS 件数 141,218 とはまだ比較できない。現在の affected 判定は一致分のみ。

参考: このアプリの判定方式（JPRS CA は JPRS 告知の 2026-11-05T14:00:00Z、その他は 10:57:00Z）で判定した場合:

- affected_checker: **57,101 件**
- Bugzilla 判定からの追加 affected: **0 件**（JPRS 告知の 23:00 JST を採用した場合の差分）
- 追加 affected のユニークCN: **0 件**

## 取得範囲と制約

- TLS.txt のうち crt.sh で最終証明書として一致したのは **57,094 件**、ctlogs.dev で追加取得したのは **7 件**、未一致は **95,816 件**。
- crt.sh の公開PostgreSQLの最新 ct_log_entry は **2026-10-21T22:47:04.549Z** で、レポートの基準時刻 2026-11-30T09:00:00Z より古い。
- crt.sh で取得できた対象CAの行のうち、TLS.txtにない 81,676 行は、サンプル確認ではすべて precertificate（CT poison拡張あり）。
- ctlogs.dev の無料枠で未一致ハッシュを10件試験したところ、5件で最終証明書を取得できた（final_sha256も一致）。5件は404。
- 無料APIキー（plan: free、月10,000クレジット、100件/時間）で追加100件を照会し、2件取得・98件404。
- 例: `0000EC882CE0...` は `tyc-api.yuden.co.jp`（notBefore 2026-11-01T15:52:33Z、issuer JPRS DV RSA CA 2024 G1）として取得。
- 残り95,816件は無料プランのクレジットでは取得しきれない。追加取得にはStandard（100,000クレジット/パッケージ、$50）以上またはCAの最終証明書データが必要。
- ctlogs.devでも見つからないハッシュは、最終証明書がCTに存在しない（precertificateのみ等）可能性が高く、その場合は公開CTデータだけではCNを特定できない。CAの最終証明書データが必要。
- ユーザー判断により、無料枠で取得できた範囲を今回の最終部分結果とする。
- 参考として、crt.sh上の最終証明書が見つからないprecertificate候補 26,716 件のCNを別ファイルに保存した。TLS.txtのfingerprintとの対応付けは未確定。
- 現在のCSV / CN一覧は一致分 57,101 件のみの部分結果。未一致の一覧は `missing_hashes.txt`。

## CA別件数

| 発行CA (CN) | TLS.txt一致 | affected (10:57Z) | unaffected |
| --- | ---: | ---: | ---: |
| JPRS Organization Validation Authority - G4 | 1,120 | 1,120 | 0 |
| JPRS Domain Validation Authority - G4 | 26,795 | 26,795 | 0 |
| JPRS OV RSA CA 2024 G1 | 38 | 38 | 0 |
| JPRS DV RSA CA 2024 G1 | 1,355 | 1,355 | 0 |
| SECOM Passport for Web SR 3.0 CA | 4,349 | 4,349 | 0 |
| SECOM Passport for Web OV RSA CA 2024 | 4,686 | 4,686 | 0 |
| SECOM Passport for Web OV ECC CA 2024 | 4 | 4 | 0 |
| NII Open Domain CA - G8 RSA | 16,670 | 16,670 | 0 |
| NII Open Domain CA - G8 ECC | 41 | 41 | 0 |
| NII Open Domain CA - G7 RSA | 1,883 | 1,883 | 0 |
| NII Open Domain CA - G7 ECC | 160 | 160 | 0 |

## ファイル

- `tls_certificates.csv`: TLS.txt の各行（source_line）に対応する SHA-256、取得元（crt.sh / ctlogs.dev）、CN、発行CA、notBefore/notAfter、affectedフラグ、crt.sh URL（現時点は一致分のみ）
- `tls_common_names.txt`: 照合できた証明書のユニークな Common Name（ソート済み、現時点は一致分のみ）
- `tls_affected_common_names.txt`: Bugzilla の 10:57Z 基準で affected な証明書のユニークCN
- `tls_unaffected_common_names.txt`: 同基準で unaffected な証明書のユニークCN
- `tls_common_names.csv`: CNごとの証明書件数と affected 数、発行CA（現時点は一致分のみ）
- `missing_hashes.txt`: crt.sh で見つからなかった TLS.txt の SHA-256 一覧
- `crt_sh_unpaired_precertificate_rows.csv`: 最終証明書がcrt.shに見つからないprecertificate候補の行（参考データ）
- `crt_sh_unpaired_precertificate_common_names.txt`: 上記候補のユニークCN（参考データ）

## 注意

- Common Name（Subject CN）の一覧であり、SAN（subjectAltName）は含めない。CNが空の証明書がある場合はその件数を上に示す。
- CNの重複は tls_common_names.txt では1件にまとめている。証明書単位の一覧は tls_certificates.csv を参照。
- notBefore/notAfter は X.509 の UTC 時刻。affected は `notBefore < 2026-11-05T10:57:00Z` で判定した。
- この一覧は現時点で照合できた証明書のみを反映している。未一致分は未反映。失効（revocation）状態の確認は行っていない。
- crt.sh の公開 PostgreSQL リードレプリカ（guest / certwatch）と ctlogs.dev の無料APIキーで照合した。未一致分は無料枠では取得しきれない。
- **未一致が 95,816 件ある**。`missing_hashes.txt` を参照。
- TLS.txt にはないが、crt.sh上で対象CAの有効期限内の行として取得できた precertificate が 81,676 件ある。
