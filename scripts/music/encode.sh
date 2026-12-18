#!/bin/sh
# Encodes the synthesised soundtrack (scripts/music/synth.py) into public/audio as 160 kbps MP3s.
#   python3 scripts/music/synth.py /tmp/music && sh scripts/music/encode.sh /tmp/music
set -e
for f in "$1"/music_*.wav; do
  id=$(basename "$f" .wav)
  ffmpeg -loglevel error -y -i "$f" -codec:a libmp3lame -b:a 160k "public/audio/$id.mp3"
done
