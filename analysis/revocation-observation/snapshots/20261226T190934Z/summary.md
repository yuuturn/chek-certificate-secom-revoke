# 失効スナップショット 20261226T190934Z

- 観測時刻: 2026-12-27 04:09:34 JST (2026-12-26T19:09:34.235336Z)
- ベースライン: いいえ
- 対象: Bugzilla 2096366 のTLS対象中間CA 13件（S/MIME用は対象外）

## CRL集計

CRLは中間CAが発行する全失効証明書を含む。下の「失効総数」には本件以外の失効も含む。

| ブランド | 中間CA | 失効総数 | 11/5以降 | 観測日(JST)失効 | 観測日の失効時刻(JST) | CRL thisUpdate(JST) | 前回比 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| JPRS | JPRS Domain Validation Authority - G4 | 17,815 | 17,397 | 0 | — | 2026-12-27 03:49:04 | +0 / -0 |
| JPRS | JPRS Organization Validation Authority - G4 | 727 | 703 | 0 | — | 2026-12-27 03:49:03 | +0 / -0 |
| JPRS | JPRS DV RSA CA 2024 G1 | 53,362 | 53,000 | 0 | — | 2026-12-27 03:49:08 | +4 / -1636 |
| JPRS | JPRS OV RSA CA 2024 G1 | 2,125 | 2,116 | 0 | — | 2026-12-27 03:49:05 | +0 / -0 |
| JPRS | JPRS DV ECC CA 2024 G1 | 0 | 0 | 0 | — | 2026-12-27 04:04:09 | +0 / -0 |
| JPRS | JPRS OV ECC CA 2024 G1 | 0 | 0 | 0 | — | 2026-12-27 03:49:06 | +0 / -0 |
| SECOM | SECOM Passport for Web SR 3.0 CA | 3,466 | 3,405 | 0 | — | 2026-12-27 04:04:02 | +869 / -34 |
| SECOM | SECOM Passport for Web OV RSA CA 2024 | 6,453 | 6,382 | 0 | — | 2026-12-27 04:04:10 | +1471 / -38 |
| SECOM | SECOM Passport for Web OV ECC CA 2024 | 10 | 10 | 0 | — | 2026-12-27 04:04:11 | +0 / -0 |
| NII | NII Open Domain CA - G8 RSA | 19,977 | 19,545 | 0 | — | 2026-12-27 04:04:12 | +1651 / -78 |
| NII | NII Open Domain CA - G8 ECC | 302 | 293 | 0 | — | 2026-12-27 04:04:13 | +2 / -11 |
| NII | NII Open Domain CA - G7 RSA | 1,132 | 1,094 | 0 | — | 2026-12-27 04:04:01 | +102 / -82 |
| NII | NII Open Domain CA - G7 ECC | 143 | 123 | 0 | — | 2026-12-27 04:04:02 | +3 / -6 |

## プローブ証明書

| ホスト | 発行CA | シリアル | notBefore(JST) | CRL | OCSP | OCSP失効時刻(JST) | OCSP署名 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `nakamuragijyuku.jp` | JPRS Domain Validation Authority - G4 | `75F0658BB0817CD67CD1F2A1BFD38935` | 2025-12-26 11:07:57 JST | 失効 2026-12-22 09:14:18 JST | REVOKED | 2026-12-22 09:14:18 JST | OK |
| `www.nagama-shika.com` | JPRS Domain Validation Authority - G4 | `442E4FA1598379D7DEFA7ECA7D90471E` | 2026-02-13 14:04:21 JST | 失効 2026-12-22 09:29:58 JST | REVOKED | 2026-12-22 09:29:58 JST | OK |
| `dentpolis.com` | JPRS Domain Validation Authority - G4 | `11C1429272C9834775ADA31045FFC813` | 2025-12-30 20:14:11 JST | 失効 2026-12-22 09:15:03 JST | REVOKED | 2026-12-22 09:15:03 JST | OK |
| `www.oa-epic.com` | JPRS Domain Validation Authority - G4 | `41EF85B234E8324B9586EBEF9D524EE` | 2026-01-25 12:52:54 JST | 失効 2026-12-22 09:23:54 JST | REVOKED | 2026-12-22 09:23:54 JST | OK |
| `www.sgshop.jp` | JPRS Domain Validation Authority - G4 | `5E34436B1CAD3E45899126C81969FE90` | 2026-02-10 16:34:33 JST | 失効 2026-12-19 13:52:56 JST | REVOKED | 2026-12-19 13:52:56 JST | OK |
| `www.ran-ladies.com` | JPRS Domain Validation Authority - G4 | `4BB9A41207180CC42FBB18B173AE1685` | 2026-01-21 10:22:35 JST | 失効 2026-12-22 09:22:22 JST | REVOKED | 2026-12-22 09:22:22 JST | OK |
| `www.nuresenbei.jp` | JPRS Organization Validation Authority - G4 | `4A48A374DA08AFC3C387066203E24C96` | 2025-12-01 08:55:25 JST | 失効 2026-12-22 09:33:03 JST | REVOKED | 2026-12-22 09:33:03 JST | OK |
| `www.hoshinoel.jp` | JPRS Organization Validation Authority - G4 | `589C2E1F71D991BD96A6B8848C0A7B66` | 2026-01-15 14:33:23 JST | 失効 2026-12-22 09:33:07 JST | REVOKED | 2026-12-22 09:33:07 JST | OK |
| `www.jpr-seravi.com` | JPRS DV RSA CA 2024 G1 | `82F9FBE0B97B6FDEA5C4B41E05C5848` | 2026-10-08 22:32:29 JST | 失効 2026-12-19 14:55:54 JST | REVOKED | 2026-12-19 14:55:54 JST | OK |
| `usrs.jp` | JPRS DV RSA CA 2024 G1 | `2760F972839EC2EA4C3371B29682267D` | 2026-10-07 18:34:18 JST | 失効 2026-12-19 14:54:59 JST | REVOKED | 2026-12-19 14:54:59 JST | OK |
| `road-faq.mlit.go.jp` | SECOM Passport for Web SR 3.0 CA | `18501200408E02081F32CFE689DB41FB` | 2026-02-16 17:12:42 JST | 失効 2026-12-26 12:57:43 JST | REVOKED | 2026-12-26 12:57:43 JST | OK |
| `www.aioichuo.com` | SECOM Passport for Web OV RSA CA 2024 | `1D0CFF9798F7E28F3DF1F5B05ECC5BCA` | 2026-06-16 17:41:49 JST | 失効 2026-12-19 10:57:15 JST | REVOKED | 2026-12-19 10:57:15 JST | OK |
| `ecs-cdn01.magaseek.com` | SECOM Passport for Web OV RSA CA 2024 | `118E9D06B8379C5F2FD629F149FD8902` | 2026-08-03 11:21:45 JST | 失効 2026-12-19 11:24:53 JST | REVOKED | 2026-12-19 11:24:53 JST | OK |
| `libcd1.lib.chukyo-u.ac.jp` | NII Open Domain CA - G7 RSA | `1DCED2AE942236BE2E26786C567693B5` | 2025-11-25 18:23:13 JST | 失効 2026-12-19 09:56:31 JST | REVOKED | 2026-12-19 09:56:31 JST | OK |
| `cerlfile01.kek.jp` | NII Open Domain CA - G7 ECC | `70C8E0BF8DFA3B5E9EAA52571E32C53` | 2026-02-10 16:08:08 JST | 失効 2026-12-19 10:00:28 JST | REVOKED | 2026-12-19 10:00:28 JST | OK |
| `autoreg.b.cii.u-fukui.ac.jp` | NII Open Domain CA - G8 RSA | `1C6B711C8F65D1B7D67D3C97C230F0BA` | 2026-03-02 09:33:14 JST | 失効 2026-12-19 10:55:58 JST | REVOKED | 2026-12-19 10:55:58 JST | OK |
| `pflow.csis.u-tokyo.ac.jp` | NII Open Domain CA - G8 RSA | `F89A08CEAABD6D5D1E7746F165FB32C` | 2026-07-14 11:38:55 JST | 失効 2026-12-19 10:51:37 JST | REVOKED | 2026-12-19 10:51:37 JST | OK |

## 前回スナップショットとの差分

| ブランド | 中間CA | 追加 | 削除 |
| --- | --- | --- | --- |
| JPRS | JPRS DV RSA CA 2024 G1 | +4 | -1,636 |
| SECOM | SECOM Passport for Web SR 3.0 CA | +869 | -34 |
| SECOM | SECOM Passport for Web OV RSA CA 2024 | +1,471 | -38 |
| NII | NII Open Domain CA - G8 RSA | +1,651 | -78 |
| NII | NII Open Domain CA - G8 ECC | +2 | -11 |
| NII | NII Open Domain CA - G7 RSA | +102 | -82 |
| NII | NII Open Domain CA - G7 ECC | +3 | -6 |

## メモ

- CRL署名検証: 13/13 件で有効。
- OCSP応答の署名検証: 17/17 件で有効。
- 観測日に失効が記録された中間CA: 0/13 件。
- CRLの日時は失効処理時刻（JSTに換算）。CRLのthisUpdate/nextUpdateとは別。
- 失効総数・11/5以降の件数には、本件インシデント以外の失効も含まれる。
- OCSPの`good`はスナップショット時点の状態で、将来も失効しないことを意味しない。
- CRLはCDN経由のため、`Last-Modified`・`Age`・`thisUpdate`を確認する必要がある。
