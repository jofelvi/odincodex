"""Saca de las propias imágenes los materiales de la columna, repetibles sin costuras.

piedra.webp (1024 x 1024): basalto sintetizado con retazos del pedestal.
trenza.webp (256 x 2048): la trenza de bronce de un pilar del salón, enderezada; se
repite en espejo a lo alto.

Uso: python materiales.py <carpeta odincodex-vikingo> <public/viaje> [vista.jpg]
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
leer = lambda r: np.asarray(Image.open(SRC / r).convert("RGB")).astype(np.float32)
guardar = lambda a, n, q: Image.fromarray(np.uint8(np.clip(a, 0, 255))).save(OUT / n, quality=q, method=6)


def plano(a, sigma):
    """Quita la luz general y deja solo la textura."""
    return a / (cv2.GaussianBlur(a, (0, 0), sigma) + 1) * a.mean((0, 1))


# ── Piedra ──
ref = leer("modelo-3d/odin-referencia.png")
muestras = [plano(ref[y0:y1, x0:x1], 30) for x0, y0, x1, y1 in [(465, 1818, 1480, 1980)]]
media = np.mean([m.mean((0, 1)) for m in muestras], 0)
muestras = [m - m.mean((0, 1)) for m in muestras]
N, R = 1024, 150
rng = np.random.default_rng(3)
g = np.hanning(R)[:, None] * np.hanning(R)[None]
suma, w2 = np.zeros((N, N, 3), np.float32), np.zeros((N, N, 1), np.float32)
pesos = np.array([m.shape[0] * m.shape[1] for m in muestras], float)
for gy in range(0, N, 32):
    for gx in range(0, N, 32):
        m = muestras[rng.choice(len(muestras), p=pesos / pesos.sum())]
        y, x = rng.integers(0, m.shape[0] - R + 1), rng.integers(0, m.shape[1] - R + 1)
        r = m[y:y + R, x:x + R]
        if rng.random() < 0.5:
            r = r[:, ::-1]
        # Pocos retazos dominan cada punto: así se conserva el grano.
        p = (g * rng.random() ** 6)[:, :, None].astype(np.float32)
        yy, xx = np.ix_((gy + np.arange(R) + rng.integers(0, 16)) % N, (gx + np.arange(R) + rng.integers(0, 16)) % N)
        suma[yy, xx] += r * p
        w2[yy, xx] += p ** 2
piedra = media + suma / np.sqrt(w2 + 1e-6)
guardar(piedra, "piedra.webp", 88)

# ── Trenza: el pilar izquierdo del salón, en coordenadas del original ──
salon = leer("dioses/salon-imponente-odin.png")
E = salon.shape[1] / 1600
esquinas = np.float32([(119, 40), (181, 40), (155, 575), (91, 575)]) * E
AN, AL = 256, 2212
tira = cv2.warpPerspective(salon, cv2.getPerspectiveTransform(esquinas, np.float32([(0, 0), (AN, 0), (AN, AL), (0, AL)])), (AN, AL), flags=cv2.INTER_CUBIC)
lum = tira.mean(2)
franja = cv2.GaussianBlur(lum.mean(1)[:, None], (0, 0), 120)
tira = tira / (franja[:, :, None] + 4) * 105
trenza = cv2.resize(tira[60:-60, 2:214], (256, 2048), interpolation=cv2.INTER_AREA)
guardar(trenza, "trenza.webp", 92)
if len(sys.argv) > 3:
    v = np.hstack([np.tile(piedra, (2, 2, 1))[:1500, :1500], trenza[:1500]])
    Image.fromarray(np.uint8(np.clip(v, 0, 255))).save(sys.argv[3])
