# 照游戏记下的声音单子，把音乐包里的文件和合成声按帧放到一条音轨上。
import json, sys, subprocess, numpy as np
SR = 48000
JS, OUT = sys.argv[1], sys.argv[2]
LEAD = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0      # 游戏画面前面接了几秒（开场视频）
D = json.load(open(JS)); N = int((D['frames'] / 30.0) * SR) + SR
DIR = __import__('os').environ.get('SOUND_DIR', __import__('os').path.join(__import__('os').path.dirname(__file__), '..', '..', 'assets', 'sound') + '/')
cache = {}
def load(f):
    if f not in cache:
        raw = subprocess.run(['ffmpeg','-v','error','-i',DIR+f,'-f','f32le','-ac','2','-ar',str(SR),'-'], capture_output=True).stdout
        cache[f] = np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
    return cache[f]
rng = np.random.default_rng(7)
def env(n, tau): return np.exp(-np.arange(n) / (tau * SR))
from scipy.signal import lfilter
def lp(x, a): return lfilter([a], [1, -(1 - a)], x)
def st(x): return np.stack([x, x], 1).astype(np.float32)
def syn(name, strength=1.0):
    if name in ('drum', 'warDrum'):
        L = 1.1 if name == 'warDrum' else 0.7; n = int(L * SR); t = np.arange(n) / SR
        f = (48 if name == 'warDrum' else 62) + 40 * np.exp(-t / 0.05)
        body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.28 if name == 'warDrum' else 0.2)
        hit = lp(rng.standard_normal(n), 0.12) * env(n, 0.012) * 0.8
        return st((body + hit) * 0.9 * strength)
    if name == 'hooves':
        n = int(0.22 * SR); x = np.zeros(n)
        for off in (0, int(0.07 * SR)):
            m = int(0.05 * SR); x[off:off + m] += lp(rng.standard_normal(m), 0.18) * env(m, 0.01)
        return st(x * 1.4)
    if name == 'bowstring':
        n = int(0.25 * SR); t = np.arange(n) / SR
        x = np.sin(2 * np.pi * 170 * t) * env(n, 0.05) + lp(rng.standard_normal(n), 0.5) * env(n, 0.006) * 0.6
        return st(x * 0.8)
    if name == 'arrowMiss':
        n = int(0.32 * SR); t = np.arange(n) / SR
        w = rng.standard_normal(n) * np.sin(np.pi * t / t[-1]) ** 2
        x = lp(w, 0.08) * 1.6
        k = int(0.28 * SR); x[k:] += lp(rng.standard_normal(n - k), 0.3) * env(n - k, 0.01) * 0.6
        return st(x * 0.7)
    if name == 'arrowHit':
        n = int(0.16 * SR); x = lp(rng.standard_normal(n), 0.1) * env(n, 0.02) * 1.5
        return st(x * 0.8)
    if name == 'gun':
        n = int(1.4 * SR); t = np.arange(n) / SR
        crack = rng.standard_normal(n) * env(n, 0.01)
        boom = lp(rng.standard_normal(n), 0.03) * env(n, 0.35) * 3.5 + np.sin(2 * np.pi * 46 * t) * env(n, 0.3) * 0.8
        return st((crack * 0.7 + boom) * 0.9)
    if name == 'volley':                       # 火器齐发：七八响错开一点
        n = int(2.6 * SR); x = np.zeros((n, 2), np.float32); one = syn('gun')
        for k, off in enumerate([0, .07, .13, .22, .30, .41, .52, .66]):
            i = int(off * SR); m = min(len(one), n - i); x[i:i + m] += one[:m] * (0.85 if k % 2 else 1.0)
        return x * 0.7
    return None
mix = np.zeros((N, 2), np.float32)
def put(x, at, g):
    i = int(at * SR)
    if i >= N or i < 0: return
    j = min(N, i + len(x)); mix[i:j] += x[:j - i] * g
FADE = 1.5
loops = {}            # name -> [start_t, file, vol]
shots = {}            # name -> list of (start_t, file, vol)
log = sorted(D['log'], key=lambda e: e['frame'])
t_end = D['frames'] / 30.0
def frame_t(fr): return (fr - D.get('start_tick', 0)) / 60.0
def close_loop(name, t_stop):
    s, f, v = loops.pop(name)
    src = load(f); dur = max(0.0, t_stop - s)
    n = int(dur * SR)
    if n <= 0: return
    reps = int(np.ceil(n / len(src))) + 1
    seg = np.tile(src, (reps, 1))[:n] if f.endswith('.ogg') else src[:n]
    g = np.ones(len(seg), np.float32)
    fi = min(len(seg), int(FADE * SR)); g[:fi] = np.linspace(0, 1, fi)
    fo = min(len(seg), int(FADE * SR)); g[len(seg) - fo:] *= np.linspace(1, 0, fo)
    put(seg * g[:, None], s, v)
for e in log:
    t = frame_t(e['frame']); a = e['action']; nm = e['name']; f = e.get('file') or ''
    if a in ('music', 'amb'):
        if nm in loops: continue
        if f.startswith('(synth)') or not f: continue
        loops[nm] = [t, f, max(0.05, e['volume'])]
    elif a in ('stop', 'musicStop'):
        if nm in loops: close_loop(nm, t)
        elif nm in shots and shots[nm]:
            s, ff_, v = shots[nm][-1]
            src = load(ff_); n = int((t - s) * SR)
            if 0 < n < len(src):    # 被掐掉的：把后面那一截减回去，并做 50 毫秒淡出
                i0 = int(s * SR); k = int(0.05 * SR)
                tail = src[n:].copy(); tail[:k] *= np.linspace(0, 1, min(k, len(tail)))[:, None] if len(tail) >= k else 1
                put(-tail * v, s + n / SR, 1.0)
    elif a == 'play':
        if f.startswith('(synth)'):
            x = syn(nm, e.get('strength', 1.0))
            if x is not None: put(x, t, max(0.15, e['volume']) * 0.6)
        elif f:
            v = e['volume']
            if v <= 0: continue
            put(load(f), t, v); shots.setdefault(nm, []).append((t, f, v))
for nm in list(loops): close_loop(nm, t_end + 1.0)
# 最后两秒淡出
k = int(2.0 * SR); e_ = int(t_end * SR); mix[max(0, e_ - k):e_] *= np.linspace(1, 0, min(k, e_))[:, None]; mix[e_:] = 0
pk = np.abs(mix).max(); rms = np.sqrt((mix ** 2).mean())
gain = min(0.89 / max(pk, 1e-6), 0.12 / max(rms, 1e-6))
mix = np.tanh(mix * gain * 1.1) / 1.1 * 0.97
if LEAD > 0: mix = np.concatenate([np.zeros((int(LEAD * SR), 2), np.float32), mix])
mix.astype(np.float32).tofile(OUT)
print('mixed', OUT, 'sec', len(mix) / SR, 'events', len(log), 'gain', round(gain, 2))
