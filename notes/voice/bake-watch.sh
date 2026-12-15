#!/usr/bin/env bash
# Runs a gen-voice bake and stops it the moment gen-voice gives up on the requested model.
#
#   bash bake-watch.sh LOG -- COMMAND...
#   e.g. NODE_USE_ENV_PROXY=1 ELEVENLABS_API_KEY=sk_placeholder \
#        bash bake-watch.sh /tmp/bake.log -- npx tsx scripts/gen-voice.ts --model eleven_v4_turbo
#
# gen-voice.ts switches to eleven_multilingual_v2 for the rest of the run when ElevenLabs answers
# 400/404/422 with "model" in the body, and carries on: that costs twice as much per character
# and drops the delivery tags. This copies COMMAND's output to the screen and to LOG line by
# line, and kills COMMAND with all its child processes (npx, tsx, node) as soon as the
# "switching to" line appears. Requests already in flight may still finish and be billed.
# Exits with COMMAND's own status, or 3 if it stopped it.
# (The lines are read with bash's read, not awk: mawk reads a pipe in big blocks, so it would
# only see the line once the whole bake had finished.)
set -u
if [ $# -lt 3 ] || [ "$2" != "--" ]; then
  echo "usage: bash bake-watch.sh LOG -- COMMAND..." >&2
  exit 2
fi
log=$1
shift 2
dir=$(mktemp -d "${TMPDIR:-/tmp}/bake-watch.XXXXXX")
trap 'rm -rf "$dir"' EXIT   # also after Ctrl-C, which stops COMMAND too (node resets SIGINT to default)
fifo=$dir/out
mkfifo "$fifo"
: > "$log"
"$@" > "$fifo" 2>&1 < /dev/null &
pid=$!
seen=0
while IFS= read -r line || [ -n "$line" ]; do
  printf '%s\n' "$line"
  printf '%s\n' "$line" >> "$log"
  case $line in
    *"switching to"*)
      msg="bake-watch: gen-voice fell back to another model, so the bake was stopped"
      printf '%s\n' "$msg"
      printf '%s\n' "$msg" >> "$log"
      seen=1
      break
      ;;
  esac
done < "$fifo"
if [ "$seen" = 1 ]; then
  tree() { echo "$1"; local c; for c in $(pgrep -P "$1"); do tree "$c"; done; }
  kill -TERM $(tree "$pid") 2>/dev/null
  wait "$pid" 2>/dev/null
  rm -rf "$dir"
  exit 3
fi
wait "$pid"
status=$?
rm -rf "$dir"
exit "$status"
