"""Evening grade for the Ambara photographs.  python3 grade.py lounge|dining <in.jpg> <out.jpg>"""
import sys, cv2, numpy as np
mode, src, out = sys.argv[1:4]
im = cv2.imread(src); H, W = im.shape[:2]
# switches, sockets, thermostats and a camera: (x0, y0, x1, y1) in the 2000px photograph
SPOTS = {"lounge": [(654, 670, 673, 687), (359, 631, 373, 649), (449, 664, 486, 690), (85, 666, 99, 684), (1462, 0, 1522, 14), (268, 669, 295, 686)],
         "dining": [(684, 603, 704, 626), (846, 662, 862, 683), (869, 661, 889, 691), (384, 578, 444, 603), (1284, 494, 1300, 508), (1603, 650, 1619, 666), (1778, 676, 1812, 693)]}[mode]
m = np.zeros((H, W), np.uint8)
for a, b, c, d in SPOTS: cv2.rectangle(m, (a, b), (c, d), 255, -1)
im = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA)
if mode == "dining":
    # Behind the sideboard: a family photograph (private, so it goes), a speaker, sockets and damp marks.
    # Rebuild the plaster from the clean wall just above, then close the counter edge with stone from beside it.
    X0, X1, Y0, Y1 = 326, 684, 628, 748; g = im.astype(np.float32); r0 = np.random.default_rng(5)
    yy_, xx_ = np.mgrid[Y0:Y1, X0:X1].astype(np.float32); edge = 733 - (xx_ - 320) * 8 / 400
    top_ = cv2.GaussianBlur(np.repeat(g[606:626, X0:X1].mean(0)[None], 9, 0), (0, 0), 22)[4][None]
    side = cv2.GaussianBlur(np.repeat(np.median(g[Y0:Y1, X1 - 6:X1], 1)[:, None], 9, 1), (0, 0), 14)[:, 4][:, None]
    side[Y1 - Y0 - 34:] = side[Y1 - Y0 - 35]                                       # stop above the flowers and counter
    q = np.clip((xx_ - (X1 - 190)) / 190, 0, 1); q = (q * q * (3 - 2 * q))[..., None]
    grain = cv2.GaussianBlur(r0.normal(0, 1, yy_.shape).astype(np.float32), (0, 0), 1.1) * 3 + cv2.GaussianBlur(r0.normal(0, 1, yy_.shape).astype(np.float32), (0, 0), 14) * 34
    wall = (top_ * (1 - q) + side * q) * (1 - .10 * (1 - q) * ((yy_ - Y0) / 110)[..., None]) + grain[..., None]
    k = np.clip((yy_ - Y0) / 22, 0, 1)[..., None]; box = g[Y0:Y1, X0:X1]
    # counter top: the average profile of a clean stretch, laid along the whole back edge
    prof = np.zeros((14, 3), np.float32); xs = np.arange(575, 665)
    for i in range(14): prof[i] = np.mean([g[int(round(733 - (x - 320) * 8 / 400)) + i, x] for x in xs], 0)
    d = yy_ - edge; stone = np.stack([np.interp(d, np.arange(14), prof[:, c]) for c in range(3)], -1) + (r0.normal(0, 3, yy_.shape))[..., None]
    w = np.clip(d - .5, 0, 1)[..., None]; new = (box * (1 - k) + wall * k) * (1 - w) + stone * w
    keep = np.clip((d - 9) / 2, 0, 1)[..., None]                                   # the front of the counter stays as shot
    right = np.clip((X1 - xx_) / 10, 0, 1)[..., None]
    g[Y0:Y1, X0:X1] = box * (1 - right) + (new * (1 - keep) + box * keep) * right
    im = np.clip(g, 0, 255).astype(np.uint8)
else:
    x0, y0, x1, y1 = 203, 678, 229, 711; c = np.median(im[690:706, 246:262].reshape(-1, 3), 0) * .74      # a small framed family photograph: private
    a = np.zeros((H, W), np.float32); a[y0:y1, x0:x1] = 1; a = cv2.GaussianBlur(a, (0, 0), 2.6)[..., None]
    im = np.clip(im * (1 - a) + (c + np.random.default_rng(6).normal(0, 2.5, (H, W, 1))) * a, 0, 255).astype(np.uint8)
rng = np.random.default_rng(3)
im = cv2.fastNlMeansDenoisingColored(im, None, 2, 4, 5, 15)
im = cv2.resize(im, None, fx=1.5, fy=1.5, interpolation=cv2.INTER_LANCZOS4)
f = im[:, :, ::-1].astype(np.float32) / 255; H, W = f.shape[:2]
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s); lum = lambda a: a @ np.array([.2126, .7152, .0722], np.float32)
S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); xx /= W; yy /= H
warm0 = S(f[..., 0] - f[..., 2], .22, .42) * S(lum(f), .62, .85)                       # lit filaments and glass
# the plaster is grey, not blue: pull violet-blue casts to neutral, leave real colour alone
hsv = cv2.cvtColor(f, cv2.COLOR_RGB2HSV); c = S(hsv[..., 0], 185, 210) * (1 - S(hsv[..., 0], 290, 320)) * (1 - S(hsv[..., 1], .28, .5))
hsv[..., 1] *= 1 - .88 * c; f = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)
L = blur(lum(f), 45); f *= (1 + (.34 if mode == "lounge" else .50) * (1 - S(L, .08, .50)))[..., None]
f = np.clip((f - .018) / .93, 0, None) ** .95; f = np.where(f > .78, .78 + .20 * np.tanh((f - .78) / .20), f)
L = lum(f); k = L + (S(L, 0, 1) - L) * .30; f *= (k / np.maximum(L, 1e-4))[..., None]
L = lum(f)[..., None]
f = f * np.array([1.045, 1.0, .94], np.float32) + (1 - S(L, 0, .35)) * np.array([.004, .001, -.002], np.float32) + S(L, .45, .95) * np.array([.030, .010, -.040], np.float32)
hsv = cv2.cvtColor(np.clip(f, 0, 1), cv2.COLOR_RGB2HSV); g = S(hsv[..., 0], 60, 80) * (1 - S(hsv[..., 0], 150, 175)) * S(hsv[..., 1], .25, .45); hsv[..., 1] *= 1 - .22 * g
f = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)
# glow, only from lights that are really there
gl = sum(blur(warm0, s) * w for s, w in [(10, .35), (40, .9), (120, 1.8)])
pool = blur(S(lum(f), .62, .92) * (yy < .62), 60) * .10
f = 1 - (1 - np.clip(f, 0, 1)) * (1 - np.clip(gl[..., None] * np.array([1, .62, .28], np.float32) * .85 + pool[..., None] * np.array([1, .80, .52], np.float32), 0, .6))
cx = .45 if mode == "lounge" else .58
f *= 1 - .22 * S(((xx - cx) / .60) ** 2 + ((yy - .55) / .70) ** 2, .35, 1.3)[..., None]
o = np.clip(np.clip(f, 0, 1) * 255 + rng.normal(0, .8, (H, W, 1)), 0, 255).astype(np.uint8)[:, :, ::-1]
o = cv2.addWeighted(o, 1.22, blur(o, 1.5), -.22, 0); cv2.imwrite(out, o, [cv2.IMWRITE_JPEG_QUALITY, 95])
