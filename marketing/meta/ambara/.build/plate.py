"""Background plate for a 4:5 post: the photograph, and its own floor light carried down behind the type.
  python3 plate.py <photo> <width> <x> <y> <out.png>     (geometry on the 1080x1350 canvas)

Nothing fades to black. The floor's colour is extended, softened and dimmed, so every post ends in its own tone.
"""
import sys, cv2, numpy as np
src, w, x, y, out = sys.argv[1], *map(float, sys.argv[2:5]), sys.argv[5]
K = 2; W, H = 1080 * K, 1350 * K; w, x, y = w * K, x * K, y * K
im = cv2.imread(src).astype(np.float32) / 255; h = w * im.shape[0] / im.shape[1]; s = w / im.shape[1]
f = cv2.warpAffine(im, np.float32([[s, 0, x], [0, s, y]]), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
E = lambda a, b: (lambda t: t * t * t * (t * (6 * t - 15) + 10))(np.clip((np.arange(H) / K - a) / (b - a), 0, 1)).astype(np.float32)[:, None, None]
def soft(a, sg):
    q = cv2.resize(a, (W // 16, H // 16), interpolation=cv2.INTER_AREA); return cv2.resize(cv2.GaussianBlur(q, (0, 0), sg * K / 16, borderType=cv2.BORDER_REPLICATE), (W, H), interpolation=cv2.INTER_CUBIC)
lum = lambda a: (a @ np.array([.0722, .7152, .2126], np.float32))[..., None]
bottom = int(min(y + h, H)) - 4 * K
# the floor's colour: the lowest fifth of the picture, light and dark averaged out, left-to-right drift kept
band = f[int(bottom - .20 * h):bottom]; v = lum(band)[..., 0]; wt = np.clip((v - .08) / .2, 0, 1)[..., None] + 1e-3
col = (band * wt).sum(0) / wt.sum(0); col = cv2.GaussianBlur(col[None], (0, 0), 260 * K, borderType=cv2.BORDER_REPLICATE)[0]
col = col.mean(0) + (col - col.mean(0)) * 1.0; tone = col / lum(col[None])[0]                      # unit brightness, true hue
g = np.interp(np.arange(H) / K, [800, 1000, 1350], [.128, .108, .070]).astype(np.float32)[:, None, None]
x_ = (np.arange(W) / W)[None, :, None]; pool = 1 + .16 * np.exp(-((x_ - .62) / .45) ** 2).astype(np.float32)   # the room's light, still falling on the floor
floor = tone[None] * g * pool
# detail lets go first, then light: so there is no edge where the picture stops
b1, b2 = soft(f, 9), soft(f, 34); f = f * (1 - E(800, 890)) + b1 * E(800, 890); f = f * (1 - E(845, 940)) + b2 * E(845, 940)
d = E(470, 985); f = f * (1 - d) + floor * d
top = np.clip(1 - np.arange(H) / K / 260, 0, 1).astype(np.float32)[:, None, None] * .42; f = f * (1 - top) + tone[None] * .05 * top
o = np.clip(f, 0, 1) * 255 + np.random.default_rng(2).normal(0, 1.0, (H, W, 3)); cv2.imwrite(out, np.clip(o + .5, 0, 255).astype(np.uint8))
print("floor tone rgb", (floor[950 * K, W // 2, ::-1] * 255).round().astype(int), "->", (floor[-1, W // 2, ::-1] * 255).round().astype(int))
