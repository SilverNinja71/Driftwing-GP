#!/usr/bin/env bash
# Tries bake-watch.sh on three fake bakes (no network): a model fallback, a clean run, a failing run.
cd /tmp/claude-0/s/739445758018/scratchpad/voice/test/guard || exit 1
export TMPDIR=/tmp/claude-0/s/739445758018/scratchpad/voice/test/tmp
W=/tmp/claude-0/s/739445758018/scratchpad/voice/bake-watch.sh
ok=0
for case in "fake-bake.mts 3" "fake-ok.mts 0" "fake-fail.mts 1"; do
  set -- $case
  start=$(date +%s.%N)
  bash "$W" "watch-${1%.mts}.log" -- nice -n 19 npx --no-install tsx "$1" > "watch-${1%.mts}.out" 2>&1
  code=$?
  secs=$(echo "$(date +%s.%N) - $start" | bc)
  left=$(pgrep -fc "tsx $1")
  lines=$(grep -c "made" "watch-${1%.mts}.log")
  verdict=FAIL; [ "$code" = "$2" ] && [ "$left" = 0 ] && verdict=PASS && ok=$((ok+1))
  printf '%s: exit %s (want %s), %.1f s, %s "made" lines in the log, %s processes left -> %s\n' "$1" "$code" "$2" "$secs" "$lines" "$left" "$verdict"
done
echo "$ok of 3 watchdog cases passed"
