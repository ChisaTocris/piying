set -e
# 路演视频 v3（3 分钟）：开场 v5 + 游戏。第一日剪掉军士那一个（74.5–102.2 秒，0.4 秒淡入淡出接），其余各段提速
cd "$(dirname "$0")"   # 在这个文件夹里跑
OPEN=${OPEN:-../../视频/居庸关开场_v5.mp4}   # 开场视频
G=${1:-road3_game.mp4}; python3 mix.py $G.json ${G%.mp4}_mix.f32; M=${G%.mp4}_mix.f32; OUT=${OUT:-居庸七日_路演视频_v3.mp4}
mkdir -p seg3; rm -f seg3/*
ENC="-c:v libx264 -preset veryfast -crf 21 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -ar 48000 -ac 2"
tempo(){ case $1 in 1) echo anull;; 2.5) echo "atempo=2,atempo=1.25";; 3) echo "atempo=2,atempo=1.5";; *) echo "atempo=$1";; esac; }
cut(){ # 名字 起 止 倍速 [结尾淡出秒]
  local n=$1 a=$2 b=$3 k=$4 fo=${5:-0}; local d=$(python3 -c "print($b-$a)"); local od=$(python3 -c "print(($b-$a)/$k)")
  local VF="setpts=PTS/$k,setsar=1" AF="$(tempo $k)"
  if [ "$fo" != 0 ]; then VF="$VF,fade=t=out:st=$(python3 -c "print($od-$fo)"):d=$fo"; AF="$AF,afade=t=out:st=$(python3 -c "print($od-$fo)"):d=$fo"; fi
  ffmpeg -v error -y -ss $a -t $d -i $G -f f32le -ar 48000 -ac 2 -ss $a -t $d -i $M -map 0:v -map 1:a -vf "$VF" -af "$AF" -shortest $ENC seg3/$n.mp4
}
ffmpeg -v error -y -i "$OPEN" -vf "fps=30,scale=1920:1080,setsar=1" -af aresample=48000 $ENC seg3/s0.mp4
cut s1 0 20 1.25
cut s2a 20 74.5 1.4
cut s2b 102.2 136.7 1.4
cut s3 136.7 153 1.4
cut s4 153 247 2.5
cut s5 247 279 1.4
cut s6 279 292 2.5
cut s7 292 303 1 1.5
# 第一日两段用 0.4 秒淡入淡出接起来
DA=$(ffprobe -v error -show_entries format=duration -of csv=p=0 seg3/s2a.mp4)
ffmpeg -v error -y -i seg3/s2a.mp4 -i seg3/s2b.mp4 -filter_complex \
 "[0:v][1:v]xfade=transition=fade:duration=0.4:offset=$(python3 -c "print($DA-0.4)")[v];[0:a][1:a]acrossfade=d=0.4[a]" \
 -map "[v]" -map "[a]" $ENC seg3/s2.mp4
printf "file 's0.mp4'\nfile 's1.mp4'\nfile 's2.mp4'\nfile 's3.mp4'\nfile 's4.mp4'\nfile 's5.mp4'\nfile 's6.mp4'\nfile 's7.mp4'\n" > seg3/list.txt
ffmpeg -v error -y -f concat -safe 0 -i seg3/list.txt -c copy -movflags +faststart "$OUT"
for f in seg3/s*.mp4; do echo $f $(ffprobe -v error -show_entries format=duration -of csv=p=0 $f); done
ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$OUT"
