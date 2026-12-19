#!/usr/bin/env bash
# 失効スナップショットを取得し、変更があれば現在のブランチにコミットしてpushする。
# 6時間ごとの定期実行を想定している。
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"

BRANCH="${REVOCATION_BRANCH:-analysis/ca-revocation-snapshots}"
LOG_DIR="$REPO_ROOT/analysis/revocation-observation/history"
LOG_FILE="$LOG_DIR/run-and-push.log"
mkdir -p "$LOG_DIR"

# 標準出力とログの両方へ出す。*.log は .gitignore 対象。
exec > >(tee -a "$LOG_FILE") 2>&1
export GIT_TERMINAL_PROMPT=0

echo "===== $(date -Is) ====="
echo "branch: $BRANCH"

# 同一ホストで二重起動しない。
exec 9>"$REPO_ROOT/.git/revocation-observation.lock"
if ! flock -n 9; then
  echo "another run is active; exiting without changes"
  exit 0
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "working tree is not clean; refusing to run"
  git status --short
  exit 1
fi

git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull --rebase origin "$BRANCH"

python3 analysis/revocation-observation/collect.py

if [ -z "$(git status --porcelain -- analysis/revocation-observation)" ]; then
  echo "no changes to commit"
  exit 0
fi

SNAPSHOT="$(ls -1dt analysis/revocation-observation/snapshots/*/ | head -n 1 | xargs -r basename)"
git add analysis/revocation-observation
git commit -m "analysis: update revocation snapshot ${SNAPSHOT}"

# 取得中にremoteが進んだ場合に備えて、rebaseして再pushする。
for attempt in 1 2 3; do
  if git push origin "$BRANCH"; then
    echo "pushed $(git rev-parse --short HEAD) (${SNAPSHOT})"
    exit 0
  fi
  echo "push failed (attempt ${attempt}); rebasing on origin/${BRANCH}"
  git pull --rebase origin "$BRANCH"
done

echo "push failed after retries"
exit 1
