#!/usr/bin/env bash
# Saves the new numbers without piling up commits: when the newest commit is already a numbers commit,
# it is replaced. Otherwise one is added. Usage: save.sh <branch>
set -euo pipefail
branch=$1
message='Update profile numbers'
name='github-actions[bot]'
email='41898282+github-actions[bot]@users.noreply.github.com'
files=(assets profile/stats.json)

git add "${files[@]}"
if git diff --cached --quiet; then echo 'Nothing changed'; exit 0; fi
new=$(git stash create) # the files as this run made them
git reset -q --hard

for attempt in 1 2 3 4 5; do
  # Two commits deep, so the one before the numbers commit is known.
  git fetch -q --depth=2 origin "$branch"
  tip=$(git rev-parse FETCH_HEAD)
  git checkout -q --detach "$tip"
  git checkout -q "$new" -- "${files[@]}"
  if git diff --cached --quiet; then echo 'Already saved'; exit 0; fi

  amend=()
  if [ "$(git log -1 --format='%ae %s')" = "$email $message" ]; then amend=(--amend --reset-author); fi
  git -c user.name="$name" -c user.email="$email" commit -q "${amend[@]}" -m "$message"

  # Pushes only if the branch is still where it was a moment ago, so nobody's commit can be overwritten.
  if git push -q --force-with-lease="$branch:$tip" origin "HEAD:refs/heads/$branch"; then
    if [ ${#amend[@]} -gt 0 ]; then echo 'Replaced the last numbers commit'; else echo 'Added a numbers commit'; fi
    exit 0
  fi
  git reset -q --hard
  echo "The branch moved, trying again ($attempt)"
done
exit 1
