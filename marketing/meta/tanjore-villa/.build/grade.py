"""Colour grade for the bridge-at-dusk photograph (Reserve series).

  python3 grade.py <original.jpg> <out.jpg>     needs opencv-python-headless, numpy

Works at 3000px in float: clean-up, lamp repair, white balance, tone, light.
"""
import sys, cv2, numpy as np
src, out = sys.argv[1:3]
im = cv2.resize(cv2.imread(src), (3000, 2000), interpolation=cv2.INTER_AREA)
im = cv2.fastNlMeansDenoisingColored(im, None, 3, 6, 5, 15)

# ---- clean-up: loose cable, camera, sensor on the wall ----
def pt(x, y): return (round((3700 + x * 1.5333) / 2), round((1500 + y * 1.5333) / 2))
m = np.zeros(im.shape[:2], np.uint8)
cable = [[(768,84),(745,106),(720,125),(690,146),(660,160),(632,178),(612,192),(588,211)],
         [(500,243),(465,248),(430,258),(410,266)], [(316,273),(285,268),(240,265)]]
for seg in cable: cv2.polylines(m, [np.array([pt(*p) for p in seg], np.int32)], False, 255, 9, cv2.LINE_AA)
for (x, y), r in [((1098,96),24),((1222,212),14),((777,165),8)]: cv2.circle(m, pt(x, y), r, 255, -1)
im = cv2.inpaint(im, (m > 60).astype(np.uint8) * 255, 7, cv2.INPAINT_TELEA)

f = im[:, :, ::-1].astype(np.float32) / 255
H, W = f.shape[:2]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
lum = lambda a: a @ np.array([.2126, .7152, .0722], np.float32)
S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---- lamps: solid mask of the clipped globes ----
L = lum(f); sat = f.max(2) - f.min(2)
g = ((L > .775) & (sat < .10)).astype(np.uint8)
g = cv2.morphologyEx(g, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
n, lab, st, _ = cv2.connectedComponentsWithStats(g)
globe = np.zeros_like(g)
for i in range(1, n):
    x, y, w, h, a = st[i]
    if a > 500 and .55 < w / h < 1.6 and a / (w * h) > .6 and y > 700 and y < 1200: globe[lab == i] = 1
print("globes", cv2.connectedComponents(globe)[0] - 1)
ring = cv2.dilate(globe, np.ones((19, 19), np.uint8)) - cv2.erode(globe, np.ones((9, 9), np.uint8))

# purple fringe: pull magenta in the ring (and anywhere faint) to neutral
mag = np.clip(np.minimum(f[..., 0], f[..., 2]) - f[..., 1], 0, 1)
k = blur(ring.astype(np.float32), 2)[..., None]
f = f + k * np.stack([-mag * .5, mag * .5, -mag], 2)

# ---- balance: the haze is green-yellow; take it to clean amber, shade to deep emerald ----
L = lum(f)[..., None]
glow = blur(globe.astype(np.float32), 90); glow = np.clip(glow / glow.max(), 0, 1)[..., None]
haze = np.clip(blur(lum(f), 60) - .12, 0, 1)[..., None] * glow
f = np.clip(f - haze * .42, 0, 1)
r, gr, b = f[..., 0], f[..., 1], f[..., 2]
green = np.clip(gr - np.maximum(r, b), 0, 1)
yel = np.clip(np.minimum(r, gr) - b, 0, 1)
f = np.stack([r + yel * .05 - green * .28, gr - green * .20 - yel * .035, b + green * .10], 2)
f *= np.array([1.035, .985, .985], np.float32)
f = np.clip(f, 0, 1)

# ---- tone: open the mids, clean black point, soft shoulder ----
f = np.clip((f - .022) / (.97 - .022), 0, None)
f = f ** .97
f = np.where(f > .8, .8 + .2 * np.tanh((f - .8) / .2), f)
L = lum(f); c = L + (S(L, 0, 1) - L) * .30
f = f * (c / np.maximum(L, 1e-4))[..., None]
# split tone: cool shadows, warm lights
L = lum(f)[..., None]
f = f + (1 - S(L, 0, .35)) * np.array([-.006, .000, .009], np.float32) + S(L, .35, .9) * np.array([.020, .006, -.022], np.float32)
# local clarity
L = lum(f); f = f + ((L - blur(L, 28)) * .08 * (1 - glow[..., 0] * .5))[..., None]

# ---- light: lift the figure and the path of the bridge, quiet the edges ----
ell = lambda cx, cy, rx, ry: np.exp(-(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2))[..., None]
f *= 1 + .10 * ell(1270, 1500, 210, 480) + .04 * ell(2150, 1150, 700, 500)
f *= 1 - .30 * S(((xx - W * .55) / (W * .62)) ** 2 + ((yy - H * .55) / (H * .72)) ** 2, .45, 1.5)[..., None]

# fresh-green palms: calm the neon, keep them leafy
hsv = cv2.cvtColor(np.clip(f, 0, 1), cv2.COLOR_RGB2HSV)
w = S(hsv[..., 0], 44, 58) * (1 - S(hsv[..., 0], 130, 165)) * S(hsv[..., 1], .35, .6)
hsv[..., 1] *= 1 - .34 * w; hsv[..., 0] += 9 * w; hsv[..., 2] *= 1 - .10 * w
f = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)

# ---- lamps back in as warm, luminous glass with a natural falloff ----
gm = blur(cv2.dilate(globe, np.ones((5, 5), np.uint8)).astype(np.float32), 1.6)[..., None]
core = cv2.distanceTransform(globe, cv2.DIST_L2, 5)
n, lab = cv2.connectedComponents(globe)
d = np.zeros_like(core)
for i in range(1, n): d[lab == i] = core[lab == i] / core[lab == i].max()
d = blur(d, 3)[..., None]
glass = np.array([1.0, .90, .72], np.float32) * (1 - S(d, 0, .55)) + np.array([1.0, .975, .915], np.float32) * S(d, 0, .55)
f = f * (1 - gm) + glass * gm
bloom = sum(blur(globe.astype(np.float32), s) * w for s, w in [(9, .16), (34, .20), (95, .24)])[..., None]
f = 1 - (1 - np.clip(f, 0, 1)) * (1 - np.clip(bloom * np.array([1.0, .74, .40], np.float32), 0, 1))

f = np.clip(f, 0, 1)
o = (f * 255)
o = o + (np.random.default_rng(1).normal(0, .7, (H, W, 1)))     # dither, stops banding in the fade
o = np.clip(o, 0, 255).astype(np.uint8)[:, :, ::-1]
o = cv2.addWeighted(o, 1.12, cv2.GaussianBlur(o, (0, 0), 1.2), -.12, 0)
cv2.imwrite(out, o, [cv2.IMWRITE_JPEG_QUALITY, 95])
