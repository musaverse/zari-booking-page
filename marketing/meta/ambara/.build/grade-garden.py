"""Dusk grade for the Ambara garden photograph.  python3 grade-garden.py <in.jpg> <out.jpg>"""
import sys, cv2, numpy as np
im = cv2.imread(sys.argv[1]); H, W = im.shape[:2]
# drain covers on the lawn, cameras under the eaves
m = np.zeros((H, W), np.uint8)
for a, b, c, d in [(1388, 822, 1466, 842), (1592, 788, 1656, 801), (1383, 434, 1402, 450), (1450, 455, 1480, 470)]: cv2.rectangle(m, (a, b), (c, d), 255, -1)
im = cv2.inpaint(im, m, 4, cv2.INPAINT_TELEA)
for a, b, c, d in [(1382, 818, 1472, 846), (1588, 785, 1660, 804)]:           # real grass over the covers
    h, w = d - b, c - a; p = im[b + 45:d + 45, a - 20:c - 20].astype(np.float32); t = im[b:d, a:c].astype(np.float32)
    p += np.concatenate([t[:2], t[-2:]]).mean((0, 1)) - p.mean((0, 1)); k = np.zeros((h, w), np.float32); k[4:-4, 5:-5] = 1; k = cv2.GaussianBlur(k, (0, 0), 2)[..., None]
    im[b:d, a:c] = np.clip(t * (1 - k) + p * k, 0, 255)
im = cv2.fastNlMeansDenoisingColored(im, None, 2, 4, 5, 15); im = cv2.resize(im, None, fx=1.5, fy=1.5, interpolation=cv2.INTER_LANCZOS4)
f = im[:, :, ::-1].astype(np.float32) / 255; H, W = f.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); xx /= W; yy /= H
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s); lum = lambda a: a @ np.array([.2126, .7152, .0722], np.float32)
S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
L0 = lum(f); sat = f.max(-1) - f.min(-1)
n, lab = cv2.connectedComponents(((L0 > .70) & (sat < .22) & (yy < .60)).astype(np.uint8)); sky = (lab == lab[int(.08 * H), int(.80 * W)]).astype(np.float32)
roof = (xx < .84).astype(np.float32)                                          # over the roofline only: take in its pale fringe and the gap between parapets
sky = np.maximum(sky, cv2.morphologyEx(((L0 > .62) & (sat < .25) & (yy < .42) & (xx > .55)).astype(np.float32), cv2.MORPH_OPEN, np.ones((3, 3))) * roof * (cv2.dilate(sky, np.ones((61, 61))) > 0))
sky = np.where(roof > 0, cv2.dilate(sky, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))), sky); sky = blur(sky, 1.3)[..., None]
warm = S(f[..., 0] - f[..., 2], .22, .45) * S(L0, .50, .78) * (yy < .80)      # the light line and garden lamps
f = np.clip((f - .015) / .985, 0, None)
hsv = cv2.cvtColor(f, cv2.COLOR_RGB2HSV); g = S(hsv[..., 0], 55, 75) * (1 - S(hsv[..., 0], 150, 175)) * S(hsv[..., 1], .15, .35)
hsv[..., 1] *= 1 - .24 * g; hsv[..., 0] += 9 * g; hsv[..., 2] *= 1 - .14 * g
r = (1 - S(hsv[..., 0], 24, 34)) * S(hsv[..., 1], .25, .45); hsv[..., 1] *= 1 + .06 * r; f = cv2.cvtColor(np.clip(hsv, 0, [360, 1, 1]).astype(np.float32), cv2.COLOR_HSV2RGB)
f = f * .98; L = lum(f); k = L + (S(L, 0, 1) - L) * .30; f *= (k / np.maximum(L, 1e-4))[..., None]; L = lum(f)[..., None]
f = f * np.array([1.03, 1.0, .965], np.float32) + (1 - S(L, 0, .3)) * np.array([-.002, .001, .006], np.float32)
t = S(yy, .02, .42)[..., None]; dusk = np.array([.40, .46, .58], np.float32) * (1 - t) + np.array([.80, .64, .54], np.float32) * t   # last light, low and warm
f = f * (1 - sky) + dusk * (.80 + .20 * L0[..., None]) * sky
gl = blur(warm, 6) * .30 + blur(warm, 26) * .9 + blur(warm, 85) * 1.9; f = 1 - (1 - np.clip(f, 0, 1)) * (1 - np.clip(gl[..., None] * np.array([1, .62, .26], np.float32) * .95, 0, .7))
f *= 1 - .24 * S(((xx - .42) / .55) ** 2 + ((yy - .50) / .62) ** 2, .35, 1.4)[..., None]
o = np.clip(np.clip(f, 0, 1) * 255 + np.random.default_rng(3).normal(0, .8, (H, W, 1)), 0, 255).astype(np.uint8)[:, :, ::-1]
o = cv2.addWeighted(o, 1.18, blur(o, 1.5), -.18, 0); cv2.imwrite(sys.argv[2], o, [cv2.IMWRITE_JPEG_QUALITY, 95])
