"""Convierte el busto 3D de Odín (GLB) en una nube de puntos liviana para el viaje.

Cada punto: posición int16 x3, normal int8 x3, color uint8 x3 (12 bytes), en tres
bloques seguidos. Va barajada, así un teléfono puede dibujar solo el principio.

Uso: python odin_runas.py <odin.glb> <public/viaje/odin.bin> [puntos]
"""
import io
import json
import struct
import sys

import numpy as np
from PIL import Image

datos = open(sys.argv[1], "rb").read()
n = int(sys.argv[3]) if len(sys.argv) > 3 else 42000
largo = struct.unpack("<I", datos[12:16])[0]
gltf = json.loads(datos[20:20 + largo])
bin_ = datos[20 + largo + 8:]


def vista(i):
    v = gltf["bufferViews"][i]
    o = v.get("byteOffset", 0)
    return bin_[o:o + v["byteLength"]]


def accesor(i, tipo, columnas):
    a = gltf["accessors"][i]
    o = a.get("byteOffset", 0)
    return np.frombuffer(vista(a["bufferView"]), tipo, a["count"] * columnas, o).reshape(-1, columnas)


prim = gltf["meshes"][0]["primitives"][0]
at = prim["attributes"]
tri = accesor(prim["indices"], np.uint32, 1).reshape(-1, 3)
pos, nor, uv = accesor(at["POSITION"], np.float32, 3), accesor(at["NORMAL"], np.float32, 3), accesor(at["TEXCOORD_0"], np.float32, 2)
img = np.asarray(Image.open(io.BytesIO(vista(gltf["images"][0]["bufferView"]))).convert("RGB"))

rng = np.random.default_rng(7)
a, b, c = pos[tri[:, 0]], pos[tri[:, 1]], pos[tri[:, 2]]
area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
# El rostro y la barba llevan el doble de densidad que el manto.
centro = (a + b + c) / 3
peso = area * np.where((centro[:, 1] > -0.12) & (centro[:, 2] > 0.02), 2.2, 1.0)
t = rng.choice(len(tri), n, p=peso / peso.sum())
r1, r2 = np.sqrt(rng.random(n)), rng.random(n)
w = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)[:, :, None]
mezcla = lambda x: (x[tri[t]] * w).sum(1)
P, N, U = mezcla(pos), mezcla(nor), mezcla(uv)
N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
h, anc = img.shape[:2]
C = img[np.clip((U[:, 1] * h).astype(int), 0, h - 1), np.clip((U[:, 0] * anc).astype(int), 0, anc - 1)]
with open(sys.argv[2], "wb") as f:
    f.write(np.int16(np.clip(P / 0.55, -1, 1) * 32767).tobytes())
    f.write(np.int8(N * 127).tobytes())
    f.write(np.uint8(C).tobytes())
print(n, "puntos; color medio", C.mean(0), "rango z", P[:, 2].min(), P[:, 2].max())
