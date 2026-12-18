"""Aligera el busto 3D de Odín (GLB) para la web, con el color horneado por vértice.

El modelo generado trae cientos de agujeros, así que se vuelve a construir: se llena un
volumen con su superficie, se cierra, se extrae la piel exterior (marching cubes) y cada
vértice toma posición, normal y color de los puntos originales más cercanos.
El detalle fino no está en el modelo: sale de la imagen con la que se generó, que mira
el busto de frente. Se proyecta sobre la malla, alineada con flujo óptico.

Salida: odin-malla.bin con uint32 vértices, uint32 índices; luego posición int16 x3,
normal int8 x3, color+cavidad uint8 x4 y referencia uint16 x4 (u, v, peso, 0) por
bloques alineados a 4 bytes, e índices uint16. Y odin.webp, la imagen sin su fondo.

Uso: python odin_malla.py <odin.glb> <odin-referencia.png> <carpeta public/viaje> [celda]
"""
import io
import json
import struct
import sys

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.optimize import minimize
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

datos = open(sys.argv[1], "rb").read()
celda = float(sys.argv[4]) if len(sys.argv) > 4 else 0.007
largo = struct.unpack("<I", datos[12:16])[0]
gltf = json.loads(datos[20:20 + largo])
bin_ = datos[20 + largo + 8:]


def vista(i):
    v = gltf["bufferViews"][i]
    o = v.get("byteOffset", 0)
    return bin_[o:o + v["byteLength"]]


def accesor(i, tipo, columnas):
    a = gltf["accessors"][i]
    return np.frombuffer(vista(a["bufferView"]), tipo, a["count"] * columnas, a.get("byteOffset", 0)).reshape(-1, columnas)


prim = gltf["meshes"][0]["primitives"][0]
at = prim["attributes"]
tri = accesor(prim["indices"], np.uint32, 1).reshape(-1, 3).astype(np.int64)
pos, nor, uv = (accesor(at[k], np.float32, c).astype(np.float64) for k, c in (("POSITION", 3), ("NORMAL", 3), ("TEXCOORD_0", 2)))
img = np.asarray(Image.open(io.BytesIO(vista(gltf["images"][0]["bufferView"]))).convert("RGB")).astype(np.float64)
h, w = img.shape[:2]
col = img[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]

# Muestras densas de la superficie original: posición, normal y color.
rng = np.random.default_rng(7)
v0, v1, v2 = pos[tri[:, 0]], pos[tri[:, 1]], pos[tri[:, 2]]
area = np.linalg.norm(np.cross(v1 - v0, v2 - v0), axis=1)
m = 3_000_000
t = rng.choice(len(tri), m, p=area / area.sum())
r1, r2 = np.sqrt(rng.random(m)), rng.random(m)
peso = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)[:, :, None]
Q, QN, QC = ((x[tri[t]] * peso).sum(1) for x in (pos, nor, col))

# Volumen cerrado: engorda, rellena por dentro y vuelve a su tamaño.
fino, margen = celda / 2, 12
origen = Q.min(0) - margen * fino
lado = np.ceil((Q.max(0) - origen) / fino).astype(int) + margen
lleno = np.zeros(lado, bool)
lleno[tuple(((Q - origen) / fino).astype(int).T)] = True
bola = ndimage.iterate_structure(ndimage.generate_binary_structure(3, 1), 5)
lleno = ndimage.binary_erosion(ndimage.binary_fill_holes(ndimage.binary_dilation(lleno, bola)), bola)
etiquetas, _ = ndimage.label(lleno)
lleno = etiquetas == np.bincount(etiquetas.ravel())[1:].argmax() + 1
campo = ndimage.gaussian_filter(lleno.astype(np.float32), 1.0)[::2, ::2, ::2]
P, T, N, _ = marching_cubes(campo, 0.5, spacing=(celda,) * 3)
P = P + origen + fino / 2
N = -N if ((P - P.mean(0)) * N).sum(1).mean() < 0 else N
cara = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
if (cara * N[T[:, 0]]).sum() < 0:
    T = T[:, ::-1]

# El detalle vuelve del original; solo cuentan los puntos que miran hacia el mismo lado.
dist, cerca = cKDTree(Q).query(P, k=24, workers=-1)
mira = (QN[cerca] * N[:, None]).sum(2) > 0.25
w_ = mira * np.exp(-((dist / (celda * 0.32)) ** 2)) + 1e-12
hay = (w_.sum(1) > 0.02)[:, None]
media = lambda x: (x[cerca] * w_[:, :, None]).sum(1) / w_.sum(1)[:, None]
P = np.where(hay, media(Q), P)
N = np.where(hay, media(QN), N)
N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
# Color por mediana: descarta las manchas que el modelo pintó alrededor de los agujeros.
_, cerca_c = cKDTree(Q).query(P, k=16, workers=-1)
C = np.median(QC[cerca_c], axis=1)
n = len(P)

# Cavidad: cuánto se hunde cada vértice respecto a sus vecinos, a dos escalas.
a, b = np.concatenate([T[:, 0], T[:, 1], T[:, 2]]), np.concatenate([T[:, 1], T[:, 2], T[:, 0]])
a, b = np.concatenate([a, b]), np.concatenate([b, a])
grado = np.bincount(a, minlength=n)[:, None] + 1e-9
suave = lambda x: np.stack([np.bincount(a, x[b, k], n) for k in range(x.shape[1])], 1) / grado
S, cav = P.copy(), np.zeros(n)
for paso in range(1, 25):
    S = suave(S)
    if paso in (3, 10, 24):
        cav += ((S - P) * N).sum(1) / (celda * np.sqrt(paso))
cav = np.clip(0.5 - cav * 0.55, 0, 1)

# Normales sin el grano del modelo; el relieve fino lo pone la imagen.
for _ in range(2):
    N = N * 0.5 + suave(N) * 0.5
N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9

# ── Referencia ──
ref = cv2.cvtColor(np.asarray(Image.open(sys.argv[2]).convert("RGB")), cv2.COLOR_RGB2BGR)
L = ref.shape[0]
marca = np.full((L, L), cv2.GC_PR_BGD, np.uint8)
claro = (ref.min(2) > 185) & (ref.max(2).astype(int) - ref.min(2) < 14)
marca[:] = np.where(claro, cv2.GC_BGD, cv2.GC_PR_FGD)
marca[cv2.erode((~claro).astype(np.uint8), np.ones((25, 25))) > 0] = cv2.GC_FGD
cv2.grabCut(ref, marca, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK)
figura = ndimage.binary_fill_holes((marca == 1) | (marca == 3))
et, _ = ndimage.label(figura)
figura = et == np.bincount(et.ravel())[1:].argmax() + 1
ys, xs = np.where(figura)
D = 1024
chica = cv2.resize(ref, (D, D), interpolation=cv2.INTER_AREA)[:, :, ::-1].astype(np.float32)
figura_ch = cv2.resize(figura.astype(np.uint8), (D, D), interpolation=cv2.INTER_AREA) > 0
am, bm, cm = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
ar = np.linalg.norm(np.cross(bm - am, cm - am), axis=1)
t = rng.choice(len(T), 6_000_000, p=ar / ar.sum())
r1, r2 = np.sqrt(rng.random(len(t))), rng.random(len(t))
peso = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)[:, :, None]
X, XC = ((v[T[t]] * peso).sum(1) for v in (P, C))


def rasgos(im, m):
    """Luz local y bronce, que es lo que las dos vistas comparten."""
    g = im.mean(2)
    b = np.clip((im[:, :, 0] - im[:, :, 2]) / 60, 0, 1)
    f = m.astype(np.float32)
    bl = lambda v, sg: cv2.GaussianBlur(v * f, (0, 0), sg) / (cv2.GaussianBlur(f, (0, 0), sg) + 1e-3)
    d = bl(g, 2) - bl(g, 24)
    d /= np.sqrt(bl(d * d, 40)) + 4
    return np.uint8(np.where(m, np.clip(95 + 30 * d + 95 * bl(b, 2), 0, 255), 0))


def camara(V, pose):
    """Gira el busto y lo proyecta con perspectiva; devuelve x, y (sin encajar) y cercanía."""
    giro, cabeceo, ladeo, persp = pose
    cg, sg, cc, sc, cl, sl = np.cos(giro), np.sin(giro), np.cos(cabeceo), np.sin(cabeceo), np.cos(ladeo), np.sin(ladeo)
    x, y, z = V[:, 0] * cg + V[:, 2] * sg, V[:, 1], -V[:, 0] * sg + V[:, 2] * cg
    y, z = y * cc - z * sc, y * sc + z * cc
    x, y = x * cl - y * sl, x * sl + y * cl
    f = 1 / (1 - persp * z)
    return x * f, -y * f, z


def encajar(pose, V, lado_):
    """Escala y centra por la silueta: x, y en píxeles de una vista de lado_ x lado_."""
    ex, ey, _ = camara(X[:200_000], pose)
    e = lado_ / L
    k = np.sqrt((xs.max() - xs.min()) * (ys.max() - ys.min()) / (np.ptp(ex) * np.ptp(ey))) * e
    x, y, z = camara(V, pose)
    return np.stack([(x - (ex.max() + ex.min()) / 2) * k + (xs.max() + xs.min()) / 2 * e,
                     (y - (ey.max() + ey.min()) / 2) * k + (ys.max() + ys.min()) / 2 * e], 1), z


def pintar(pose, lado_, cuantos):
    q, z = encajar(pose, X[:cuantos], lado_)
    q = np.clip(q.astype(int), 0, lado_ - 1)
    o = np.argsort(z)
    zb, im = np.full((lado_, lado_), -9.0), np.zeros((lado_, lado_, 3), np.float32)
    zb[q[o, 1], q[o, 0]] = z[o]
    im[q[o, 1], q[o, 0]] = XC[:cuantos][o]
    return im, zb


# La pose de la cámara que hizo la referencia: la que más se parece en color y silueta.
DP = 192
ref_p = cv2.resize(chica, (DP, DP), interpolation=cv2.INTER_AREA)
fig_p = cv2.resize(figura_ch.astype(np.uint8), (DP, DP), interpolation=cv2.INTER_AREA) > 0


def diferencia(pose):
    im, zb = pintar(pose, DP, 400_000)
    m_ = zb > -5
    im, r = cv2.GaussianBlur(im, (0, 0), 1.2), cv2.GaussianBlur(ref_p, (0, 0), 1.2)
    ambos = m_ & fig_p
    cal = lambda v: np.dstack([v[:, :, 0] - v[:, :, 2], v[:, :, 1] - v[:, :, 0], v.mean(2) * 0.5])[ambos]
    u_, v_ = cal(im), cal(r)
    corr = np.mean([np.corrcoef(u_[:, k], v_[:, k])[0, 1] for k in range(3)])
    return -corr + 2.0 * (m_ ^ fig_p).sum() / fig_p.sum()


mejor = min(((diferencia((g_, c_, 0, 0.25)), (g_, c_, 0, 0.25)) for g_ in np.arange(-0.9, 0.91, 0.1) for c_ in (-0.25, -0.1, 0.05, 0.2)), key=lambda v: v[0])
fit = minimize(diferencia, mejor[1], method="Nelder-Mead", options={"initial_simplex": np.array(mejor[1]) + np.vstack([np.zeros(4), np.diag([0.08, 0.08, 0.04, 0.15])]), "maxiter": 160})
pose = fit.x
print("cámara: giro, cabeceo, ladeo (grados)", np.degrees(pose[:3]).round(1), "perspectiva", pose[3].round(2), "error", round(mejor[0], 3), "->", round(fit.fun, 3))

vistaC, zbuf = pintar(pose, D, len(X))
cuerpo = cv2.morphologyEx((zbuf > -5).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5))) > 0
vistaC = np.where((zbuf > -5)[:, :, None], vistaC, cv2.GaussianBlur(vistaC, (0, 0), 2))

A_, B_ = rasgos(vistaC, cuerpo), rasgos(chica, figura_ch)
flujo = None
for fino_ in (cv2.DISOPTICAL_FLOW_PRESET_MEDIUM,):
    dis = cv2.DISOpticalFlow_create(fino_)
    dis.setFinestScale(2)
    dis.setVariationalRefinementAlpha(60.0)
    flujo = dis.calc(A_, B_, None)
peso_f = cuerpo.astype(np.float32)
flujo = np.dstack([cv2.GaussianBlur(flujo[:, :, k] * peso_f, (0, 0), 7) / (cv2.GaussianBlur(peso_f, (0, 0), 7) + 1e-3) for k in (0, 1)])
print("flujo mediano y p95 (px de 1024)", np.percentile(np.linalg.norm(flujo[cuerpo], axis=1), [50, 95]).round(1))

pv, pz = encajar(pose, P, D)
normal_z = camara(N, (*pose[:3], 0))[2]
pi = np.clip(pv.astype(int), 0, D - 1)
delante = cv2.dilate(zbuf.astype(np.float32), np.ones((3, 3)))[pi[:, 1], pi[:, 0]] - pz
visible = (1 - np.clip((delante - 0.012) / 0.02, 0, 1)) * np.clip((normal_z - 0.12) / 0.3, 0, 1)
for _ in range(2):
    visible = np.minimum(visible, suave(visible[:, None])[:, 0] * 1.15)
destino = pv + flujo[pi[:, 1], pi[:, 0]]
dentro = cv2.erode(figura.astype(np.uint8), np.ones((5, 5)))
dd = np.clip((destino * L / D).astype(int), 0, L - 1)
visible *= dentro[dd[:, 1], dd[:, 0]]
UV = np.clip(destino / D, 0, 1)

# La imagen sin fondo: su color se extiende hacia fuera para que el borde no se aclare.
borde = cv2.erode(figura.astype(np.uint8), np.ones((7, 7))) > 0
_, (iy, ix) = ndimage.distance_transform_edt(~borde, return_indices=True)
limpia = ref[iy, ix]
Image.fromarray(limpia[:, :, ::-1]).save(sys.argv[3] + "/odin.webp", quality=90, method=6)
if len(sys.argv) > 5:
    mx, my = np.meshgrid(np.arange(D, dtype=np.float32), np.arange(D, dtype=np.float32))
    movida = cv2.remap(chica, mx + flujo[:, :, 0].astype(np.float32), my + flujo[:, :, 1].astype(np.float32), cv2.INTER_LINEAR)
    cv2.imwrite(sys.argv[5], np.hstack([vistaC, movida, vistaC * 0.5 + movida * 0.5])[:, :, ::-1])

assert n < 65536, f"{n} vértices: sube la celda, los índices son uint16"
al4 = lambda x: x + b"\0" * (-len(x) % 4)
with open(sys.argv[3] + "/odin-malla.bin", "wb") as f:
    f.write(struct.pack("<II", n, T.size))
    f.write(al4(np.int16(np.clip(P / 0.55, -1, 1) * 32767).tobytes()))
    f.write(al4(np.int8(N * 127).tobytes()))
    f.write(np.uint8(np.column_stack([C, cav * 255])).tobytes())
    f.write(np.uint16(np.column_stack([UV, visible, np.zeros(n)]) * 65535).tobytes())
    f.write(np.uint16(T).tobytes())
print(n, "vértices", len(T), "triángulos; cavidad", np.percentile(cav, [5, 50, 95]))
