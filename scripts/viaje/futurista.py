"""Exporta la versión futurista: las mismas escenas retocadas, en los tres tamaños de escenas.py.

La composición no cambia, así que usan los mapas de profundidad y la malla originales.
Del busto sale cyber/odin.webp: la imagen retocada, llevada al encuadre exacto de la
referencia (flujo óptico) para que caiga en su sitio sobre la escultura.

Uso: python futurista.py <carpeta odincodex-vikingo> <public/viaje> [vista.jpg]
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2]) / "cyber"
OUT.mkdir(parents=True, exist_ok=True)
SUJETO = {"salon": 0.86, "puerto": 0.8, "valhalla": 0.78, "bifrost": 0.76, "heimdall": 0.74, "thor": 0.68, "asgard": 0.8, "forseti": 0.76, "drakkar": 0.78}

for nombre, sujeto in SUJETO.items():
    img = Image.open(SRC / f"futurista/{nombre}.png").convert("RGB")
    aw, ah = img.size
    ancho = round(ah * 0.8)
    x = round(min(max(sujeto * aw - ancho / 2, 0), aw - ancho))
    img.save(OUT / f"{nombre}-xl.webp", quality=90, method=6)
    img.resize((1920, round(1920 * ah / aw)), Image.LANCZOS).save(OUT / f"{nombre}-md.webp", quality=90, method=6)
    img.crop((x, 0, x + ancho, ah)).save(OUT / f"{nombre}-v.webp", quality=88, method=6)

# ── Busto ──
leer = lambda r: np.asarray(Image.open(SRC / r).convert("RGB"))
vieja, nueva = leer("modelo-3d/odin-referencia.png"), leer("futurista/odin-referencia.png")
L = vieja.shape[0]
nueva = cv2.resize(nueva, (L, L), interpolation=cv2.INTER_LANCZOS4) if nueva.shape[0] != L else nueva
D = 1024
gris = lambda a: cv2.cvtColor(cv2.resize(a, (D, D), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2GRAY)
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
flujo = cv2.GaussianBlur(dis.calc(gris(vieja), gris(nueva), None), (0, 0), 14)
print("busto: desplazamiento medio y máximo (px de 2048):", np.abs(flujo).mean() * 2, np.abs(flujo).max() * 2)
grande = cv2.resize(flujo, (L, L)) * (L / D)
mx, my = np.meshgrid(np.arange(L, dtype=np.float32), np.arange(L, dtype=np.float32))
movida = cv2.remap(nueva, mx + grande[..., 0], my + grande[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

marca = np.full((L, L), cv2.GC_PR_FGD, np.uint8)
claro = (vieja.min(2) > 185) & (vieja.max(2).astype(int) - vieja.min(2) < 14)
marca[claro] = cv2.GC_BGD
marca[cv2.erode((~claro).astype(np.uint8), np.ones((25, 25))) > 0] = cv2.GC_FGD
cv2.grabCut(vieja[:, :, ::-1].copy(), marca, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK)
figura = ndimage.binary_fill_holes((marca == 1) | (marca == 3))
et, _ = ndimage.label(figura)
figura = et == np.bincount(et.ravel())[1:].argmax() + 1
# El fondo claro no puede asomar por el borde: el color de la figura se extiende hacia fuera.
borde = cv2.erode(figura.astype(np.uint8), np.ones((9, 9))) > 0
_, (iy, ix) = ndimage.distance_transform_edt(~borde, return_indices=True)
limpia = movida[iy, ix]
Image.fromarray(limpia).save(OUT / "odin.webp", quality=90, method=6)
# Las vetas miden 3 o 4 px: de lejos se mezclan con el bronce. Van aparte, algo más anchas, como mapa de luz.
def cian(a):
    f = a.astype(np.float32) / 255
    return np.minimum(f[..., 1], f[..., 2]) - f[..., 0]


luz = np.clip((cian(movida) - 0.16) / 0.22, 0, 1) * (cian(cv2.GaussianBlur(vieja, (0, 0), 6)) < 0.1) * borde
luz = cv2.dilate(luz.astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
luz = cv2.GaussianBlur(luz, (0, 0), 1.6) + cv2.GaussianBlur(luz, (0, 0), 14) * 0.9
Image.fromarray(np.uint8(np.clip(cv2.resize(luz, (D, D), interpolation=cv2.INTER_AREA), 0, 1) * 255)).save(OUT / "odin-luz.webp", quality=85, method=6)
if len(sys.argv) > 3:
    m = lambda a: cv2.resize(a, (900, 900), interpolation=cv2.INTER_AREA)
    Image.fromarray(np.hstack([m(vieja), m(limpia), m(cv2.cvtColor(np.uint8(np.clip(luz, 0, 1) * 255), cv2.COLOR_GRAY2RGB))])).save(sys.argv[3], quality=88)
