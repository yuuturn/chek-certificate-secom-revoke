## 概要

- Bugzilla 2096366 のTLS対象中間CA 13件について、CRLとOCSPの失効スナップショットを取得・保存する。
- このPRは定期実行ランナーが作成するスナップショット更新PRで、マージ後にブランチを `main` へ同期する。
- 取得・検証・差分・Markdownレポート生成は `analysis/revocation-observation/collect.py` が行う。
- 定期実行は `analysis/revocation-observation/run-and-push.sh` が行い、スナップショットをcommit/pushした後にこのPRを作成・更新して代理mergeする。

## 確認方法

- 全体の説明: [analysis/revocation-observation/README.md](analysis/revocation-observation/README.md)
- 最新の集計: `analysis/revocation-observation/snapshots/<UTC時刻>/summary.md`
- CRL/OCSPの検証結果と前回比: `analysis/revocation-observation/snapshots/<UTC時刻>/manifest.json`

## 注意

- CRL/OCSPの生データを保存するため、スナップショット1回あたり約2.1MB増加する。
- 失効件数には本件インシデント以外の失効も含まれる。
- 変更がない定期実行ではPRを作成しない。
