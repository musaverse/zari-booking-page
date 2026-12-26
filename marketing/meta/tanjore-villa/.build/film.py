"""The "A few days" film: breakfast on the verandah, the villa at dusk, the terrace after dark, the front at night.
  python3 film.py 4x5|9x16 <typedir> <out.mp4> [still-times ...]   (with times: writes PNG stills instead)

Each photograph is moved with a soft depth map, so near things travel further than far ones.
Nothing in the pictures is generated: only camera and light. The photographs fill the frame; there is no black panel.
"""
import os, sys, subprocess, cv2, numpy as np
fmt, TYPE, OUT = sys.argv[1:4]; stills = [float(x) for x in sys.argv[4:]]
cv2.setNumThreads(1)
W, H = (1080, 1350) if fmt == "4x5" else (1080, 1920)
V = fmt == "9x16"; FPS = 30; DUR = 17.6
SRC = __file__.rsplit("/", 2)[0] + "/source/" if "/" in __file__ else "../source/"
S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
E = lambda x, a, b: (lambda t: t * t * t * (t * (6 * t - 15) + 10))(np.clip((x - a) / (b - a), 0, 1))
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
G = lambda u, v, cu, cv_, su, sv: np.exp(-(((u - cu) / su) ** 2 + ((v - cv_) / sv) ** 2))

# ---- depth, 0 far .. 1 near, in photo coordinates
def d_verandah(u, v): return np.maximum(S(v, .52, 1.0), (1 - S(v, .05, .40)) * .7)
def d_villa(u, v): return np.maximum(S(v, .45, 1.05), S(u, .62, .80) * .5)
def d_flat(u, v): return np.zeros_like(u)      # straight joinery: push in square, or the lines bow
def d_facade(u, v): return S(v, .50, 1.0)

# crop: photo width / offset on the canvas; z = (start, far push, extra near push); pan px; c = what the camera moves towards
SC = [
  dict(f="21-verandah-breakfast-graded.jpg", d=d_verandah, a=0.0, b=5.3, w=(1460 if V else 1200), x=(-190 if V else -60), y=(-262 if V else -436),
       z=(1.0, .040, .035), pan=((14, -14) if V else (10, -10)), c=(.50, .50)),
  dict(f="22-villa-dusk-graded.jpg", d=d_villa, a=4.2, b=9.8, w=(3500 if V else 2450), x=(-1190 if V else -690), y=(-30 if V else -28),
       z=(1.0, .060, .030), pan=((-14, 14) if V else (-10, 10)), c=(.49, .48)),
  dict(f="23-terrace-night-graded.jpg", d=d_flat, a=8.7, b=14.0, w=(2950 if V else 2075), x=(-640 if V else -240), y=(-20 if V else -14),
       z=(1.0, .065, .0), pan=(0, 0), c=(.40, .56)),
  dict(f="19-facade-front-night-graded.jpg", d=d_facade, a=12.9, b=DUR + .1, w=(1300 if V else 1090), x=(-110 if V else -5), y=(130 if V else 8),
       z=(1.0, .030, .045), pan=(0, 0), c=(.505, .42)),
]
# A light shade under the words only. It dims the photograph and never replaces it: the picture runs to the bottom edge.
TY = 1284 if V else 862                               # top of the name line
SHADE = (.57 * E(Y, TY - 230, TY + 150) * (1 - .55 * S(Y, TY + 250, TY + 250 + (360 if V else 230))))[..., None]
SHADE_END = (.42 * E(Y, H * .66, H * .84) + .30 * (1 - E(Y, H * .16, H * .36)))[..., None]
TOP = (.34 * np.clip(1 - Y / (360 if V else 260), 0, 1))[..., None]
GRAIN = [np.random.default_rng(i).normal(0, 1.1 / 255, (H, W, 1)).astype(np.float32) for i in range(6)]

for s in SC:
    im = cv2.imread(SRC + s["f"])[:, :, ::-1]; s["h"] = s["w"] * im.shape[0] / im.shape[1]
    r = min(1, s["w"] * 1.22 / im.shape[1]); im = cv2.resize(im, None, fx=r, fy=r, interpolation=cv2.INTER_AREA)
    s["im"] = im.astype(np.float32) / 255; s["r"] = im.shape[1] / s["w"]
    u, v = (X - s["x"]) / s["w"], (Y - s["y"]) / s["h"]
    s["D"] = blur(s["d"](u, v).astype(np.float32), 26 if V else 18); s["u"], s["v"] = u, v
    s["cx"], s["cy"] = s["x"] + s["c"][0] * s["w"], s["y"] + s["c"][1] * s["h"]
# lights that are really in each photograph: found by brightness and warmth inside a region, then given a soft glow
def lights(s, lo, hi, warm, box):
    im = s["im"]; h, w = im.shape[:2]; vv, uu = np.mgrid[0:h, 0:w].astype(np.float32); vv /= h; uu /= w
    m = S(im.max(-1), lo, hi) * S(im[..., 0] - im[..., 2], warm, warm + .15) if warm is not None else S(im.min(-1), lo, hi)
    m = m * sum(((uu > a) & (uu < c) & (vv > b) & (vv < d)).astype(np.float32) for a, b, c, d in box); m = m.astype(np.float32)
    k = s["r"]; s["core"] = blur(m, 2.5 * k); s["glow"] = blur(m, 16 * k) * .8 + blur(m, 60 * k) * 1.6
lights(SC[1], .45, .75, .22, [(.38, .36, .66, .72), (.36, .80, .44, .98), (.58, .70, .66, .80)])
lights(SC[2], .70, .90, None, [(.462, .28, .49, .40), (.90, 0, 1, .2)]); g2 = SC[2]["glow"]
lights(SC[2], .55, .80, .25, [(.44, .62, .50, .78), (.72, .70, .84, .97)]); SC[2]["glow"] = g2 + SC[2]["glow"]
lights(SC[3], .80, .95, None, [(.30, .40, .72, .53)])

def scene(s, t):
    # settles rather than stops: mostly linear, eased at both ends
    q = np.clip((t - s["a"]) / (s["b"] - s["a"]), 0, 1); q = .75 * q + .25 * E(q, 0, 1)
    z0, far, near = s["z"]; D = s["D"]; sc = z0 + .012 + q * (far + near * D)
    p = (s["pan"][0] + (s["pan"][1] - s["pan"][0]) * q) * (.35 + D)
    ox = s["cx"] + (X - s["cx"] - p) / sc; oy = s["cy"] + (Y - s["cy"]) / sc
    mx = ((ox - s["x"]) * s["r"]).astype(np.float32); my = ((oy - s["y"]) * s["r"]).astype(np.float32)
    f = cv2.remap(s["im"], mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    u, v = (ox - s["x"]) / s["w"], (oy - s["y"]) / s["h"]
    if s is SC[0]:                                    # morning sun warming the terrace
        sun = G(u, v, .62, .46, .34, .22) * (.02 + .11 * E(t, 0, 5.0))
        f = 1 - (1 - np.clip(f, 0, 1)) * (1 - sun[..., None] * np.array([1, .78, .46], np.float32))
    else:                                             # evening: the daylight eases down while the lamps come up
        on, day, k = {1: (E(t, 4.4, 8.2), 1.0 - .16 * E(t, 4.8, 9.4), .34), 2: (E(t, 8.8, 11.0), 1.02, .30), 3: (E(t, 13.0, 15.0), .86, .10)}[SC.index(s)]
        breathe = 1 + .04 * np.sin(t * 1.7) + .025 * np.sin(t * 2.9 + 1)
        c = cv2.remap(s["core"], mx, my, cv2.INTER_LINEAR)[..., None]; w = cv2.remap(s["glow"], mx, my, cv2.INTER_LINEAR)[..., None]
        f = f * (day + (1 - day) * c) * (1 - .45 * c * (1 - on))
        f = 1 - (1 - np.clip(f, 0, 1)) * (1 - np.clip(w * k * on * breathe * np.array([1, .70, .36], np.float32), 0, .6))
    f = np.clip(f, 0, 1); sh = SHADE_END if s is SC[3] else SHADE
    if s is SC[2]: sh = sh * (1 - .75 * np.clip(w * 1.3, 0, 1))      # the brass lamps keep their light
    f = f * (1 - sh)
    return f * (1 - TOP)

# ---- type
def load(k):
    a = cv2.imread(f"{TYPE}/{k}.png", cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; a = a[:, :, [2, 1, 0, 3]]; a[..., :3] *= a[..., 3:]; return a
T = {k: load(k) for k in "logo name h1 s1 h2 s2 h3 s3 e1 e2 e3 cta".split()}
HALO = {k: cv2.copyMakeBorder(a[..., 3], 60, 60, 60, 60, cv2.BORDER_CONSTANT) for k, a in T.items()}       # the words' own soft shadow
HALO = {k: np.clip(blur(a, 20) * 1.5 + blur(a, 5) * .5, 0, 1)[..., None] * .42 for k, a in HALO.items()}
def put(f, k, x, y, o, rise=0.0):
    if o <= .002: return
    a = T[k]; h, w = a.shape[:2]; y += rise; yi = int(np.floor(y)); fr = y - yi
    q = HALO[k]; ya, xa = max(yi - 60, 0), max(x - 60, 0); r = f[ya:yi - 60 + q.shape[0], xa:min(x - 60 + q.shape[1], W)]
    q = q[ya - yi + 60:, xa - x + 60:]; r *= 1 - q[:r.shape[0], :r.shape[1]] * o
    a = cv2.warpAffine(a, np.float32([[1, 0, 0], [0, 1, fr]]), (w, h + 1), flags=cv2.INTER_LINEAR) * o
    x0, x1 = max(x, 0), min(x + w, W); r = f[yi:yi + h + 1, x0:x1]; a = a[:r.shape[0], x0 - x:x1 - x]; r[:] = r * (1 - a[..., 3:]) + a[..., :3]
def io(t, a, b, i=1.0, o=.7): return float(E(t, a, a + i) * (1 - E(t, b - o, b)))
PAD = 24; LX = 84 - PAD
LINES = [("h1", "s1", .35, 4.75), ("h2", "s2", 5.0, 9.2), ("h3", "s3", 9.45, 13.3)]
END = 13.4
# closing: the name in the clear sky above the villa, the invitation below it
CLOSE = [("e1", 262 if V else 62, .35), ("e2", 432 if V else 222, .75), ("e3", 506 if V else 288, 1.05), ("cta", 1500 if V else 1150, 1.55)]

def frame(t, i=0):
    act = [s for s in SC if s["a"] <= t < s["b"]]; f = scene(act[0], t)
    if len(act) > 1: x = float(E(t, act[1]["a"], act[0]["b"])); f = f * (1 - x) + scene(act[1], t) * x
    keep = 1 - float(E(t, END - .5, END + .3))
    put(f, "logo", LX, (200 if V else 84) - PAD, keep)     # from the first frame, until it joins the closing title
    put(f, "name", LX, TY - PAD, keep * float(E(t, .15, .95)))
    for h, s_, a, b in LINES:
        put(f, h, LX - 3, TY + 48 - PAD, io(t, a, b), 14 * (1 - float(E(t, a, a + 1.3))))
        put(f, s_, LX, TY + 156 - PAD, io(t, a + .65, b), 12 * (1 - float(E(t, a + .65, a + 1.95))))
    for k, y, a in CLOSE:
        put(f, k, (W - T[k].shape[1]) // 2, y - PAD, float(E(t, END + a, END + a + 1.0)), 12 * (1 - float(E(t, END + a, END + a + 1.4))))
    return (np.clip(f + GRAIN[i % 6], 0, 1) * 255 + .5).astype(np.uint8)

if stills:
    for t in stills: cv2.imwrite(f"{OUT}-{t:05.2f}.png", frame(t)[:, :, ::-1])
else:
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-aq-mode", "3", "-profile:v", "high",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
    N = int(DUR * FPS)
    lo, hi = map(int, os.environ.get("FRAMES", f"0:{N}").split(":"))    # render in parts, then concat
    for i in range(lo, min(hi, N)):
        p.stdin.write(frame(i / FPS, i).tobytes())
        if i % 60 == 0: print(i, "/", N, flush=True)
    p.stdin.close(); assert p.wait() == 0; print("done", OUT)
