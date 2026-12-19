#!/usr/bin/env bash
# 失効スナップショットを取得し、変更があれば現在のブランチにコミットしてpushする。
# push後、オープンなPRがなければ作成し、PRを代理mergeしてブランチをmainに同期する。
# 変更がない回はPRを作成しない。3時間ごとの定期実行を想定している。
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"

BRANCH="${REVOCATION_BRANCH:-analysis/ca-revocation-snapshots}"
PR_TITLE_BASE="中間CAの失効スナップショット更新"
PR_BODY_FILE="$REPO_ROOT/analysis/revocation-observation/PR_BODY.md"
LOG_DIR="$REPO_ROOT/analysis/revocation-observation/history"
LOG_FILE="$LOG_DIR/run-and-push.log"
mkdir -p "$LOG_DIR"

# 標準出力とログの両方へ出す。*.log は .gitignore 対象。
exec > >(tee -a "$LOG_FILE") 2>&1
export GIT_TERMINAL_PROMPT=0
export GH_PROMPT_DISABLED=1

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
git fetch origin main
git checkout "$BRANCH"

# 前回のmerge後にブランチがmainへ同期できていない場合は、mainまで進める。
if git merge-base --is-ancestor HEAD origin/main; then
  git reset --hard origin/main
else
  git pull --rebase origin "$BRANCH"
  git merge --ff-only origin/main
fi

python3 analysis/revocation-observation/collect.py
SNAPSHOT="$(ls -1dt analysis/revocation-observation/snapshots/*/ | head -n 1 | xargs -r basename)"

# 新しいスナップショットがあればコミットする。
if [ -n "$(git status --porcelain -- analysis/revocation-observation)" ]; then
  git add analysis/revocation-observation
  git commit -m "analysis: update revocation snapshot ${SNAPSHOT}"
else
  echo "no new snapshot changes"
fi

# mainより進んでいるコミットがなければ、pushもPRも不要。
AHEAD="$(git rev-list --count origin/main..HEAD)"
if [ "$AHEAD" -eq 0 ]; then
  echo "no changes to push or merge"
  exit 0
fi

# 取得中にremoteが進んだ場合に備えて、rebaseして再pushする。
pushed=0
for attempt in 1 2 3; do
  if git push origin "$BRANCH"; then
    echo "pushed $(git rev-parse --short HEAD) (${SNAPSHOT})"
    pushed=1
    break
  fi
  echo "push failed (attempt ${attempt}); rebasing on origin/${BRANCH}"
  git pull --rebase origin "$BRANCH"
done
if [ "$pushed" -ne 1 ]; then
  echo "push failed after retries"
  exit 1
fi

if [ ! -f "$PR_BODY_FILE" ]; then
  echo "PR body file not found: $PR_BODY_FILE"
  exit 1
fi
if ! command -v gh >/dev/null 2>&1; then
  echo "gh command not found; cannot create or merge PR"
  exit 1
fi

# オープンなPRがなければ作成する。既存PRはpush済みのコミットで更新される。
PR_URL="$(gh pr list --head "$BRANCH" --state open --json url --limit 1 --jq '.[0].url // ""')"
if [ -z "$PR_URL" ]; then
  echo "no open PR; creating PR for $BRANCH -> main"
  if ! PR_URL="$(gh pr create --base main --head "$BRANCH" --title "${PR_TITLE_BASE} ${SNAPSHOT}" --body-file "$PR_BODY_FILE")"; then
    echo "gh pr create failed; checking for an existing open PR"
    PR_URL="$(gh pr list --head "$BRANCH" --state open --json url --limit 1 --jq '.[0].url // ""' || true)"
    if [ -z "$PR_URL" ]; then
      echo "could not create or find an open PR"
      exit 1
    fi
  fi
fi
echo "PR: $PR_URL"

# PRを代理mergeする。required checksは設定されていないが、反映待ちに備えて少し再試行する。
merged=0
for attempt in 1 2 3; do
  if gh pr merge "$PR_URL" --merge; then
    merged=1
    break
  fi
  echo "merge failed (attempt ${attempt}); waiting 10s"
  sleep 10
done
if [ "$merged" -ne 1 ]; then
  echo "PR merge failed after retries"
  exit 1
fi

# merge状態とmainへの反映を確認する。
state=""
for attempt in 1 2 3 4 5 6; do
  state="$(gh pr view "$PR_URL" --json state --jq .state)"
  if [ "$state" = "MERGED" ]; then
    break
  fi
  echo "PR state is ${state}; waiting for MERGED"
  sleep 5
done
if [ "$state" != "MERGED" ]; then
  echo "PR did not reach MERGED state (last state: ${state})"
  exit 1
fi

git fetch origin main
if ! git merge-base --is-ancestor HEAD origin/main; then
  echo "current HEAD is not contained in origin/main; refusing to reset branch"
  exit 1
fi
git reset --hard origin/main
git push origin "$BRANCH"

echo "merged PR: $PR_URL"
echo "branch ${BRANCH} synced to origin/main $(git rev-parse --short origin/main)"
