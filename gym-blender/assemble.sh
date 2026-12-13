#!/bin/bash
# Assemble les images Cycles (720x1280) en vidéo finale 1080x1920 : agrandissement, halo, grain, titres, son.
set -e; cd "$(dirname "$0")"
OUT=${1:-out/forge-club-blender.mp4}; mkdir -p out
P=post
card() { echo "[$1:v]format=rgba,fade=t=in:st=$2:d=0.4:alpha=1,fade=t=out:st=$3:d=0.35:alpha=1[c$1]"; }
ffmpeg -v error -y -framerate 24 -i frames/%04d.png \
  -loop 1 -t 24 -i $P/card_A.png -loop 1 -t 24 -i $P/card_B.png -loop 1 -t 24 -i $P/card_C.png \
  -loop 1 -t 24 -i $P/card_D.png -loop 1 -t 24 -i $P/card_E.png -i $P/music.wav \
  -filter_complex "[0:v]format=gbrp,scale=1080:1920:flags=lanczos,format=gbrp,unsharp=5:5:0.5,format=gbrp,split[base][hi];\
[hi]colorlevels=rimin=0.72:gimin=0.72:bimin=0.72,gblur=sigma=28,format=gbrp[gl];[base][gl]blend=all_mode=screen:all_opacity=0.32,format=rgb24,vignette=PI/5,noise=alls=4:allf=t,format=yuv420p,fade=t=in:st=0:d=0.6,fade=t=out:st=23.3:d=0.7[v0];\
$(card 1 0.8 3.15);$(card 2 4.6 8.5);$(card 3 10.45 12.2);$(card 4 13.4 16.5);$(card 5 19.0 23.4);\
[v0][c1]overlay[v1];[v1][c2]overlay[v2];[v2][c3]overlay[v3];[v3][c4]overlay[v4];[v4][c5]overlay,format=yuv420p[v]" \
  -map "[v]" -map 6:a -t 24 -c:v libx264 -crf 17 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k "$OUT"
echo "-> $OUT"
