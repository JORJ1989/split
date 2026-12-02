#!/bin/bash
# usage: tools/encode_demo.sh work/demo out.mp4   (expects s0 s1 s2 frame dirs, 300 frames each at 30 fps)
set -e
D=$1; OUT=$2
for i in 0 1 2; do
  IN=0.4; [ $i = 0 ] && IN=0.6
  ffmpeg -y -loglevel error -framerate 30 -i $D/s$i/f%04d.jpg \
    -vf "fade=t=in:st=0:d=$IN,fade=t=out:st=9.6:d=0.4,format=yuv420p" \
    -c:v libx264 -crf 18 -preset veryfast -pix_fmt yuv420p -r 30 $D/seg$i.tmp.mp4 && mv $D/seg$i.tmp.mp4 $D/seg$i.mp4
done
printf "file 'seg0.mp4'\nfile 'seg1.mp4'\nfile 'seg2.mp4'\n" > $D/list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i $D/list.txt -c copy -movflags +faststart $D/all.tmp.mp4 && mv $D/all.tmp.mp4 $OUT
