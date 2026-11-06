#!/bin/zsh
# Maven bilan navbatma-navbat ishlash: bir vaqtda faqat bitta mvn jarayoni target/ ga yozadi.
LOCK=/private/tmp/claude-502/-Users-macbookair2020-Desktop-all-in-1-PROJECTS-TIRIK-TARIX/b574ec66-b91a-4970-b5df-759e115f8a7f/scratchpad/mvn.lock
cd "/Users/macbookair2020/Desktop/all-in-1/PROJECTS/TIRIK TARIX/backend" || exit 1
n=0
until mkdir "$LOCK" 2>/dev/null; do
  n=$((n+1)); [ $n -ge 240 ] && { echo "mvn-locked: lock timeout (10 min), removing stale lock"; rmdir "$LOCK" 2>/dev/null; }
  sleep 5
done
trap 'rmdir "$LOCK" 2>/dev/null' EXIT INT TERM
mvn -q "$@"
