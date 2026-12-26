"""Grades for the balcony (morning) and bay window (window) photographs of the Reserve series.
  python3 grade-day.py morning|window <original.jpg> <out.jpg>
"""
import sys, cv2, numpy as np
mode, src, out = sys.argv[1:4]
im = cv2.imread(src); s = 3000 / max(im.shape[:2])
im = cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
im = cv2.fastNlMeansDenoisingColored(im, None, 2 if mode == "morning" else 3, 5, 5, 15)
if mode == "window":
    # the room is lifted a long way, so its shadows need a stronger clean than the view does
    m = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(m, [np.array([(2302, 347), (2329, 341), (2332, 351), (2304, 357)], np.int32)], 255)      # sticker on the curtain rod
    im = cv2.inpaint(im, m, 3, cv2.INPAINT_TELEA)
    soft = cv2.fastNlMeansDenoisingColored(im, None, 9, 14, 5, 21)
    k = cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), 7).astype(np.float32)
    k = np.clip((95 - k) / 50, 0, 1)[..., None]
    im = (im * (1 - k) + soft * k).astype(np.uint8)
f = im[:, :, ::-1].astype(np.float32) / 255
H, W = f.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); xx /= W; yy /= H
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
lum = lambda a: a @ np.array([.2126, .7152, .0722], np.float32)
S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def hsv(f, fn):
    h = cv2.cvtColor(np.clip(f, 0, 1), cv2.COLOR_RGB2HSV); fn(h); return cv2.cvtColor(h, cv2.COLOR_HSV2RGB)
def tone(f, bp, wp, gam, con):
    f = np.clip((f - bp) / (wp - bp), 0, None) ** gam
    f = np.where(f > .8, .8 + .2 * np.tanh((f - .8) / .2), f)
    L = lum(f); c = L + (S(L, 0, 1) - L) * con
    return f * (c / np.maximum(L, 1e-4))[..., None]

if mode == "morning":
    # open the shaded furniture without flattening it
    L = blur(lum(f), 40); f *= (1 + .55 * (1 - S(L, .05, .42)) * S(yy, .35, .6))[..., None]
    f = tone(f, .02, .88, .86, .24)
    def h(h):
        o = S(h[..., 0], 4, 12) * (1 - S(h[..., 0], 24, 34)) * (1 - S(yy, .45, .6)) * S(h[..., 1], .38, .58); h[..., 1] *= 1 - .13 * o   # terracotta ceiling
        g = S(h[..., 0], 55, 75) * (1 - S(h[..., 0], 150, 170)) * S(h[..., 1], .12, .28); h[..., 1] *= 1 - .20 * g; h[..., 0] += 7 * g                         # foliage to deep green
    f = hsv(f, h)
    L = lum(f)[..., None]
    f = f + (1 - S(L, 0, .35)) * np.array([-.004, .001, .006], np.float32) + S(L, .4, .9) * np.array([.030, .008, -.038], np.float32)
    sun = np.exp(-(((xx - .36) / .32) ** 2 + ((yy - .36) / .24) ** 2))[..., None]        # soft early light over the valley
    f = 1 - (1 - np.clip(f, 0, 1)) * (1 - sun * np.array([.13, .085, .035], np.float32))
    cx, cy, v = .42, .58, .22
else:
    # bring the room up out of silhouette; hold the view so the hills keep their layers
    L = blur(lum(f), 30); f *= (1 + .70 * (1 - S(L, .06, .50)))[..., None]
    f = tone(f, .012, .93, .90, .24)
    def h(h):
        g = S(h[..., 0], 60, 80) * (1 - S(h[..., 0], 150, 170)) * S(h[..., 1], .10, .26) * S(yy, .36, .40); h[..., 1] *= 1 - .10 * g; h[..., 0] += 6 * g
    f = hsv(f, h)
    L = lum(f)[..., None]
    f = f + (1 - S(L, 0, .35)) * np.array([.008, .002, -.004], np.float32) + S(L, .35, .9) * np.array([.026, .008, -.030], np.float32)
    sun = np.exp(-(((xx - .54) / .22) ** 2 + ((yy - .50) / .24) ** 2))[..., None]        # late light through the window
    f = 1 - (1 - np.clip(f, 0, 1)) * (1 - sun * np.array([.15, .092, .035], np.float32))
    cx, cy, v = .54, .55, .20

f *= 1 - v * S(((xx - cx) / .62) ** 2 + ((yy - cy) / .62) ** 2, .4, 1.4)[..., None]
o = np.clip(f, 0, 1) * 255 + np.random.default_rng(1).normal(0, .7, (H, W, 1))
o = np.clip(o, 0, 255).astype(np.uint8)[:, :, ::-1]
o = cv2.addWeighted(o, 1.12, blur(o, 1.2), -.12, 0)
cv2.imwrite(out, o, [cv2.IMWRITE_JPEG_QUALITY, 95])
