"""Grades for the "A few days" film: one warm, clean look over four photographs.
  python3 grade-stay.py verandah|villa|terrace|facade <in.jpg> <out.jpg>"""
import sys, cv2, numpy as np
mode, src, out = sys.argv[1:4]
P = dict(verandah=dict(w=2400, exp=.96, lift=.78, wb=(1.03, 1.0, .95), green=.20, red=.12, con=.28, vig=.16),
         villa=dict(w=4000, exp=.95, lift=.40, wb=(1.035, 1.0, .97), green=.16, red=.14, con=.20, vig=.18),
         terrace=dict(w=3400, exp=.90, lift=.10, wb=(1.0, 1.0, .97), green=.10, red=.27, con=.26, vig=.20),
         facade=dict(w=1707, exp=1.0, lift=.12, wb=(1.0, 1.0, .98), green=.30, red=.20, con=.24, vig=.18))[mode]
im = cv2.imread(src); im = cv2.resize(im, None, fx=P["w"] / im.shape[1], fy=P["w"] / im.shape[1], interpolation=cv2.INTER_AREA)
im = cv2.fastNlMeansDenoisingColored(im, None, 2, 4, 5, 13)
f = im[:, :, ::-1].astype(np.float32) / 255; H, W = f.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); xx /= W; yy /= H
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s * W / 2400); lum = lambda a: a @ np.array([.2126, .7152, .0722], np.float32)
S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
f = f * P["exp"]; L = blur(lum(f), 40); f *= (1 + P["lift"] * (1 - S(L, .06, .45)))[..., None]
f = np.clip((f - .012) / .988, 0, None); f = np.where(f > .76, .76 + .21 * np.tanh((f - .76) / .21), f)          # clean blacks, soft shoulder
L = lum(f); k = L + (S(L, 0, 1) - L) * P["con"]; f *= (k / np.maximum(L, 1e-4))[..., None]
hsv = cv2.cvtColor(np.clip(f, 0, 1), cv2.COLOR_RGB2HSV); h, s = hsv[..., 0], hsv[..., 1]
g = S(h, 58, 80) * (1 - S(h, 160, 185)) * S(s, .15, .4); hsv[..., 1] *= 1 - P["green"] * g; hsv[..., 0] -= 4 * g
r = (1 - S(h, 38, 52) * (1 - S(h, 335, 345))) * S(s, .45, .75); hsv[..., 1] *= 1 - P["red"] * r
if mode == "terrace":                                                         # the wall is white plaster in lamplight, not pink
    q = (1 - S(h, 45, 60) * (1 - S(h, 300, 325))) * (1 - S(s, .28, .42)); hsv[..., 1] *= 1 - .25 * q; hsv[..., 0] = np.where(h > 300, h - 360, h) * (1 - q * .0) + 8 * q; hsv[..., 0] %= 360
f = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB); L = lum(f)[..., None]
f = f * np.array(P["wb"], np.float32) + (1 - S(L, 0, .35)) * np.array([.004, .001, -.002], np.float32) + S(L, .55, 1) * np.array([.012, .002, -.026], np.float32)
if mode == "villa":                                                           # a car under the house: let it sit in the shade
    c = np.exp(-(((xx - .4335) / .012) ** 2 + ((yy - .606) / .022) ** 2) ** 2)[..., None]; f = f * (1 - c * .72)
    c = np.exp(-(((xx - .3825) / .014) ** 2 + ((yy - .722) / .036) ** 2) ** 2)[..., None]; f = f * (1 - c * .80)      # things stored by the side gate
d = f - blur(f, 14); f = f + .22 * d
f *= 1 - P["vig"] * S(((xx - .5) / .62) ** 2 + ((yy - .5) / .66) ** 2, .45, 1.5)[..., None]
o = np.clip(np.clip(f, 0, 1) * 255 + np.random.default_rng(3).normal(0, .7, (H, W, 1)), 0, 255).astype(np.uint8)[:, :, ::-1]
o = cv2.addWeighted(o, 1.18, cv2.GaussianBlur(o, (0, 0), 1.3), -.18, 0); cv2.imwrite(out, o, [cv2.IMWRITE_JPEG_QUALITY, 93])
