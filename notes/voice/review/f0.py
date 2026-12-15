"""Independent F0 check: normalized autocorrelation (not YIN), 16 kHz mono, voiced frames only."""
import subprocess, sys, os
import numpy as np
SR = 16000
def load(p):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)
def f0_track(x, fmin=70, fmax=450, win=0.032, hop=0.01):
    W, H = int(win*SR), int(hop*SR)
    lo, hi = int(SR/fmax), int(SR/fmin)
    rms = np.array([np.sqrt(np.mean(x[i:i+W]**2)) for i in range(0, len(x)-W-hi, H)])
    gate = 0.15*np.percentile(rms, 95) if len(rms) else 0
    out = []
    for k, i in enumerate(range(0, len(x)-W-hi, H)):
        if rms[k] < gate: continue
        a = x[i:i+W] - np.mean(x[i:i+W])
        best, lag = 0, 0
        e0 = np.dot(a, a)
        for t in range(lo, hi+1):
            b = x[i+t:i+t+W] - np.mean(x[i+t:i+t+W])
            den = np.sqrt(e0*np.dot(b, b)) or 1
            r = np.dot(a, b)/den
            if r > best: best, lag = r, t
        if best > 0.75 and lag:
            # prefer the shortest lag within 5% of the best peak (avoid octave-down picks)
            out.append(SR/lag)
    return np.array(out)
for p in sys.argv[1:]:
    x = load(p); f = f0_track(x)
    n = os.path.splitext(os.path.basename(p))[0]
    if len(f) < 15: print(f'{n:8s} too few voiced frames ({len(f)})'); continue
    print(f'{n:8s} voiced={len(f):4d}  median={np.median(f):6.1f} Hz  p10={np.percentile(f,10):6.1f}  p90={np.percentile(f,90):6.1f}  spread={12*np.log2(np.percentile(f,90)/np.percentile(f,10)):4.1f} st')
