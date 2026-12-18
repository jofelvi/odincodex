"""Prepara las escenas del viaje en WebP de alta calidad, más su mapa de profundidad.

Por escena salen tres tamaños: -xl (2688, el original), -md (1920) y -v, un recorte
vertical 4:5 a toda la altura para teléfonos, centrado en el personaje. Los centros
(SUJETO) son los mismos `subject` de src/components/sections/Journey/stops.ts.

La profundidad se dibuja a mano (polígonos de cercanía, 0 = cielo, 1 = primer plano)
y un filtro guiado la ajusta a los bordes reales de la imagen. Coordenadas en un
lienzo de 1600 x 905, el mismo encuadre de las imágenes originales.

Uso: python escenas.py <carpeta odincodex-vikingo> <public/viaje>
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
W, H = 1600, 905
SUJETO = {"salon": 0.86, "puerto": 0.8, "valhalla": 0.78, "bifrost": 0.76, "heimdall": 0.74, "thor": 0.68, "asgard": 0.8, "forseti": 0.76, "drakkar": 0.78}
K = 1600 / 960  # las cuatro escenas nuevas se midieron sobre una vista de 960 px


def k(*pts):
    return [(x * K, y * K) for x, y in pts]


def m(*pts):
    """Medidas sobre una vista de 1344 px."""
    return [(x * 1600 / 1344, y * 1600 / 1344) for x, y in pts]


def salon():
    """Pasillo en perspectiva: la cercanía crece con la distancia al punto de fuga."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    vx, vy = 1385, 735
    izq, der = np.clip((vx - x) / vx, 0, 1), np.clip((x - vx) / 260, 0, 1) * 0.75
    piso, techo = np.clip((y - vy) / (H - vy), 0, 1), np.clip((vy - y) / vy, 0, 1) * 0.8
    d = np.maximum.reduce([izq, der, piso, techo]) * 0.92 + 0.06
    odin = [(1130, 760), (1250, 600), (1262, 440), (1290, 220), (1330, 280), (1420, 285), (1470, 360), (1540, 440), (1545, 760)]
    capa = np.zeros((H, W), np.float32)
    cv2.fillPoly(capa, [np.int32(odin)], 1.0)
    d = np.where(capa > 0, 0.2, d)
    for pts, v in [([(838, 525), (975, 525), (975, 595), (838, 595)], 0.62), ([(845, 520), (885, 320), (885, 0), (905, 0), (908, 320), (970, 520)], 0.62)]:
        cv2.fillPoly(d, [np.int32(pts)], v)
    return d


# nombre: (archivo, cielo, [(polígono, cercanía arriba, cercanía abajo)])
ESCENAS = {
    "puerto": ("futurista/puerto.png", 0.04, [
        (m((560, 300), (900, 180), (1170, 60), (1344, 30), (1344, 400), (560, 400)), 0.1, 0.14),
        (m((0, 500), (440, 520), (800, 740), (800, 760), (0, 760)), 0.2, 0.85),
        (m((240, 400), (340, 360), (405, 400), (405, 510), (240, 500)), 0.22, 0.22),
        (m((400, 370), (440, 295), (690, 230), (700, 505), (400, 505)), 0.3, 0.3),
        (m((570, 400), (860, 220), (872, 515), (580, 505)), 0.38, 0.38),
        (m((740, 400), (1085, 200), (1085, 540), (750, 520)), 0.48, 0.48),
        (m((985, 380), (1320, 80), (1344, 80), (1344, 590), (985, 550)), 0.62, 0.7),
        (m((240, 500), (700, 505), (1344, 570), (1344, 760), (805, 760), (780, 660), (440, 530)), 0.25, 1.0),
        (m((420, 560), (490, 500), (800, 625), (805, 760), (620, 760), (430, 650)), 0.72, 0.92)]),
    "valhalla": ("dioses/valhalla.png", 0.05, [
        ([(0, 800), (150, 780), (640, 660), (900, 700), (900, 905), (0, 905)], 0.2, 0.4),
        ([(636, 565), (700, 570), (1000, 360), (1400, 170), (1495, 10), (1535, 30), (1530, 340), (1600, 440), (1600, 660), (1030, 690), (640, 715)], 0.42, 0.42),
        ([(1170, 650), (1170, 520), (1270, 370), (1350, 440), (1350, 650)], 0.16, 0.2),
        ([(1040, 690), (1390, 650), (1380, 720), (1100, 905), (420, 905), (700, 790)], 0.4, 0.8),
        ([(1310, 770), (1390, 660), (1600, 565), (1600, 905), (990, 905)], 0.6, 1.0)]),
    "bifrost": ("dioses/bifrost.png", 0.04, [
        (k((430, 200), (560, 170), (700, 150), (960, 100), (960, 300), (430, 330)), 0.1, 0.16),
        (k((735, 150), (850, 10), (880, 60), (960, 110), (960, 170), (735, 165)), 0.12, 0.14),
        (k((408, 230), (520, 195), (810, 165), (825, 185), (470, 235), (860, 310), (860, 400), (760, 470), (700, 420), (410, 270)), 0.22, 0.75),
        (k((410, 265), (700, 420), (765, 440), (700, 470), (600, 480), (590, 330), (490, 440), (480, 300), (420, 340)), 0.32, 0.7),
        (k((840, 280), (960, 320), (960, 544), (470, 544), (640, 455), (770, 470), (880, 400)), 0.8, 1.0)]),
    "heimdall": ("dioses/heimdall.png", 0.04, [
        (k((0, 480), (160, 440), (380, 270), (430, 100), (540, 100), (560, 240), (560, 544), (0, 544)), 0.14, 0.3),
        (k((270, 544), (440, 350), (440, 290), (560, 210), (665, 190), (645, 130), (650, 60), (700, 40), (760, 70), (830, 200), (960, 290), (960, 544)), 0.6, 0.78),
        (k((565, 400), (740, 330), (830, 220), (825, 150), (880, 130), (950, 160), (900, 290), (760, 400), (600, 450)), 0.95, 0.95)]),
    "thor": ("dioses/thor.png", 0.05, [
        ([(440, 905), (560, 720), (700, 570), (850, 500), (845, 380), (870, 200), (920, 110), (1010, 100), (1110, 150), (1230, 320), (1370, 470), (1600, 660), (1600, 905)], 0.58, 0.8),
        ([(1180, 225), (1200, 120), (1290, 70), (1330, 15), (1390, 60), (1530, 60), (1555, 150), (1430, 220), (1530, 400), (1575, 560), (1540, 780), (1290, 820), (1330, 560), (1380, 470), (1290, 320)], 0.95, 0.85)]),
    "asgard": ("dioses/asgard.png", 0.04, [
        (k((0, 375), (180, 405), (340, 385), (480, 350), (480, 544), (0, 544)), 0.24, 0.5),
        (k((350, 400), (560, 220), (690, 170), (780, 70), (800, 50), (890, 90), (960, 130), (960, 544), (340, 544)), 0.2, 0.55),
        (k((500, 370), (590, 245), (640, 320), (720, 320), (840, 165), (890, 250), (960, 220), (960, 330), (520, 400)), 0.4, 0.5),
        (k((580, 360), (600, 400), (960, 240), (960, 544), (420, 544), (600, 450)), 0.72, 1.0)]),
    "forseti": ("dioses/forseti.png", 0.06, [
        (k((290, 0), (960, 0), (960, 430), (290, 500)), 0.2, 0.24),
        (k((395, 80), (470, 80), (450, 330), (410, 330)), 0.42, 0.42),
        (k((880, 0), (960, 0), (960, 180), (900, 180)), 0.4, 0.4),
        (k((290, 544), (440, 380), (395, 290), (560, 290), (650, 180), (740, 150), (725, 80), (780, 35), (825, 80), (820, 130), (960, 170), (960, 544)), 0.58, 0.8),
        (k((750, 160), (790, 120), (830, 150), (910, 190), (880, 260), (840, 250), (835, 460), (805, 460), (805, 250), (755, 250)), 0.95, 0.95)]),
    "drakkar": ("direcciones/B-drakkar.png", 0.04, [
        ([(545, 260), (700, 60), (830, 0), (1600, 0), (1600, 700), (560, 700)], 0.12, 0.14),
        ([(0, 720), (1600, 720), (1600, 905), (0, 905)], 0.3, 0.95),
        ([(845, 90), (1060, 100), (1060, 0), (1080, 0), (1080, 130), (1290, 185), (1290, 410), (1200, 470), (880, 515)], 0.46, 0.46),
        ([(730, 660), (1000, 560), (1270, 420), (1345, 250), (1290, 120), (1350, 10), (1550, 110), (1510, 200), (1420, 190), (1480, 480), (1440, 750), (1200, 745), (730, 700)], 0.66, 0.78)]),
}


def dibujar(cielo, formas):
    d = np.full((H, W), cielo, np.float32)
    filas = np.arange(H, dtype=np.float32)[:, None]
    for pts, arriba, abajo in formas:
        p = np.int32(pts)
        capa = np.zeros((H, W), np.uint8)
        cv2.fillPoly(capa, [p], 1)
        y0, y1 = p[:, 1].min(), p[:, 1].max()
        g = arriba + (abajo - arriba) * np.clip((filas - y0) / max(1, y1 - y0), 0, 1)
        d = np.where(capa > 0, np.broadcast_to(g, d.shape), d)
    return d


def filtro_guiado(guia, p, r, eps):
    b = lambda a: cv2.boxFilter(a, -1, (2 * r + 1, 2 * r + 1))
    mi, mp = b(guia), b(p)
    a = (b(guia * p) - mi * mp) / (b(guia * guia) - mi * mi + eps)
    return b(a) * guia + b(mp - a * mi)


OUT.mkdir(parents=True, exist_ok=True)
vistas = []
for nombre in ["salon", *ESCENAS]:
    archivo = "dioses/salon-imponente-odin.png" if nombre == "salon" else ESCENAS[nombre][0]
    img = cv2.imdecode(np.fromfile(SRC / archivo, np.uint8), cv2.IMREAD_COLOR)
    prof = salon() if nombre == "salon" else dibujar(*ESCENAS[nombre][1:])
    gris = cv2.cvtColor(cv2.resize(img, (W, H), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    prof = cv2.GaussianBlur(prof.astype(np.float32), (0, 0), 3)
    prof = np.clip(filtro_guiado(gris, prof, 14, 2e-3), 0, 1)
    prof = cv2.GaussianBlur(prof, (0, 0), 4)
    chica = cv2.resize(prof, (960, 543), interpolation=cv2.INTER_AREA)
    original = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    aw, ah = original.size
    ancho_v = round(ah * 0.8)
    x = round(min(max(SUJETO[nombre] * aw - ancho_v / 2, 0), aw - ancho_v))
    for sufijo, version, q in [
        ("xl", original, 90),
        ("md", original.resize((1920, round(1920 * ah / aw)), Image.LANCZOS), 90),
        ("v", original.crop((x, 0, x + ancho_v, ah)), 88),
    ]:
        version.save(OUT / f"{nombre}-{sufijo}.webp", quality=q, method=6)
    cv2.imencode(".webp", np.uint8(chica * 255), [cv2.IMWRITE_WEBP_QUALITY, 92])[1].tofile(OUT / f"{nombre}-z.webp")
    vistas.append(cv2.addWeighted(cv2.resize(img, (640, 362)), 0.25, cv2.resize(cv2.applyColorMap(np.uint8(chica * 255), cv2.COLORMAP_INFERNO), (640, 362)), 0.75, 0))
vistas.append(np.zeros_like(vistas[0]))
if len(sys.argv) > 3:
    hoja = np.vstack([np.hstack(vistas[i:i + 3]) for i in range(0, len(vistas) // 3 * 3, 3)])
    cv2.imencode(".jpg", hoja)[1].tofile(sys.argv[3])
