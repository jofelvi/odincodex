#!/usr/bin/env bash
# Fragmentos mudos para las paradas del recorrido, sacados de los videos cortos de cada sistema.
# El original trae una franja negra de 19 px a la izquierda y 32 px abajo: se recorta.
# Salen en BT.709 de rango limitado: con el rango completo del original, algunos navegadores los oscurecen.
# Uso: bash clips.sh <carpeta o URL de los *-short-landscape.mp4> <public/viaje/clips>
set -euo pipefail
src=$1 out=$2
# clip <sistema> <inicio1> <fin1> <inicio2> <fin2>: dos tramos unidos con un fundido de 0,4 s.
clip() {
  local d; d=$(awk "BEGIN{print $3-$2-0.4}")
  ffmpeg -v error -y -ss "$2" -to "$3" -i "$src/$1-short-landscape.mp4" -ss "$4" -to "$5" -i "$src/$1-short-landscape.mp4" \
    -filter_complex "[0:v]settb=AVTB,fps=30[a];[1:v]settb=AVTB,fps=30[b];[a][b]xfade=transition=fade:duration=0.4:offset=$d,crop=1856:1044:64:0,scale=1280:720:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p[v]" \
    -map "[v]" -an -c:v libx264 -preset veryslow -tune animation -crf 25 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "$out/$1.mp4"
  ffmpeg -v error -y -ss 2.5 -i "$out/$1.mp4" -frames:v 1 -vf scale=960:-1 -quality 82 "$out/$1.webp"
}
clip valhalla 14.6 23.4 42.4 49
clip bifrost 13 17.8 21 29
clip heimdall 14.6 22 39 45
clip thor 14.6 19 22.6 28.6
clip asgard 12.8 18 19.4 25.8
clip forseti 23.6 29.6 40.6 47
