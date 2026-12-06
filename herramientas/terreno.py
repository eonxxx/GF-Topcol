# Ilustración del inicio: modelo de terreno en malla con curvas de nivel, una vía con su abscisado
# que cruza una quebrada por un puente, y una base GNSS en la loma. Es una ilustración, no un proyecto real.
import math, sys
import numpy as np

LX, LY, C = 300.0, 220.0, 10.0          # metros y lado de la celda
NX, NY = int(LX / C), int(LY / C)

def quebrada_x(y):                        # eje de la quebrada en planta
    return 150 + 22 * math.sin(y / 45.0)

def z(x, y):
    v = 100 + 0.035 * x + 0.05 * y
    v += 26 * math.exp(-((x - 238) ** 2 + (y - 168) ** 2) / (2 * 46 ** 2))
    v += 15 * math.exp(-((x - 62) ** 2 + (y - 178) ** 2) / (2 * 40 ** 2))
    v -= 13 * math.exp(-((x - quebrada_x(y)) ** 2) / (2 * 16 ** 2))
    v += 1.2 * math.sin(x / 23.0) * math.cos(y / 31.0)
    return v

TH, TILT, KZ, S = math.radians(-28), 0.55, 2.6, 2.35
cx, cy = LX / 2, LY / 2
def proy(x, y, h):
    X = (x - cx) * math.cos(TH) - (y - cy) * math.sin(TH)
    Y = (x - cx) * math.sin(TH) + (y - cy) * math.cos(TH)
    return X * S, -Y * S * TILT - (h - 100) * S * KZ * 0.5, Y

# nodos
nodos = [[proy(i * C, j * C, z(i * C, j * C)) for i in range(NX + 1)] for j in range(NY + 1)]
zs = [[z(i * C, j * C) for i in range(NX + 1)] for j in range(NY + 1)]

# vía: curva de Bézier en planta
P = [(0, 52), (95, 30), (190, 140), (300, 118)]
def bez(t):
    a = [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t ** 2, t ** 3]
    return sum(a[k] * P[k][0] for k in range(4)), sum(a[k] * P[k][1] for k in range(4))
ts = np.linspace(0, 1, 2000); pts = [bez(t) for t in ts]
s_acum = [0.0]
for k in range(1, len(pts)):
    s_acum.append(s_acum[-1] + math.dist(pts[k], pts[k - 1]))
L = s_acum[-1]
paso = 3.0; muestras = []
k = 0
for s in np.arange(0, L, paso):
    while s_acum[k + 1] < s: k += 1
    f = (s - s_acum[k]) / (s_acum[k + 1] - s_acum[k]); x = pts[k][0] + f * (pts[k + 1][0] - pts[k][0]); y = pts[k][1] + f * (pts[k + 1][1] - pts[k][1])
    muestras.append((s, x, y))
suelo = np.array([z(x, y) for s, x, y in muestras])
ancho = 31  # media móvil de ~90 m para la rasante
ras = np.convolve(np.pad(suelo, ancho // 2, mode='edge'), np.ones(ancho) / ancho, mode='valid')
ras = np.maximum(ras, suelo - 1.2)          # sin cortes profundos
# puente: la rasante pasa recta sobre la quebrada
i_min = int(np.argmin(suelo - ras)); a = i_min; b = i_min
while a > 0 and ras[a] - suelo[a] > 0.4: a -= 1
while b < len(ras) - 1 and ras[b] - suelo[b] > 0.4: b += 1
ras[a:b + 1] = np.linspace(ras[a], ras[b], b - a + 1)

def normal(k):
    k0, k1 = max(k - 1, 0), min(k + 1, len(muestras) - 1)
    dx = muestras[k1][1] - muestras[k0][1]; dy = muestras[k1][2] - muestras[k0][2]; d = math.hypot(dx, dy)
    return -dy / d, dx / d

W = 4.5
izq, der, eje = [], [], []
for k, (s, x, y) in enumerate(muestras):
    nx, ny = normal(k)
    izq.append(proy(x + nx * W, y + ny * W, ras[k])); der.append(proy(x - nx * W, y - ny * W, ras[k])); eje.append(proy(x, y, ras[k]))

# encuadre
todos = [p for fila in nodos for p in fila] + izq + der
minx = min(p[0] for p in todos) - 20; maxx = max(p[0] for p in todos) + 20
miny = min(p[1] for p in todos) - 70; maxy = max(p[1] for p in todos) + 20
VW, VH = maxx - minx, maxy - miny
def sx(p): return round(p[0] - minx)
def sy(p): return round(p[1] - miny)
def pt(p): return f'{sx(p)} {sy(p)}'

out = [f'<svg class="terreno" viewBox="0 0 {round(VW)} {round(VH)}" role="img" aria-labelledby="terrenoTit">',
       '<title id="terrenoTit">Ilustración: modelo de terreno con curvas de nivel, una vía con su abscisado que cruza una quebrada por un puente y una base GNSS en la loma</title>']

# caras ordenadas de atrás hacia adelante, en bandas de profundidad
caras = []
for j in range(NY):
    for i in range(NX):
        q = [nodos[j][i], nodos[j][i + 1], nodos[j + 1][i + 1], nodos[j + 1][i]]
        prof = sum(p[2] for p in q) / 4
        caras.append((prof, i, j, q))
caras.sort(key=lambda c: -c[0])

def curvas_de_cara(i, j):
    # curvas cada 2 m en los dos triángulos de la celda
    c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
    segs = {}
    for tri in ((c[0], c[1], c[2]), (c[0], c[2], c[3])):
        hs = [zs[b][a] for a, b in tri]
        lo, hi = math.ceil(min(hs) / 2) * 2, math.floor(max(hs) / 2) * 2
        for lv in range(int(lo), int(hi) + 1, 2):
            cruces = []
            for m in range(3):
                (a1, b1), (a2, b2) = tri[m], tri[(m + 1) % 3]
                h1, h2 = zs[b1][a1], zs[b2][a2]
                if (h1 - lv) * (h2 - lv) < 0:
                    f = (lv - h1) / (h2 - h1)
                    x = (a1 + f * (a2 - a1)) * C; y = (b1 + f * (b2 - b1)) * C
                    cruces.append(proy(x, y, lv))
            if len(cruces) == 2:
                segs.setdefault(lv % 10 == 0, []).append(f'M{pt(cruces[0])}L{pt(cruces[1])}')
    return segs

banda, banda_prof = [], None
def volcar():
    if not banda: return
    out.append('<path class="t-cara" d="' + ''.join(f'M{pt(q[0])}L{pt(q[1])} {pt(q[2])} {pt(q[3])}Z' for _, i, j, q in banda) + '"/>')
    finas, maestras = [], []
    for _, i, j, q in banda:
        sg = curvas_de_cara(i, j); finas += sg.get(False, []); maestras += sg.get(True, [])
    if finas: out.append('<path class="t-curva" d="' + ''.join(finas) + '"/>')
    if maestras: out.append('<path class="t-maestra" d="' + ''.join(maestras) + '"/>')
for c in caras:
    if banda_prof is not None and banda_prof - c[0] > C * 0.6:
        volcar(); banda = []
    if not banda: banda_prof = c[0]
    banda.append(c)
volcar()

# quebrada
qb = [proy(quebrada_x(y), y, z(quebrada_x(y), y) + 0.2) for y in np.arange(0, LY + 1, 4)]
out.append('<path class="t-rio" d="M' + ' L'.join(pt(p) for p in qb) + '"/>')

# pilas del puente
pilas = []
for k in range(a + 2, b - 1, 5):
    s, x, y = muestras[k]
    top = proy(x, y, ras[k]); bot = proy(x, y, z(x, y))
    pilas.append(f'M{pt(top)}L{pt(bot)}')
if pilas: out.append('<path class="t-pila" d="' + ''.join(pilas) + '"/>')

# calzada, eje y abscisado
out.append('<path class="t-via" d="M' + ' L'.join(pt(p) for p in izq) + ' L' + ' L'.join(pt(p) for p in reversed(der)) + 'Z"/>')
out.append('<path class="t-eje" d="M' + ' L'.join(pt(p) for p in eje) + '"/>')
marcas, textos = [], []
cerca = {min(range(len(muestras)), key=lambda q: abs(muestras[q][0] - m)): m for m in range(0, int(L) + 1, 25)}
for k, (s, x, y) in enumerate(muestras):
    if k in cerca:
        s = cerca[k]
        nx, ny = normal(k)
        p1 = proy(x + nx * 9, y + ny * 9, ras[k]); p2 = proy(x - nx * 9, y - ny * 9, ras[k])
        marcas.append(f'M{pt(p1)}L{pt(p2)}')
        if s % 100 == 0:
            lab = proy(x + nx * 13, y + ny * 13, ras[k] + 3)
            textos.append(f'<text class="t-abs" x="{sx(lab)}" y="{sy(lab)}" text-anchor="middle">K0+{round(s):03d}</text>')
out.append('<path class="t-marca" d="' + ''.join(marcas) + '"/>')
out += textos
mid = (a + b) // 2; s, x, y = muestras[mid]
lp = proy(x + 16, y - 16, z(x + 16, y - 16) - 4)
out.append(f'<text class="t-etq" x="{sx(lp)}" y="{sy(lp) + 18}" text-anchor="start">Puente</text>')

# base GNSS en la loma
bx, by = 238, 168; bz = z(bx, by)
p0 = proy(bx, by, bz); p1 = proy(bx, by, bz + 9)
out.append(f'<g class="t-gnss"><path d="M{sx(p0)-7} {sy(p0)+2}L{sx(p1)} {sy(p1)}L{sx(p0)+7} {sy(p0)+2}M{sx(p1)} {sy(p1)}L{sx(p0)} {sy(p0)+3}"/>'
           f'<path class="t-antena" d="M{sx(p1)-8} {sy(p1)-3}h16"/>'
           f'<path class="t-senal" d="M{sx(p1)-14} {sy(p1)-14}q14 -10 28 0M{sx(p1)-22} {sy(p1)-24}q22 -15 44 0"/>'
           f'<text class="t-etq" x="{sx(p1)}" y="{sy(p1)-34}" text-anchor="middle">Base GNSS</text></g>')
out.append('</svg>')
svg = '\n'.join(out)
open(sys.argv[1], 'w', encoding='utf-8').write(svg)
print(len(svg), 'bytes', 'viewBox', round(VW), round(VH), 'largo vía', round(L), 'puente', round(muestras[a][0]), round(muestras[b][0]))
