"""Extra grades for the Ambara film.  python3 grade-film.py pool|table|night <in.jpg> <out.jpg>"""
import sys, cv2, numpy as np
mode, src, out = sys.argv[1:4]; im = cv2.imread(src)
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s); lum = lambda a: a @ np.array([.2126, .7152, .0722], np.float32)
S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
if mode == "night":          # the graded garden photograph with its sky carried further up, so the name has clear sky
    H, W = im.shape[:2]; UP = 900; f = im.astype(np.float32) / 255
    i0 = int(.36 * W); row = blur(np.median(f[2:14], 0)[None, i0:], 60)[0]; row = np.vstack([np.repeat(row[:1], i0, 0), row])[None]
    t = np.linspace(1, 0, UP, dtype=np.float32)[:, None, None]; t = t * t * (3 - 2 * t) * .75 + t * .25
    sky = row * (1 - t) + row.mean(1, keepdims=True) * np.array([.62, .50, .44], np.float32) * t
    o = np.concatenate([sky, f], 0); o = np.clip(o * 255 + np.random.default_rng(4).normal(0, .8, o.shape[:2] + (1,)), 0, 255).astype(np.uint8)
    cv2.imwrite(out, o, [cv2.IMWRITE_JPEG_QUALITY, 95]); sys.exit()
SPOTS = dict(pool=[(1231, 624, 1246, 643), (1637, 490, 1655, 507), (1768, 1100, 1812, 1122)],                    # socket, camera, marks on the floor
             table=[(1232, 585, 1256, 609), (1098, 640, 1130, 662), (979, 650, 991, 662), (1318, 0, 1319, 1)])[mode]  # switches, a sticker
m = np.zeros(im.shape[:2], np.uint8)
for a, b, c, d in SPOTS: cv2.rectangle(m, (a, b), (c, d), 255, -1)
im = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA); im = cv2.fastNlMeansDenoisingColored(im, None, 2, 4, 5, 15)
im = cv2.resize(im, None, fx=1.5, fy=1.5, interpolation=cv2.INTER_LANCZOS4); f = im[:, :, ::-1].astype(np.float32) / 255; H, W = f.shape[:2]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); xx /= W; yy /= H; warm0 = S(f[..., 0] - f[..., 2], .22, .42) * S(lum(f), .62, .85) * (yy < .5)
hsv = cv2.cvtColor(f, cv2.COLOR_RGB2HSV); h, s = hsv[..., 0], hsv[..., 1]      # grey plaster and concrete lose the blue; the water keeps it
c = S(h, 175, 205) * (1 - S(h, 290, 320)) * (1 - S(s, .26, .42)); hsv[..., 1] = s * (1 - .85 * c)
if mode == "pool": y = S(h, 18, 32) * (1 - S(h, 95, 120)); hsv[..., 1] *= 1 - .42 * y                  # sunlit leaves and cream walls, not yellow ones
f = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)
L = blur(lum(f), 45); f *= (1 + (.12 if mode == "pool" else .55) * (1 - S(L, .08, .50)))[..., None]; f *= .86 if mode == "pool" else 1.0
f = np.clip((f - .018) / .94, 0, None) ** (1.0 if mode == "pool" else .93); f = np.where(f > .76, .76 + .21 * np.tanh((f - .76) / .21), f)
L = lum(f); k = L + (S(L, 0, 1) - L) * .30; f *= (k / np.maximum(L, 1e-4))[..., None]; L = lum(f)[..., None]
f = f * np.array([1.025, 1.0, .965] if mode == "pool" else [1.045, 1.0, .94], np.float32) + (1 - S(L, 0, .35)) * np.array([.004, .001, -.002], np.float32) + S(L, .45, .95) * np.array([.026, .010, -.034], np.float32)
if mode == "table":
    gl = sum(blur(warm0, q) * w for q, w in [(10, .35), (40, .9), (120, 1.8)]); f = 1 - (1 - np.clip(f, 0, 1)) * (1 - np.clip(gl[..., None] * np.array([1, .62, .28], np.float32) * .85, 0, .6))
cx = .80 if mode == "pool" else .46
f *= 1 - .18 * S(((xx - cx) / .40) ** 2 + ((yy - .5) / .70) ** 2, .35, 1.4)[..., None]
o = np.clip(np.clip(f, 0, 1) * 255 + np.random.default_rng(3).normal(0, .8, (H, W, 1)), 0, 255).astype(np.uint8)[:, :, ::-1]
o = cv2.addWeighted(o, 1.22, blur(o, 1.5), -.22, 0)
if mode == "pool": o[:, :int(.578 * W)] = 0         # never on screen, and it shows family photographs: not kept in the file
else: o[:, int(.735 * W):] = 0
cv2.imwrite(out, o, [cv2.IMWRITE_JPEG_QUALITY, 95])
