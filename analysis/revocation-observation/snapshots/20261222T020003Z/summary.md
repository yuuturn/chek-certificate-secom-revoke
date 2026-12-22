# 失効スナップショット 20261222T020003Z

- 観測時刻: 2026-12-22 11:00:03 JST (2026-12-22T02:00:03.309933Z)
- ベースライン: いいえ
- 対象: Bugzilla 2096366 のTLS対象中間CA 13件（S/MIME用は対象外）

## CRL集計

CRLは中間CAが発行する全失効証明書を含む。下の「失効総数」には本件以外の失効も含む。

| ブランド | 中間CA | 失効総数 | 11/5以降 | 観測日(JST)失効 | 観測日の失効時刻(JST) | CRL thisUpdate(JST) | 前回比 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| JPRS | JPRS Domain Validation Authority - G4 | 17,815 | 17,397 | 10,042 | 08:54:43–09:30:27 | 2026-12-22 10:34:03 | +10042 / -0 |
| JPRS | JPRS Organization Validation Authority - G4 | 727 | 703 | 88 | 09:33:02–09:33:18 | 2026-12-22 10:49:03 | +88 / -0 |
| JPRS | JPRS DV RSA CA 2024 G1 | 55,527 | 55,159 | 699 | 09:30:27–09:33:02 | 2026-12-22 10:49:08 | +699 / -0 |
| JPRS | JPRS OV RSA CA 2024 G1 | 2,124 | 2,115 | 26 | 09:33:18–09:33:23 | 2026-12-22 10:49:05 | +26 / -0 |
| JPRS | JPRS DV ECC CA 2024 G1 | 0 | 0 | 0 | — | 2026-12-22 10:34:08 | +0 / -0 |
| JPRS | JPRS OV ECC CA 2024 G1 | 0 | 0 | 0 | — | 2026-12-22 10:34:05 | +0 / -0 |
| SECOM | SECOM Passport for Web SR 3.0 CA | 2,693 | 2,631 | 0 | — | 2026-12-22 10:49:02 | +0 / -0 |
| SECOM | SECOM Passport for Web OV RSA CA 2024 | 5,098 | 5,027 | 0 | — | 2026-12-22 10:49:10 | +0 / -1 |
| SECOM | SECOM Passport for Web OV ECC CA 2024 | 10 | 10 | 0 | — | 2026-12-22 10:49:11 | +0 / -0 |
| NII | NII Open Domain CA - G8 RSA | 18,621 | 18,173 | 1 | 09:36:07–09:36:07 | 2026-12-22 10:49:12 | +1 / -33 |
| NII | NII Open Domain CA - G8 ECC | 310 | 300 | 0 | — | 2026-12-22 10:49:13 | +0 / -0 |
| NII | NII Open Domain CA - G7 RSA | 1,231 | 1,173 | 0 | — | 2026-12-22 10:49:02 | +0 / -2 |
| NII | NII Open Domain CA - G7 ECC | 154 | 133 | 0 | — | 2026-12-22 10:49:03 | +0 / -0 |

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
| `road-faq.mlit.go.jp` | SECOM Passport for Web SR 3.0 CA | `18501200408E02081F32CFE689DB41FB` | 2026-02-16 17:12:42 JST | 未掲載 | GOOD | — | OK |
| `www.aioichuo.com` | SECOM Passport for Web OV RSA CA 2024 | `1D0CFF9798F7E28F3DF1F5B05ECC5BCA` | 2026-06-16 17:41:49 JST | 失効 2026-12-19 10:57:15 JST | REVOKED | 2026-12-19 10:57:15 JST | OK |
| `ecs-cdn01.magaseek.com` | SECOM Passport for Web OV RSA CA 2024 | `118E9D06B8379C5F2FD629F149FD8902` | 2026-08-03 11:21:45 JST | 失効 2026-12-19 11:24:53 JST | REVOKED | 2026-12-19 11:24:53 JST | OK |
| `libcd1.lib.chukyo-u.ac.jp` | NII Open Domain CA - G7 RSA | `1DCED2AE942236BE2E26786C567693B5` | 2025-11-25 18:23:13 JST | 失効 2026-12-19 09:56:31 JST | REVOKED | 2026-12-19 09:56:31 JST | OK |
| `cerlfile01.kek.jp` | NII Open Domain CA - G7 ECC | `70C8E0BF8DFA3B5E9EAA52571E32C53` | 2026-02-10 16:08:08 JST | 失効 2026-12-19 10:00:28 JST | REVOKED | 2026-12-19 10:00:28 JST | OK |
| `autoreg.b.cii.u-fukui.ac.jp` | NII Open Domain CA - G8 RSA | `1C6B711C8F65D1B7D67D3C97C230F0BA` | 2026-03-02 09:33:14 JST | 失効 2026-12-19 10:55:58 JST | REVOKED | 2026-12-19 10:55:58 JST | OK |
| `pflow.csis.u-tokyo.ac.jp` | NII Open Domain CA - G8 RSA | `F89A08CEAABD6D5D1E7746F165FB32C` | 2026-07-14 11:38:55 JST | 失効 2026-12-19 10:51:37 JST | REVOKED | 2026-12-19 10:51:37 JST | OK |

## 前回スナップショットとの差分

| ブランド | 中間CA | 追加 | 削除 |
| --- | --- | --- | --- |
| JPRS | JPRS Domain Validation Authority - G4 | +10,042 | -0 |
| JPRS | JPRS Organization Validation Authority - G4 | +88 | -0 |
| JPRS | JPRS DV RSA CA 2024 G1 | +699 | -0 |
| JPRS | JPRS OV RSA CA 2024 G1 | +26 | -0 |
| SECOM | SECOM Passport for Web OV RSA CA 2024 | +0 | -1 |
| NII | NII Open Domain CA - G8 RSA | +1 | -33 |
| NII | NII Open Domain CA - G7 RSA | +0 | -2 |

## メモ

- CRL署名検証: 13/13 件で有効。
- OCSP応答の署名検証: 17/17 件で有効。
- 観測日に失効が記録された中間CA: 5/13 件。
- CRLの日時は失効処理時刻（JSTに換算）。CRLのthisUpdate/nextUpdateとは別。
- 失効総数・11/5以降の件数には、本件インシデント以外の失効も含まれる。
- OCSPの`good`はスナップショット時点の状態で、将来も失効しないことを意味しない。
- CRLはCDN経由のため、`Last-Modified`・`Age`・`thisUpdate`を確認する必要がある。
