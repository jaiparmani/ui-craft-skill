#!/usr/bin/env python3
"""Nocturne: renders the eight pieces offline. Needs numpy and ffmpeg (libmp3lame).
   python3 tools/synth.py [id ...]      writes assets/audio/<id>.mp3 and js/analysis.js
Everything is synthesised here: no samples, no third-party recordings."""
import json, os, re, subprocess, sys, tempfile, wave
import numpy as np

SR = 32000
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'assets', 'audio')
rng = np.random.default_rng(7)
TAU = 2 * np.pi
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

def hz(n):
    if not isinstance(n, str): return 440 * 2 ** ((n - 69) / 12)
    m = re.match(r'([A-G])([#b]?)(-?\d)', n)
    k = STEP[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)
    return 440 * 2 ** ((k - 69) / 12)

def T(d): return np.arange(int(d * SR)) / SR
def spec(x, gain):
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR); g = gain(f)
    return np.fft.irfft(X * (g if x.ndim == 1 else g[:, None]), len(x), axis=0)
def lp(x, fc, o=2): return spec(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * o)))
def hp(x, fc, o=2): return spec(x, lambda f: 1 - 1 / np.sqrt(1 + (f / fc) ** (2 * o)))
def bp(x, a, b): return hp(lp(x, b), a)
def fade(x, a=.004, r=.03):
    n, m = max(1, int(a * SR)), max(1, int(r * SR)); x = x.copy()
    x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5
    return x

class Mix:
    def __init__(s, secs):
        s.n = int(secs * SR); s.bus = {}
    def add(s, bus, t, x, g=1., pan=0.):
        b = s.bus.setdefault(bus, np.zeros((s.n, 2))); i = int(max(0, t) * SR)
        x = x[:max(0, s.n - i)]
        if not len(x): return
        a = (pan + 1) * np.pi / 4
        if x.ndim == 1: x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
        b[i:i + len(x)] += x * g

def room(x, secs=1.8, bright=4200, pre=.018):
    n = int(secs * SR); t = np.arange(n) / SR; r = np.random.default_rng(3)
    ir = r.standard_normal((n, 2)) * np.exp(-t * 6.9 / secs)[:, None]
    ir = hp(lp(ir, bright, 1), 180, 1); ir /= np.sqrt((ir ** 2).sum(0))
    ir = np.vstack([np.zeros((int(pre * SR), 2)), ir]); N = len(x) + len(ir)
    return np.fft.irfft(np.fft.rfft(x, N, axis=0) * np.fft.rfft(ir, N, axis=0), N, axis=0)[:len(x)]

def echo(x, time, fb=.5, tone=2400, n=7):
    out = np.zeros_like(x); d = int(time * SR); cur = x
    for k in range(1, n):
        cur = hp(lp(cur, tone, 1), 160, 1)[:, ::-1] * fb
        if k * d >= len(x): break
        out[k * d:] += cur[:len(x) - k * d]
    return out

def wow(x, depth=.0011, rate=.55):
    t = np.arange(len(x)) / SR
    p = np.arange(len(x)) + SR * depth * (np.sin(TAU * rate * t) + .35 * np.sin(TAU * 3.7 * t) * .3)
    return np.stack([np.interp(p, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)

# ---- instruments -------------------------------------------------------------------------
def rhodes(f, d, v=.7):
    t = T(d + .5); e = np.exp(-t * (1.1 + f / 900))
    i = (1.5 * v) * np.exp(-t * 3.2) + .18
    body = np.sin(TAU * f * t + i * np.sin(TAU * f * t))
    tine = np.sin(TAU * f * 7.02 * t) * np.exp(-t * 16) * .16 * v
    x = (body + .3 * np.sin(TAU * f * 1.0025 * t)) * e + tine
    x[int(d * SR):] *= np.exp(-T(.5)[:len(x) - int(d * SR)] * 9)
    trem = .22 * np.sin(TAU * 4.3 * t)
    x = fade(x) * v
    return np.stack([x * (1 + trem), x * (1 - trem)], 1) * .5

def felt(f, d, v=.6):
    t = T(min(d + .9, 7)); x = np.zeros_like(t); B = 4e-4
    for k in range(1, 11):
        fk = f * k * np.sqrt(1 + B * k * k)
        if fk > 9000: break
        a = np.exp(-(k - 1) * (.62 - .25 * v)) * (1 - .55 * (k % 7 == 0))
        dec = np.exp(-t * (.55 + .3 * k) * (f / 262) ** .45)
        slow = .75 * dec + .25 * np.exp(-t * .5 * (f / 262) ** .4)
        x += a * slow * (np.sin(TAU * fk * .9996 * t) + np.sin(TAU * fk * 1.0005 * t + .4)) * .5
    n = int(.05 * SR); thud = lp(rng.standard_normal(n), 700) * np.exp(-np.arange(n) / SR * 90)
    x[:n] += thud * .35 * v
    i = int(d * SR)
    if i < len(x): x[i:] *= np.exp(-np.arange(len(x) - i) / SR * 4.5)
    return fade(x, .006, .05) * v * .62

def upright(f, d, v=.8):
    t = T(d + .12); x = np.zeros_like(t); ph = TAU * f * (t - .0009 * np.exp(-t * 26))
    for k, a in enumerate([1, .62, .4, .2, .13, .07, .05], 1):
        x += a * np.sin(ph * k) * np.exp(-t * (1.1 + .95 * k))
    n = int(.03 * SR); x[:n] += bp(rng.standard_normal(n), 300, 1800) * np.exp(-np.arange(n) / SR * 140) * .5
    return fade(np.tanh(x * 1.1), .005, .11) * v * .7

def vibes(f, d, v=.6):
    t = T(d + 1.6)
    x = np.sin(TAU * f * t) * np.exp(-t * 1.5) + .28 * np.sin(TAU * 4 * f * t) * np.exp(-t * 5) + .07 * np.sin(TAU * 9.9 * f * t) * np.exp(-t * 16)
    return fade(x * (1 + .28 * np.sin(TAU * 5.1 * t)), .002, .4) * v * .5

def kalimba(f, d, v=.6):
    t = T(1.9)
    x = np.sin(TAU * f * t) * np.exp(-t * 3.1) + .22 * np.sin(TAU * 2.98 * f * t) * np.exp(-t * 9) + .13 * np.sin(TAU * 6.2 * f * t) * np.exp(-t * 26)
    n = int(.012 * SR); x[:n] += rng.standard_normal(n) * np.linspace(.22, 0, n)
    return fade(lp(x, 5200), .002, .3) * v * .55

def additive(f, d, cut, a=.4, r=.8, det=(0, 7, -6), odd=False, vib=0., maxk=22):
    """Detuned saw or hollow tone; cut(t) is a moving low-pass in hertz."""
    t = T(d + r); fc = cut(t); out = []
    for side in (-1, 1):
        x = np.zeros_like(t)
        for j, c in enumerate(det):
            g = f * 2 ** ((c * (1 + .25 * side)) / 1200); w = vib * np.minimum(1, t / .6) * np.sin(TAU * 5 * t) / 5
            for k in range(1, maxk, 2 if odd else 1):
                if g * k > 11000: break
                x += np.sin(k * TAU * (g * t + f * w) + j * 1.7 + k * side * .5) / k / (1 + (g * k / fc) ** 4) ** .5
        out.append(x / len(det))
    e = np.minimum(1, t / a); i = int(d * SR); e[i:] *= np.linspace(1, 0, len(e) - i) ** 1.8
    return np.stack(out, 1) * e[:, None] * .5

def pad(f, d, dark=700, move=250): return additive(f, d, lambda t: dark + move * np.sin(TAU * .09 * t + f), 1.1, 1.6)
def reed(f, d, v=.6):
    x = additive(f, d, lambda t: 1300 + 900 * v * np.minimum(1, t / .25), .07, .16, (0, 3), True, .012)
    b = bp(rng.standard_normal(len(x)), 900, 3600) * .018 * np.minimum(1, np.arange(len(x)) / SR / .05)
    b[-int(.16 * SR):] *= np.linspace(1, 0, int(.16 * SR)); return (x + b[:, None]) * v * 1.2
def bow(f, d, v=.6): return additive(f, d, lambda t: 1000 + 500 * np.minimum(1, t / 1.2), .5, .7, (0, 4, -4), False, .009) * v
def seq(f, d, c, v=.7, q=1.): return additive(f, d, lambda t: 180 + c * np.exp(-t * 9 * q), .004, .09, (0, 6), False, 0, 26) * v
def stab(notes, c, v=.7):
    return sum(additive(hz(n), .16, lambda t: 260 + c * np.exp(-t * 11), .006, .24, (0, 9, -9)) for n in notes) * v

def kick(v=1., f=47, l=.36):
    t = T(l); return fade(np.sin(TAU * (f * t + 3.1 * (1 - np.exp(-t * 34)) )) * np.exp(-t * 9), .002, .08) * v
def brush(v=.5, l=.22, lo=900, hi=5200):
    t = T(l); return fade(bp(rng.standard_normal(len(t)), lo, hi) * np.minimum(1, t / .012) * np.exp(-t * 17), .003, .05) * v
def rim(v=.5):
    t = T(.07); return fade((np.sin(TAU * 1720 * t) + .6 * np.sin(TAU * 830 * t)) * np.exp(-t * 85), .001, .02) * v * .6
def hat(v=.4, l=.06):
    t = T(l); return fade(hp(rng.standard_normal(len(t)), 7000) * np.exp(-t * 3.6 / l), .001, .01) * v
def ride(v=.4):
    t = T(.9); x = sum(np.sin(TAU * f * t + i) for i, f in enumerate([3110, 4270, 5230, 6120, 7410, 8890])) / 6
    return fade((x * .5 + hp(rng.standard_normal(len(t)), 6000) * .35) * (np.exp(-t * 5) * .5 + np.exp(-t * 40)), .001, .2) * v * .5
def wash(d, lo, hi, rate=.12, ph=0.):
    x = bp(rng.standard_normal(int(d * SR)), lo, hi); t = np.arange(len(x)) / SR
    return fade(x * (.55 + .45 * np.sin(TAU * rate * t + ph)), 2.5, 3)
def crackle(d, dens=5):
    x = np.zeros(int(d * SR)); k = rng.integers(0, len(x), int(d * dens)); x[k] = rng.standard_normal(len(k)) * rng.random(len(k)) ** 3
    return bp(x, 700, 6500) * 1.6

def line(s):
    """'E4:1 r:.5 G4:.5' -> [(beat, note, length)]"""
    b, out = 0., []
    for w in s.split():
        n, l = w.split(':'); l = float(l)
        if n != 'r': out.append((b, n, l))
        b += l
    return out
def hum(a=.008): return rng.normal(0, a)

# ---- pieces: each returns (mix, end seconds, sections [(seconds, name)], master options) -----------
def platform_lights():
    b = 60 / 78; bar = 4 * b; bars = 19; m = Mix(bars * bar + 3.4); sw = lambda x: (int(x) + (.62 if x % 1 else 0)) * b
    ch = [('E2', 'G3 B3 D4 F#4'), ('A1', 'G3 B3 C#4 F#4'), ('D2', 'F#3 A3 C#4 E4'), ('B1', 'F#3 A3 C#4 D4'),
          ('G1', 'F#3 B3 D4 A4'), ('F#1', 'E3 A3 B3 D4'), ('E2', 'G3 B3 D4 F#4'), ('A1', 'G3 C#4 E4 B4')]
    theme = ['F#5:1.5 E5:.5 D5:1 B4:1', 'C#5:2.5 r:.5 A4:.5 B4:.5', 'C#5:1 E5:1.5 A4:1.5', 'D5:3 r:1',
             'B4:.5 D5:.5 F#5:1 A5:1.5 F#5:.5', 'E5:1 D5:1 B4:2', 'D5:.5 E5:.5 F#5:1 E5:.5 D5:.5 B4:1', 'C#5:3 r:1']
    for i in range(bars):
        t0 = i * bar; last = i == bars - 1
        root, v = (ch[2] if last else ch[i % 8]); v = v.split()
        if last:
            for j, n in enumerate(['D2'] + v + ['A4']): m.add('keys', t0 + j * .07, rhodes(hz(n), 4.5, .5), .5)
            continue
        hits = [(0, 1.9, .62), (2.5, .5, .42), (3, .9, .5)] if i % 2 else [(0, 3.2, .62), (3.5, .45, .38)]
        for bt, l, vel in hits:
            for j, n in enumerate(v): m.add('keys', t0 + sw(bt) + j * .011 + hum(.004), rhodes(hz(n), l * b, vel), .42)
        if i >= 2:
            f = hz(root); fifth = f * 1.5 if f < 60 else f * .75
            nx = hz(ch[(i + 1) % 8][0])
            for bt, g, l in [(0, f, 1.4), (1.5, f, .4), (2, fifth, 1.3), (3.5, nx * 2 ** (1 / 12), .45)]:
                m.add('bass', t0 + sw(bt) + .01, upright(g, l * b, .85), .62)
        if i >= 2 and i < 17:
            for bt in range(4): m.add('drum', t0 + sw(bt) + hum(.004), ride(.42 if bt % 2 else .3), .55, .35)
            for bt in (1.5, 3.5): m.add('drum', t0 + sw(bt) + hum(.004), ride(.2), .5, .35)
            for bt in (1, 3): m.add('drum', t0 + sw(bt) + hum(.004), brush(.55), .5, -.12)
            m.add('drum', t0, kick(.55), .62); m.add('drum', t0 + sw(2.5), kick(.32), .6)
        if 4 <= i < 9 or 13 <= i < 17:
            k = (i - 4) % 8 if i < 9 else i - 13
            for bt, n, l in line(theme[k]): m.add('lead', t0 + sw(bt) + hum(), vibes(hz(n), l * b, .62), .62, -.25)
        if 9 <= i < 13:
            solo = ['r:.5 A5:.5 F#5:.5 E5:.5 D5:1 r:1', 'E5:.5 F#5:.5 D5:.5 B4:.5 A4:2', 'r:1 B4:.5 D5:.5 E5:.5 F#5:.5 A5:1', 'B5:1.5 A5:.5 F#5:1 E5:1'][i - 9]
            for bt, n, l in line(solo): m.add('solo', t0 + sw(bt) + hum(), rhodes(hz(n), l * b * 1.1, .85), .52)
    m.add('air', 0, crackle(m.n / SR), .35); m.add('air', 0, wash(m.n / SR, 200, 900, .05), .012)
    return m, [(0, 'Keys alone'), (2 * bar, 'Bass and brushes'), (4 * bar, 'Vibraphone theme'), (9 * bar, 'Keys solo'), (13 * bar, 'Theme again'), (17 * bar, 'Last chord')], dict(rev=.2, wow=True)

def depot_cat():
    b = 60 / 100; bar = 4 * b; bars = 24; m = Mix(bars * bar + 2.2); sw = lambda x: (int(x * 2) / 2 + (.07 if (x * 4) % 2 else 0) + (x * 4 % 2) / 4) * b
    prog = ['C', 'C', 'F', 'C', 'Ab', 'G', 'C', 'C']
    R = {'C': 'C2', 'F': 'F1', 'Ab': 'G#1', 'G': 'G1'}
    V = {'C': 'D#4 G4 A#4', 'F': 'D#4 G4 A4', 'Ab': 'D#4 F#4 C5', 'G': 'D#4 F4 B4'}
    riff = [(0, 0, .7), (.75, 0, .2), (1.5, 7, .4), (2, 10, .45), (2.75, 12, .2), (3, 10, .4), (3.5, 7, .4)]
    call = ['G5:.5 F5:.25 D#5:.75 C5:1 r:1.5', 'r:.5 D#5:.5 F5:.5 F#5:.25 G5:.75 r:1.5', 'A5:.75 G5:.25 F5:.5 D#5:1 r:1.5', 'C5:.5 D#5:.5 C5:.5 A#4:1 r:1.5',
            'F#5:.75 D#5:.25 C5:1 r:.5 D#5:.5 r:1', 'F5:.5 D5:.5 B4:.5 G4:1 r:1.5', 'r:.5 C5:.25 D#5:.25 G5:1 F5:.5 D#5:.5 r:1', 'C5:1.5 r:2.5']
    for i in range(bars):
        t0 = i * bar; c = prog[i % 8]; f = hz(R[c]); brk = 14 <= i < 16; end = i == bars - 1
        if end:
            m.add('bass', t0, upright(hz('C2'), 1.2, .9), .75)
            for n in 'C4 D#4 G4 A#4 D5'.split(): m.add('org', t0, additive(hz(n), .22, lambda t: 1800 + 0 * t, .006, .2, (0,), True), .24)
            m.add('drum', t0, kick(.8), .7); continue
        for bt, s, l in riff:
            m.add('bass', t0 + sw(bt) + hum(.003), upright(f * 2 ** (s / 12), l * b, .9 if bt == 0 else .72), .68)
        if not brk and i >= 2:
            for bt in (0, 2.5): m.add('drum', t0 + sw(bt), kick(.8 if bt == 0 else .6), .72)
            for bt in (1, 3): m.add('drum', t0 + sw(bt), brush(.8, .2, 700, 6000), .62); m.add('drum', t0 + sw(bt), rim(.35), .4)
            for q in range(8): m.add('drum', t0 + sw(q / 2) + hum(.002), hat(.34 if q % 2 else .22), .42, .3)
        if brk:
            for q in (0, 1, 1.5, 3): m.add('drum', t0 + sw(q), rim(.7), .5, -.3)
        if i >= 4 and not brk:
            for bt in (.5, 1.75, 3.25) if i % 2 else (.5, 2.25):
                for n in V[c].split():
                    m.add('org', t0 + sw(bt), additive(hz(n), .13, lambda t: 1500 + 0 * t, .006, .07, (0, 4), True), .2, .25)
        if 6 <= i < 14 or i >= 18:
            src = call[(i - 6) % 8] if i < 14 else call[(i - 18) % 8]
            for bt, n, l in line(src): m.add('lead', t0 + sw(bt) + hum(.005), reed(hz(n) / 2, l * b * .92, .75), .5, -.2)
            if i >= 18:
                for bt, n, l in line(src): m.add('lead2', t0 + sw(bt) + hum(.008), rhodes(hz(n), l * b, .6), .34)
    m.add('air', 0, crackle(m.n / SR, 4), .3)
    return m, [(0, 'Bass riff'), (4 * bar, 'Organ joins'), (6 * bar, 'Clarinet tune'), (14 * bar, 'Break'), (18 * bar, 'Tune, doubled'), (23 * bar, 'Stop')], dict(rev=.13, wow=True)

def terminus():
    b = 60 / 69; bar = 3 * b; bars = 21; m = Mix(bars * bar + 4)
    ch = [('A#1', 'D3 F3 A3 C4'), ('G1', 'D3 F3 A#3 C4'), ('D#2', 'G3 A#3 D4 F4'), ('F1', 'D#3 G3 A3 D4'), ('D2', 'F3 A3 C4 E4'), ('G1', 'F3 B3 D4 G#4'), ('C2', 'D#3 G3 A#3 D4'), ('F1', 'D#3 A3 C4 G4')]
    mel = ['F5:1.5 D5:.5 C5:1', 'A#4:2 C5:1', 'D5:1 G5:1.5 F5:.5', 'D#5:1 D5:.5 C5:1.5', 'E5:1 C5:.5 A4:1.5', 'B4:1 D5:1 F5:1', 'D#5:1.5 D5:.5 G4:1', 'A4:2.5 r:.5']
    for i in range(bars):
        t0 = i * bar; root, v = ch[0] if i >= 19 else ch[i % 8]; v = v.split()
        if i == bars - 1: 
            continue
        for j, n in enumerate(v): m.add('pad', t0, pad(hz(n), bar * (2 if i == 19 else 1), 620), .15)
        for j, n in enumerate([v[0], v[2], v[3], v[1], v[3], v[2]] if i < 19 else v): m.add('keys', t0 + j * b / 2 + hum(.006), rhodes(hz(n), b * 1.6, .46 + .1 * (j == 0)), .4)
        if i >= 2: m.add('bass', t0 + .01, upright(hz(root) * (1 if hz(root) > 45 else 2), b * 2.3, .8), .6); 
        if 2 <= i < 19: m.add('bass', t0 + 2.5 * b, upright(hz(root) * 1.5, b * .5, .5), .5)
        if 6 <= i < 18:
            m.add('drum', t0 + b, brush(.4, .34, 1200, 6000), .42); m.add('drum', t0 + 2 * b, brush(.5, .3, 1200, 6000), .42); m.add('drum', t0, kick(.4), .55)
        if 3 <= i < 11:
            for bt, n, l in line(mel[(i - 3) % 8] if False else mel[i % 8]): m.add('lead', t0 + bt * b + hum(), reed(hz(n) / 2, l * b * .97, .62), .5, .15)
        if 11 <= i < 14:
            for bt, n, l in line(mel[i % 8]): m.add('vib', t0 + bt * b, vibes(hz(n), l * b, .5), .55, -.3)
        if 14 <= i < 20:
            for bt, n, l in line(mel[i % 8] if i < 19 else 'A#4:3'):
                m.add('lead', t0 + bt * b + hum(), reed(hz(n) / 2, l * b * .97, .7), .5, .15)
                m.add('vib', t0 + bt * b, vibes(hz(n) , l * b, .4), .42, -.3)
    m.add('air', 0, crackle(m.n / SR, 4), .3)
    return m, [(0, 'Empty carriage'), (3 * bar, 'Clarinet'), (11 * bar, 'Vibraphone answers'), (14 * bar, 'Together'), (19 * bar, 'Doors close')], dict(rev=.3, wow=True)

def paper_wings():
    b = 60 / 116; bar = 3 * b; bars = 36; m = Mix(bars * bar + 3.5)
    A = [('A2', 'E3 A3 C4'), ('F2', 'F3 A3 C4'), ('C2', 'E3 G3 C4'), ('G2', 'D3 G3 B3'), ('A2', 'E3 A3 C4'), ('D2', 'F3 A3 D4'), ('E2', 'E3 G#3 D4'), ('A2', 'E3 A3 C4')]
    B = [('F2', 'F3 A3 E4'), ('G2', 'F3 G3 D4'), ('E2', 'E3 G3 D4'), ('A2', 'E3 G3 C4'), ('D2', 'F3 A3 C4'), ('B1', 'F3 A3 D4'), ('E2', 'E3 B3 D4'), ('E2', 'E3 G#3 D4')]
    a = ['E5:2 C5:1', 'A4:2 B4:1', 'C5:1 D5:1 E5:1', 'D5:3', 'C5:2 E5:1', 'F5:1.5 E5:.5 D5:1', 'B4:1 C5:1 D5:1', 'C5:3']
    bb = ['A5:1.5 G5:.5 E5:1', 'F5:1 D5:1 B4:1', 'G5:1.5 F5:.5 D5:1', 'E5:3', 'F5:1 E5:1 D5:1', 'D5:1.5 C5:.5 A4:1', 'B4:2 E5:1', 'D5:1 B4:1 G#4:1']
    seq_ = [(A, None)] * 1
    for i in range(bars):
        rub = 1; t0 = i * bar
        if i < 4: C, M, k = A, None, i
        elif i < 12: C, M, k = A, a, i - 4
        elif i < 20: C, M, k = B, bb, i - 12
        elif i < 28: C, M, k = A, a, i - 20
        else: C, M, k = A, a, i - 28
        root, v = C[k % 8]
        if i == bars - 1:
            for j, n in enumerate('A1 E3 A3 C4 E4 A4'.split()): m.add('pno', t0 + j * .09, felt(hz(n), 4, .45), .6, -.1)
            continue
        m.add('pno', t0 + hum(.006), felt(hz(root), bar * 1.1, .6), .72, -.25)
        for q in (1, 2):
            for j, n in enumerate(v.split()): m.add('pno', t0 + q * b + j * .008 + hum(.007), felt(hz(n), b * .95, .36), .5, -.05)
        if M:
            for bt, n, l in line(M[k % 8]):
                m.add('pno', t0 + bt * b + hum(.01), felt(hz(n), l * b * 1.2, .72), .72, .2)
                if 20 <= i < 28: m.add('pno', t0 + bt * b + .012, felt(hz(n) * 2, l * b, .4), .5, .3)
        if 12 <= i < 28 and i % 2 == 0:
            for n in (v.split()[0], v.split()[2]): m.add('bow', t0, bow(hz(n), bar * 2 * .94, .5), .17, .3)
    m.add('air', 0, wash(m.n / SR, 300, 2500, .07), .009)
    return m, [(0, 'Left hand'), (4 * bar, 'First waltz'), (12 * bar, 'Second waltz, with strings'), (20 * bar, 'First, in octaves'), (28 * bar, 'Once more, alone')], dict(rev=.24, wow=False)

def lampshade():
    b = 60 / 132; bar = 5 * b; bars = 25; m = Mix(bars * bar + 3)
    ch = [('D3', 'D4 F#4 A4 C#5 E5'), ('B2', 'D4 F#4 A4 B4 E5'), ('G2', 'D4 G4 A4 B4 F#5'), ('A2', 'C#4 E4 A4 B4 E5')]
    pat = [0, 2, 4, 1, 3, 2, 4, 3, 1, 2]; pat2 = [4, 3, 1, 4, 2, 3, 0, 4, 1, 3]
    tune = ['F#5:2 E5:1 D5:2', 'B4:3 D5:2', 'A5:1.5 G5:.5 F#5:1 D5:2', 'E5:4 r:1']
    for i in range(bars):
        t0 = i * bar; root, v = ch[(i // 2) % 4 if i < 16 else i % 4]; v = v.split()
        if i == bars - 1:
            for j, n in enumerate('D3 A3 D4 F#4 A4 E5'.split()): m.add('kal', t0 + j * .11, kalimba(hz(n), 1, .6), .7, (j % 3 - 1) * .5)
            break
        for q in range(10):
            if 12 <= i < 16 and q % 2: continue
            p = (pat if i % 2 == 0 else pat2)[q]
            m.add('kal', t0 + q * b / 2 + hum(.006), kalimba(hz(v[p]), 1, .72 if q in (0, 6) else .46), .62, -.5 if q % 2 else .4)
        if i >= 4:
            m.add('kal', t0, kalimba(hz(root), 1, .85), .75); m.add('kal', t0 + 3 * b, kalimba(hz(root) * 1.5, 1, .55), .6)
        if i >= 8 and (i % 2 == 0 or i >= 16):
            m.add('bow', t0, bow(hz(root) , bar * (2 if i < 16 else 1) * .95, .7), .24, -.15)
            m.add('bow', t0, bow(hz(v[1]) / 2, bar * (2 if i < 16 else 1) * .95, .5), .17, .25)
        if 12 <= i < 24:
            for bt, n, l in line(tune[i % 4]): m.add('mel', t0 + bt * b + hum(.006), felt(hz(n), l * b * 1.3, .62), .66, .05)
        if 16 <= i < 24:
            for q in (0, 3): m.add('drum', t0 + q * b, kick(.45, 52), .55)
            for q in (1, 2, 4): m.add('drum', t0 + q * b, brush(.26, .1, 2500, 8000), .4, .2)
    return m, [(0, 'Thumb piano in five'), (4 * bar, 'Low notes'), (8 * bar, 'Cello'), (12 * bar, 'Piano tune'), (16 * bar, 'Everyone'), (24 * bar, 'Wind down')], dict(rev=.24, wow=False)

def window():
    b = 60 / 63; bar = 4 * b; bars = 15; m = Mix(bars * bar + 4.5)
    L = ['C#2 G#2 F3 G#3 C4 G#3', 'A#1 F2 C#3 F3 G#3 F3', 'F#1 C#2 A#2 C#3 F3 C#3', 'G#1 D#2 C3 F#3 A#3 F#3', 'C#2 G#2 F3 G#3 C#4 G#3', 'F2 C3 G#3 C4 D#4 C4', 'F#1 C#2 A#2 F3 G#3 F3', 'G#1 F#2 C3 D#3 A3 F#3']
    M = ['F5:2.5 D#5:.5 C#5:.5 C5:.5', 'C#5:1.5 G#4:2.5', 'A#4:1 C#5:1 F5:1.5 G#5:.5', 'F#5:1 D#5:3', 'G#5:2 F5:.5 D#5:.5 C#5:1', 'C5:1.5 D#5:.5 G#4:2', 'A#4:.5 C5:.5 C#5:1 F5:1 A#5:1', 'G#5:1 F#5:1 D#5:1 C5:1']
    for i in range(bars):
        t0 = i * bar + (.25 if i >= 14 else 0); k = i % 8
        if i == 14:
            for j, n in enumerate('C#2 G#2 F3 C4 F4 D#5 G#5'.split()): m.add('pno', t0 + j * .16, felt(hz(n), 5, .42), .62, j * .08 - .2)
            break
        for r in range(2):
            for j, n in enumerate(L[k].split()):
                if r and j == 0: continue
                m.add('pno', t0 + (r * 2 + j / 3) * b + hum(.01), felt(hz(n), b * (2 if j == 0 else 1.1), .5 if j == 0 else .3), .62, -.3 + j * .06)
        if i >= 2:
            j = (i - 2) % 8 if i < 10 else (i - 10)
            j = k
            for bt, n, l in line(M[j]):
                m.add('pno', t0 + bt * b + .02 + hum(.012), felt(hz(n), l * b * 1.25, .78), .78, .2)
                if i >= 10 and l >= 1: m.add('pno', t0 + bt * b + .03, felt(hz(n) / 2, l * b, .42), .5, .1)
        if 6 <= i < 14:
            for n in (L[k].split()[2], L[k].split()[4]): m.add('bow', t0, bow(hz(n), bar * .97, .42), .13, .3)
    m.add('air', 0, wash(m.n / SR, 500, 5000, .11), .011)
    return m, [(0, 'Rain, left hand'), (2 * bar, 'Melody'), (6 * bar, 'Strings under'), (10 * bar, 'Melody, doubled'), (14 * bar + .25, 'Last chord')], dict(rev=.3, wow=False)

def fog_signals():
    b = 60 / 114; bar = 4 * b; bars = 29; m = Mix(bars * bar + 4)
    X = ['F3 G#3 C4 D#4', 'F3 G#3 C4 D#4', 'C#3 F3 G#3 C4', 'D#3 G3 A#3 D4']; R = ['F1', 'F1', 'C#2', 'D#2']
    for i in range(bars):
        t0 = i * bar; k = (i // 2) % 4; e = min(1, i / 14); out = i >= 25; brk = 16 <= i < 19
        op = 700 + 1900 * e if not brk else 900 + 1300 * (i - 16)
        if i < 28:
            for bt in ((.5, 2.75) if i % 2 == 0 else (.5,)): m.add('stab', t0 + bt * b, stab(X[k].split(), op), .3)
        if 4 <= i < 25 and not brk:
            for q in range(4): m.add('kick', t0 + q * b, kick(.95, 45, .34), .82)
        if 4 <= i < 27 and not brk:
            f = hz(R[k]); 
            for bt, l, s in [(.5, .4, 1), (1.5, .4, 1), (2.25, .2, 1.5), (3.5, .4, 1)]:
                t = T(l * b + .06); m.add('sub', t0 + bt * b, fade(np.tanh(1.5 * np.sin(TAU * f * s * t)) + .12 * np.sin(TAU * f * s * 2 * t), .012, .06), .32)
        if 8 <= i < 25:
            for q in range(4): m.add('hat', t0 + (q + .5) * b, hat(.4, .09), .4, .15)
            if i >= 12:
                for q in range(16): m.add('hat', t0 + q * b / 4, hat(.16 + .1 * (q % 3 == 0), .035), .4, -.35)
                m.add('hat', t0 + b, brush(.55, .14, 1100, 5000), .4); m.add('hat', t0 + 3 * b, brush(.55, .14, 1100, 5000), .4)
        if i % 4 == 0 and i < 28:   # two horns answering across the water
            m.add('horn', t0, additive(hz('F2'), 2.2, lambda t: 420 + 0 * t, .5, 1.2), .36, -.55); m.add('horn', t0 + 2 * bar, additive(hz('C3'), 1.4, lambda t: 420 + 0 * t, .4, 1.4), .22, .6)
        if 19 <= i < 27:
            for bt, n, l in line(['C5:2 D#5:2', 'G#4:3 r:1', 'C5:1.5 A#4:.5 G#4:2', 'G4:3 r:1'][i % 4]): m.add('lead', t0 + bt * b, additive(hz(n), l * b, lambda t: 1500 + 0 * t, .12, .5, (0, 5), True, .01), .2, .1)
    m.add('air', 0, wash(m.n / SR, 250, 1600, .09), .05, -.4); m.add('air', 0, wash(m.n / SR, 400, 2600, .07, 2), .035, .5)
    return m, [(0, 'Horns and chords'), (4 * bar, 'Kick and sub'), (8 * bar, 'Hats'), (16 * bar, 'Fog closes in'), (19 * bar, 'Lead'), (25 * bar, 'Ebb')], dict(rev=.24, wow=False, dly=dict(stab=(.75 * b, .62), horn=(1.5 * b, .4), lead=(.75 * b, .4)), duck=(b, 4 * bar, 25 * bar, 16 * bar, 19 * bar))

def nine_fathoms():
    b = 60 / 106; bar = 4 * b; bars = 27; m = Mix(bars * bar + 4)
    ch = [('D2', [0, 7, 12, 15, 19, 12, 22, 15]), ('A#1', [0, 7, 12, 16, 19, 12, 23, 16]), ('F2', [0, 7, 12, 16, 14, 12, 19, 16]), ('C2', [0, 7, 12, 16, 19, 14, 24, 16])]
    P = ['D3 A3 C4 F4', 'D3 A#3 C4 F4', 'C3 A3 C4 G4', 'C3 G3 D4 E4']
    mel = ['A5:3 G5:1', 'F5:2 D5:2', 'E5:1.5 F5:.5 C5:2', 'D5:1 E5:3', 'A5:1 C6:2 A#5:1', 'A5:1.5 G5:.5 F5:2', 'G5:1 A5:1 F5:1 C5:1', 'E5:4']
    for i in range(bars):
        t0 = i * bar; k = (i // 2) % 4 if i < 24 else 0; f = hz(ch[k][0]); s = ch[k][1]
        w = .5 - .5 * np.cos(TAU * min(i, 24) / 16)
        if i < 25:
            for q in range(16):
                if i >= 24 and q % 2: continue
                n = f * 2 * 2 ** (s[(q * (3 if i % 2 else 1)) % 8] / 12)
                m.add('seq', t0 + q * b / 4, seq(n, b * .2, 500 + 2900 * w + 500 * (q % 4 == 0), .8 if q % 4 == 0 else .55), .42, -.35 if q % 2 else .3)
        if i % 2 == 0:
            for n in P[k].split(): m.add('pad', t0, pad(hz(n), 2 * bar, 500 + 600 * w, 200), .17)
        if i >= 4 and i < 25:
            for q in (0, 1.5, 2.5): m.add('bass', t0 + q * b, seq(f, b * .8, 700, .9, .4), .5)
        if 8 <= i < 24 and not 16 <= i < 18:
            for q in (0, 2): m.add('drum', t0 + q * b, kick(.8, 46), .68)
            for q in (1, 3): m.add('drum', t0 + q * b, brush(.75, .24, 900, 6500), .42)
            for q in range(8): m.add('drum', t0 + q * b / 2, hat(.3 if q % 2 else .18, .05), .36, .25)
        if 10 <= i < 16 or 18 <= i < 24:
            for bt, n, l in line(mel[(i - 10) % 8 if i < 16 else (i - 16) % 8]): m.add('lead', t0 + bt * b, additive(hz(n) / 2, l * b * .96, lambda t: 1700 + 0 * t, .05, .3, (0, 6), True, .014), .3, .1)
    m.add('air', 0, wash(m.n / SR, 200, 1400, .08), .03)
    return m, [(0, 'Sequence'), (4 * bar, 'Bass'), (8 * bar, 'Drums'), (10 * bar, 'Lead'), (16 * bar, 'Dive'), (18 * bar, 'Lead returns'), (24 * bar, 'Surface')], dict(rev=.22, wow=False, dly=dict(seq=(.75 * b, .38), lead=(1.5 * b, .42)))

PIECES = {'platform-lights': platform_lights, 'depot-cat': depot_cat, 'terminus': terminus, 'paper-wings': paper_wings,
          'lampshade': lampshade, 'window-3am': window, 'fog-signals': fog_signals, 'nine-fathoms': nine_fathoms}

def render(id):
    m, sections, o = PIECES[id]()
    if 'duck' in o:    # side-chain: everything but the kick breathes with it
        b, a, z, x, y = o['duck']; t = np.arange(m.n) / SR
        on = (t >= a) & (t < z) & ~((t >= x) & (t < y)); g = 1 - .5 * np.exp(-(t % b) * 9) * on
        for k in ('stab', 'horn', 'sub', 'lead', 'air'):
            if k in m.bus: m.bus[k] = m.bus[k] * g[:, None]
    for k, (t, fb) in o.get('dly', {}).items(): m.bus[k] = m.bus[k] + echo(m.bus[k], t, fb) * .8
    dry = sum(m.bus.values()); send = sum(v * (.25 if k in ('bass', 'kick', 'sub') else 1) for k, v in m.bus.items())
    x = dry + room(send) * o['rev'] * 1.6
    if o['wow']: x = lp(wow(x), 9000, 1)
    x = hp(x, 28, 2); x -= x.mean(0)
    act = np.sqrt((x ** 2).mean(1)); x *= .125 / np.sqrt((act[act > act.max() * .02] ** 2).mean())
    x = np.tanh(x * 1.15) / 1.15; pk = np.abs(x).max(); x *= min(1, .89 / pk)
    n = int(.6 * SR); x[-n:] *= np.linspace(1, 0, n)[:, None] ** 2
    dur = len(x) / SR
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, 'a.wav')
        with wave.open(w, 'wb') as f:
            f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype('<i2').tobytes())
        mp3 = os.path.join(OUT, id + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-c:a', 'libmp3lame', '-b:a', '64k', '-joint_stereo', '1', '-compression_level', '0', '-map_metadata', '-1', mp3], check=True)
    # Loudness every half second, 0-99: this is what the dial prints as its scale.
    h = SR // 4; r = np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x), h)]); r = np.clip(20 * np.log10(r / r.max() + 1e-6) / 34 + 1, 0, 1)
    print(f'{id}: {dur:.1f}s {os.path.getsize(mp3) // 1024}KB peak {pk:.2f}')
    return dict(dur=round(dur, 2), bytes=os.path.getsize(mp3), sections=[[round(a, 2), n] for a, n in sections], loud=[int(v * 99) for v in r])

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); js = os.path.join(HERE, '..', 'js', 'analysis.js'); data = {}
    if os.path.exists(js): data = json.loads(open(js).read().split('=', 1)[1].rstrip().rstrip(';'))
    for id in sys.argv[1:] or PIECES: data[id] = render(id)
    data = {k: data[k] for k in PIECES if k in data}
    open(js, 'w').write('// Written by tools/synth.py: measured from the rendered audio.\nexport const ANALYSIS = ' + json.dumps(data, separators=(',', ':')) + ';\n')
