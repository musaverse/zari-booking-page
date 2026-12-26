"""The Reserve film: morning, day's end, night. One house, one day.
  python3 film.py 4x5|9x16 <typedir> <out.mp4> [still-times ...]   (with times: writes PNG stills instead)

Each photograph is moved with a soft depth map, so near things travel further than far ones.
Nothing in the pictures is generated: only camera, light and a little valley mist.
"""
import os, sys, subprocess, cv2, numpy as np
fmt, TYPE, OUT = sys.argv[1:4]; stills = [float(x) for x in sys.argv[4:]]
cv2.setNumThreads(1)
W, H = (1080, 1350) if fmt == "4x5" else (1080, 1920)
V = fmt == "9x16"; FPS = 30; DUR = 17.6
SRC = __file__.rsplit("/", 2)[0] + "/source/" if "/" in __file__ else "../source/"
INK = np.array([12, 10, 8], np.float32) / 255
S = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
E = lambda x, a, b: (lambda t: t * t * t * (t * (6 * t - 15) + 10))(np.clip((x - a) / (b - a), 0, 1))
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
G = lambda u, v, cu, cv_, su, sv: np.exp(-(((u - cu) / su) ** 2 + ((v - cv_) / sv) ** 2))

# ---- depth, 0 far .. 1 near, in photo coordinates
def d_balcony(u, v):
    roof = 1 - S(v, .06 + .13 * u, .24 + .13 * u); floor = S(v, .56, .92); col = G(u, v, .655, .3, .07, .9)
    return np.maximum.reduce([roof * .75, floor, col * .7])
def d_window(u, v):
    return np.ones_like(u)          # a flat wall of straight joinery: push in square, or the frames bow
def d_bridge(u, v):
    lamp = np.maximum(G(u, v, .26, .5, .09, .5) * .45, G(u, v, .56, .5, .10, .6) * .65)
    return np.maximum.reduce([S(v, .60, 1.0), lamp, G(u, v, .41, .77, .07, .28) * .6])

# crop: photo width / offset on the canvas; cam(t 0..1) -> near push, pan px
SC = [
  dict(f="10-balcony-breakfast-graded.jpg", d=d_balcony, a=0.0, b=5.7, w=(2190 if V else 1410), x=(-440 if V else -60), y=(24 if V else 0),
       z=(1.0, .040, .060), pan=((60, -40) if V else (22, -6)), c=(.46, .42)),
  dict(f="11-bay-window-graded.jpg", d=d_window, a=4.4, b=10.3, w=(2000 if V else 1425), x=(-530 if V else -223), y=(96 if V else 16),
       z=(1.0, .000, .085), pan=(0, 0), c=(.535, .46 if V else .28)),
  dict(f="02-bridge-lamps-night-graded.jpg", d=d_bridge, a=9.0, b=DUR + .1, w=(2175 if V else 1500), x=(-335 if V else -85), y=(-10 if V else -55),
       z=(1.0, .045, .060), pan=((-26, 30) if V else (-22, 26)), c=(.42, .60)),
]
fade_end = 1452 if V else 942; fade_len = 430 if V else 400
k = (Y - (fade_end - fade_len)) / fade_len
FADE = np.interp(k, [0, .22, .46, .70, .90, 1], [0, .10, .38, .78, .97, 1]).astype(np.float32)[..., None]
TOP = (.5 * np.clip(1 - Y / (360 if V else 260), 0, 1))[..., None]
GRAIN = [np.random.default_rng(i).normal(0, 1.1 / 255, (H, W, 1)).astype(np.float32) for i in range(6)]

rng = np.random.default_rng(4); n = np.zeros((900, 2600), np.float32)
for s_, a_ in [(110, 1), (50, .5), (22, .22)]:
    q = cv2.GaussianBlur(rng.normal(size=n.shape).astype(np.float32), (0, 0), sigmaX=s_ * 1.8, sigmaY=s_ * .55, borderType=cv2.BORDER_WRAP if False else cv2.BORDER_REFLECT); n += a_ * q / q.std()
MIST = S((n - n.min()) / (n.max() - n.min()), .34, .86).astype(np.float32)

for s in SC:
    im = cv2.imread(SRC + s["f"])[:, :, ::-1]; s["h"] = s["w"] * im.shape[0] / im.shape[1]
    r = min(1, s["w"] * 1.22 / im.shape[1]); im = cv2.resize(im, None, fx=r, fy=r, interpolation=cv2.INTER_AREA)
    s["im"] = im.astype(np.float32) / 255; s["r"] = im.shape[1] / s["w"]
    u, v = (X - s["x"]) / s["w"], (Y - s["y"]) / s["h"]
    s["D"] = blur(s["d"](u, v).astype(np.float32), 26 if V else 18); s["u"], s["v"] = u, v
    s["cx"], s["cy"] = s["x"] + s["c"][0] * s["w"], s["y"] + s["c"][1] * s["h"]
# lamp glass of the bridge photograph
br = SC[2]; L = br["im"].min(-1); vv = np.linspace(0, 1, L.shape[0])[:, None]
br["globe"] = blur(cv2.dilate((S(L, .70, .86) * S(vv, .36, .39) * (1 - S(vv, .58, .61))).astype(np.float32), np.ones((9, 9))), 5)
gl = br["globe"]; br["glow"] = blur(gl, 40) * .9 + blur(gl, 130) * 2.2

def scene(s, t):
    # settles rather than stops: mostly linear, eased at both ends
    q = np.clip((t - s["a"]) / (s["b"] - s["a"]), 0, 1); q = .75 * q + .25 * E(q, 0, 1)
    z0, far, near = s["z"]; D = s["D"]; sc = z0 + .012 + q * (far + near * D)
    p = (s["pan"][0] + (s["pan"][1] - s["pan"][0]) * q) * (.35 + D)
    ox = s["cx"] + (X - s["cx"] - p) / sc; oy = s["cy"] + (Y - s["cy"]) / sc
    mx = ((ox - s["x"]) * s["r"]).astype(np.float32); my = ((oy - s["y"]) * s["r"]).astype(np.float32)
    f = cv2.remap(s["im"], mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    u, v = (ox - s["x"]) / s["w"], (oy - s["y"]) / s["h"]
    if s is SC[0]:
        m = cv2.remap(MIST, (u * 1500 + 200 + t * 26).astype(np.float32), (v * 760).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        m = m * S(v, .36, .50) * (1 - S(v, .56, .70)) * S(u, .10, .24) * (1 - S(u, .54, .62)) * .34
        f = f + (np.array([.96, .92, .84], np.float32) - f) * m[..., None]
        sun = G(u, v, .36, .34, .34, .26) * .10 * E(t, 0, 5.5)
        f = 1 - (1 - np.clip(f, 0, 1)) * (1 - sun[..., None] * np.array([1, .72, .34], np.float32))
    elif s is SC[1]:
        sun = G(u, v, .52, .45, .26, .34) * (.03 + .11 * E(t, 4.6, 10))
        f = 1 - (1 - np.clip(f, 0, 1)) * (1 - sun[..., None] * np.array([1, .70, .32], np.float32))
    else:
        on = E(t, 9.7, 11.7); breathe = 1 + .05 * np.sin(t * 1.7) + .03 * np.sin(t * 2.9 + 1)
        g = cv2.remap(gl, mx, my, cv2.INTER_LINEAR)[..., None]; w = cv2.remap(s["glow"], mx, my, cv2.INTER_LINEAR)[..., None]
        f = f * (.42 + .58 * on) * (1 - g * (1 - on) * np.array([.20, .26, .36], np.float32))
        f = 1 - (1 - np.clip(f, 0, 1)) * (1 - np.clip(w * .17 * on * breathe * np.array([1, .72, .38], np.float32), 0, .7))
    f = np.clip(f, 0, 1)
    # below the picture: its own light, reflected and almost gone, instead of flat black
    sm = cv2.resize(f, (W // 8, H // 8), interpolation=cv2.INTER_AREA); e = min(int(fade_end * .80) // 8, H // 8 - 1)
    rows = np.clip(np.abs(e - np.abs(np.arange(H // 8) - e)), 0, e)
    refl = cv2.resize(blur(sm[rows], 11), (W, H), interpolation=cv2.INTER_CUBIC) * .13 * (1 - .75 * S(Y, fade_end - 100, H))[..., None]
    f = f * (1 - FADE) + (INK * .8 + refl) * FADE
    return f * (1 - TOP) + INK * TOP

# ---- type
def load(k):
    a = cv2.imread(f"{TYPE}/{k}.png", cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; a = a[:, :, [2, 1, 0, 3]]; a[..., :3] *= a[..., 3:]; return a
T = {k: load(k) for k in "logo name h1 s1 h2 s2 h3 s3 endname endcta".split()}
def put(f, k, x, y, o, rise=0.0):
    if o <= .002: return
    a = T[k]; h, w = a.shape[:2]; y += rise; yi = int(np.floor(y)); fr = y - yi
    a = cv2.warpAffine(a, np.float32([[1, 0, 0], [0, 1, fr]]), (w, h + 1), flags=cv2.INTER_LINEAR) * o
    x0, x1 = max(x, 0), min(x + w, W); r = f[yi:yi + h + 1, x0:x1]; a = a[:r.shape[0], x0 - x:x1 - x]; r[:] = r * (1 - a[..., 3:]) + a[..., :3]
def io(t, a, b, i=1.0, o=.7): return float(E(t, a, a + i) * (1 - E(t, b - o, b)))
PAD = 24; LX = 84 - PAD
TY = 1268 if V else 859                               # top of the name line; the frame below the type stays clear
LINES = [("h1", "s1", .35, 5.0), ("h2", "s2", 5.35, 9.7), ("h3", "s3", 10.4, 14.1)]
END = 14.2

def frame(t, i=0):
    act = [s for s in SC if s["a"] <= t < s["b"]]; f = scene(act[0], t)
    if len(act) > 1: x = float(E(t, act[1]["a"], act[0]["b"])); f = f * (1 - x) + scene(act[1], t) * x
    e = float(E(t, END - .5, END + 1.3))
    if e > 0:
        sm = cv2.resize(f, (W // 2, H // 2), interpolation=cv2.INTER_AREA); b = cv2.resize(blur(sm, .3 + 15 * e), (W, H), interpolation=cv2.INTER_LINEAR)
        m = min(1, e * 6); f = (f * (1 - m) + b * m) * (1 - .52 * e)
    keep = 1 - float(E(t, END - .4, END + .4))
    put(f, "logo", LX, (200 if V else 84) - PAD, 1.0)      # first frame to last; in 9:16 it sits below the Stories header
    put(f, "name", LX, TY - PAD, keep * float(E(t, .15, .95)))
    for h, s_, a, b in LINES:
        put(f, h, LX - 3, TY + 47 - PAD, io(t, a, b), 14 * (1 - float(E(t, a, a + 1.3))))
        put(f, s_, LX, TY + 151 - PAD, io(t, a + .65, b), 12 * (1 - float(E(t, a + .65, a + 1.95))))
    for k, y, a in [("endname", (770 if V else 540) - PAD, END + .5), ("endcta", (1400 if V else 1050) - PAD, END + 1.1)]:
        put(f, k, LX - 2, y, float(E(t, a, a + 1.0)), 12 * (1 - float(E(t, a, a + 1.4))))
    return (np.clip(f + GRAIN[i % 6], 0, 1) * 255 + .5).astype(np.uint8)

if stills:
    for t in stills: cv2.imwrite(f"{OUT}-{t:05.2f}.png", frame(t)[:, :, ::-1])
else:
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high",
        "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
    N = int(DUR * FPS)
    lo, hi = map(int, os.environ.get("FRAMES", f"0:{N}").split(":"))    # render in parts, then concat
    for i in range(lo, min(hi, N)):
        p.stdin.write(frame(i / FPS, i).tobytes())
        if i % 60 == 0: print(i, "/", N, flush=True)
    p.stdin.close(); assert p.wait() == 0; print("done", OUT)
