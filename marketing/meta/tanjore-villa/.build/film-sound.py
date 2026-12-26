"""Original score for the Reserve film, synthesised here, so there is nothing to license.  python3 film-sound.py out.wav [seconds]
Warm sustained chords, a few soft piano notes on each scene, a breath of air. """
import sys, wave, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR, D = 48000, float(sys.argv[2]) if len(sys.argv) > 2 else 17.6; N = int(SR * D); t = np.arange(N) / SR; rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def env(a, b, up, dn): return np.clip((t - a) / up, 0, 1) ** 1.5 * np.clip((b - t) / dn, 0, 1) ** 1.5
mix = np.zeros((N, 2))
# D add9 | B minor 7 | G major 7 | D
for a, b, ns in [(-1, 6.2, (38, 50, 57, 62, 66, 76)), (4.2, 10.8, (35, 47, 54, 62, 66, 69)), (8.8, 15.2, (43, 50, 55, 62, 66, 71)), (13.4, 20, (38, 50, 57, 62, 66, 69))]:
    e = env(a, b, 2.2, 2.4)
    for i, m in enumerate(ns):
        for ch in (0, 1):
            ph = rng.uniform(0, 6.28, 4); d = (1 + (.0011 if ch else -.0011) * (1 + i * .2))
            w = sum(np.sin(2 * np.pi * hz(m) * k * d * t + ph[k - 1]) / k ** 2.4 for k in (1, 2, 3))
            mix[:, ch] += .050 * e * w * (1 + .10 * np.sin(2 * np.pi * (.11 + .02 * i) * t + ph[3])) * (.80 if i < 2 else 1)
def note(at, m, g, pan):
    i = int(at * SR); x = np.arange(N - i) / SR; f = hz(m)
    w = sum(np.sin(2 * np.pi * f * k * (1 + .0003 * k * k) * x) * np.exp(-x * (.75 + .55 * k)) / k ** 1.7 for k in range(1, 7))
    w *= np.clip(x / .012, 0, 1) * g; mix[i:, 0] += w * (1 - pan); mix[i:, 1] += w * pan
for at, m, g, p in [(.5, 78, .11, .42), (1.5, 81, .09, .58), (2.9, 76, .09, .5), (5.4, 78, .10, .45), (6.5, 74, .09, .55), (7.9, 73, .08, .5),
                    (10.1, 71, .09, .45), (10.9, 78, .11, .55), (12.2, 74, .08, .48), (14.7, 69, .10, .5), (15.1, 74, .10, .45), (15.5, 81, .08, .55)]: note(at, m, g, p)
air = sosfilt(butter(2, [250, 1600], "band", fs=SR, output="sos"), rng.normal(size=(N, 2)), axis=0); mix += air * .010 * (1 + .5 * np.sin(2 * np.pi * .13 * t))[:, None]
n = int(3.2 * SR); x = np.arange(n) / SR; ir = rng.normal(size=(n, 2)) * np.exp(-x * 2.1)[:, None]; ir = sosfilt(butter(2, 3200, fs=SR, output="sos"), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0))
wet = np.stack([fftconvolve(mix[:, c], ir[:, c])[:N] for c in (0, 1)], 1); mix = mix + .55 * wet
mix = sosfilt(butter(2, 60, "high", fs=SR, output="sos"), mix, axis=0)
mix *= (np.clip(t / .6, 0, 1) * np.clip((D - t) / 1.6, 0, 1) ** 1.3)[:, None]; mix *= .42 / np.abs(mix).max()
w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype("<i2").tobytes()); w.close()
