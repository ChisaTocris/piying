set -e
# 路演视频 v2：开场 v5 + 游戏（第一日盘问放慢；泼水 153–247 秒 2 倍速；点火把 279–292 秒 2 倍速）。一段一段切，再接起来（省内存）
cd "$(dirname "$0")"   # 在这个文件夹里跑
OPEN=${OPEN:-../../视频/居庸关开场_v5.mp4}   # 开场视频
G=${1:-road3_game.mp4}; OUT=${OUT:-居庸七日_路演视频_v2.mp4}
python3 mix.py $G.json ${G%.mp4}_mix.f32
mkdir -p seg; rm -f seg/*.mp4 seg/list.txt
ENC="-c:v libx264 -preset veryfast -crf 21 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -ar 48000 -ac 2"
ffmpeg -v error -y -i "$OPEN" -vf "fps=30,scale=1920:1080,setsar=1" -af aresample=48000 $ENC seg/s0.mp4
echo "file 's0.mp4'" > seg/list.txt
i=1
for s in 0:153:1 153:247:2.5 247:279:1 279:292:2.5 292:400:1; do
  IFS=: read a b k <<< "$s"; d=$((b-a))
  if [ $k = 1 ]; then VF="setsar=1"; AF="anull"; else VF="setpts=PTS/$k,setsar=1"; AF=$([ $k = 2.5 ] && echo "atempo=2,atempo=1.25" || echo "atempo=$k"); fi
  ffmpeg -v error -y -ss $a -t $d -i $G -f f32le -ar 48000 -ac 2 -ss $a -t $d -i ${G%.mp4}_mix.f32 \
    -map 0:v -map 1:a -vf "$VF" -af "$AF" -shortest $ENC seg/s$i.mp4
  echo "file 's$i.mp4'" >> seg/list.txt; i=$((i+1))
done
ffmpeg -v error -y -f concat -safe 0 -i seg/list.txt -c copy -movflags +faststart "$OUT"
ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$OUT"
