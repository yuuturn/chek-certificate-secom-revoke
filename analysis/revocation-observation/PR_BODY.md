## 概要

- Bugzilla 2096366 のTLS対象中間CA 13件について、CRLとOCSPの失効スナップショットを取得・保存する分析ツールを追加する。
- `analysis/revocation-observation/collect.py` で取得、CRL/OCSP署名検証、前回スナップショットとのシリアル差分、Markdownレポート生成を行う。
- `analysis/revocation-observation/run-and-push.sh` を3時間ごとに実行し、このブランチへスナップショットをcommit/pushする。
- PRが存在しない場合は自動作成し、既存のPRは後続コミットで更新する。

## 初回スナップショット

- 取得時刻: 2026-12-19 20:15:53 JST
- CRL署名検証: 13/13 OK、OCSP応答の署名検証: 17/17 OK
- 2026-12-19（JST）に失効が記録された中間CA: 10/13件
- 当日のCRL失効件数: 合計87,846件（本件以外の失効を含む）
- プローブ17件: 9件REVOKED、8件GOOD。CRLとOCSPの状態は17/17件で一致

## 注意

- CRL/OCSPの生データを保存するため、スナップショット1回あたり約2.1MB増加する。
- 失効件数には本件インシデント以外の失効も含まれる。
- `main` は変更しない。
- 詳細は [analysis/revocation-observation/README.md](analysis/revocation-observation/README.md) を参照。

このPRは定期実行により更新される。
