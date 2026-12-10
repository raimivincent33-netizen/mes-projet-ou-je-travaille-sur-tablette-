"""Fabrique les bruitages et une musique de fond par calcul (libres de droits, aucun fichier externe).
Usage : python3 scripts/sons.py public/sons [duree_musique_en_secondes]
"""
import sys, os
import numpy as np
from scipy.signal import butter, lfilter
from scipy.io import wavfile

SR = 44100
DEST = sys.argv[1] if len(sys.argv) > 1 else "public/sons"
DUREE_MUSIQUE = float(sys.argv[2]) if len(sys.argv) > 2 else 32.0
os.makedirs(DEST, exist_ok=True)
rng = np.random.default_rng(7)


def t(d):
    return np.arange(int(SR * d)) / SR


def filtre(x, f, kind="low", ordre=2):
    if isinstance(f, (list, tuple)):
        b, a = butter(ordre, [f[0] / (SR / 2), f[1] / (SR / 2)], btype="band")
    else:
        b, a = butter(ordre, f / (SR / 2), btype=kind)
    return lfilter(b, a, x)


def env(n, attaque, chute):
    e = np.ones(n)
    na = max(1, int(SR * attaque))
    e[:na] = np.linspace(0, 1, na)
    e[na:] = np.exp(-np.arange(n - na) / (SR * chute))
    return e


def ecrire(nom, x, gain=0.9):
    x = np.asarray(x, dtype=np.float64)
    x = x / (np.max(np.abs(x)) + 1e-9) * gain
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    wavfile.write(os.path.join(DEST, nom), SR, (x * 32767).astype(np.int16))


# --- Bruitages ---
def whoosh(d=0.55, f0=400, f1=4000):
    n = int(SR * d)
    bruit = rng.standard_normal(n)
    sortie = np.zeros(n)
    blocs = 40
    for k in range(blocs):
        a, b = k * n // blocs, (k + 1) * n // blocs
        fc = f0 * (f1 / f0) ** (k / blocs)
        sortie[a:b] = filtre(bruit, (fc * 0.6, min(fc * 1.6, 20000)), ordre=2)[a:b]
    forme = np.sin(np.linspace(0, np.pi, n)) ** 2
    return sortie * forme


ecrire("whoosh.wav", filtre(whoosh(0.45, 300, 2500), 3000), 0.5)  # doux et discret
ecrire("swoosh.wav", filtre(whoosh(0.25, 500, 3500), 3500), 0.4)
tt = t(0.3)
coup = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-tt * 20) + 50) / SR) * env(len(tt), 0.001, 0.07)
ecrire("coup.wav", coup, 0.8)  # petit coup sourd (mot qui arrive)

tt = t(1.2)
ding = sum(np.sin(2 * np.pi * f * tt) * a for f, a in [(1318.5, 1), (2637, 0.35), (1975.5, 0.25)]) * env(len(tt), 0.002, 0.25)
ecrire("ding.wav", ding, 0.55)

n = int(SR * 0.35)
coup = np.zeros(n)
for debut in (0.0, 0.12):
    k = int(SR * debut)
    m = int(SR * 0.06)
    coup[k:k + m] += filtre(rng.standard_normal(m), 3500, "high") * env(m, 0.001, 0.012)
ecrire("ciseaux.wav", coup, 0.75)

tt = t(0.9)
freq = 120 * np.exp(-tt * 9) + 45
impact = np.sin(2 * np.pi * np.cumsum(freq) / SR) * env(len(tt), 0.001, 0.22)
impact += filtre(rng.standard_normal(len(tt)), 900) * env(len(tt), 0.001, 0.04) * 0.6
ecrire("impact.wav", impact, 0.95)

m = int(SR * 0.45)
page = filtre(rng.standard_normal(m), (1500, 7000)) * np.sin(np.linspace(0, np.pi, m)) ** 1.5
page *= 1 + 0.5 * np.sin(np.linspace(0, 40, m))
ecrire("page.wav", page, 0.6)

m = int(SR * 0.04)
tick = filtre(rng.standard_normal(m), 4000, "high") * env(m, 0.0005, 0.006)
ecrire("tick.wav", tick, 0.5)

m = int(SR * 0.06)
clic = filtre(rng.standard_normal(m), (2000, 6000)) * env(m, 0.0005, 0.01)
ecrire("clic.wav", clic, 0.45)

tt = t(0.25)
f_pop = 300 + 900 * np.exp(-tt * 30)
pop = np.sin(2 * np.pi * np.cumsum(f_pop) / SR) * env(len(tt), 0.001, 0.05)
ecrire("pop.wav", pop, 0.8)

tt = t(1.0)
tampon = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-tt * 6) + 40) / SR) * env(len(tt), 0.001, 0.3)
tampon += filtre(rng.standard_normal(len(tt)), 2500) * env(len(tt), 0.001, 0.08) * 0.8
ecrire("tampon.wav", tampon, 1.0)

# --- Musique de fond DYNAMIQUE : 128 BPM, La mineur (Am - F - C - G),
# grosse caisse qui frappe, basse qui pompe, accords « supersaw » sur les contretemps,
# montées (risers) avant chaque changement de scène et cymbale au « drop ».
# Repères des scènes (secondes) : 3e argument, ex. "0,4.4,10.1" (facultatif).
REPERES = [float(x) for x in sys.argv[3].split(",")] if len(sys.argv) > 3 and sys.argv[3] else []
BPM = 128
temps = 60 / BPM
N = int(SR * DUREE_MUSIQUE)
bus = np.zeros((N, 2))   # tout sauf la grosse caisse (passe dans le sidechain)
kick_bus = np.zeros((N, 2))
sidechain = np.ones(N)


def poser(dest, sig, debut, g=1.0, d=1.0):
    k = int(SR * debut)
    if k >= N or k + len(sig) <= 0:
        return
    if k < 0:
        sig = sig[-k:]
        k = 0
    fin = min(N, k + len(sig))
    dest[k:fin, 0] += sig[: fin - k] * g
    dest[k:fin, 1] += sig[: fin - k] * d


tt = t(0.4)
kick = np.sin(2 * np.pi * np.cumsum(190 * np.exp(-tt * 32) + 52) / SR) * env(len(tt), 0.0008, 0.16)
kick[: int(SR * 0.004)] += filtre(rng.standard_normal(int(SR * 0.004)), 3000, "high") * 0.6
m = int(SR * 0.22)
clap = sum(np.roll(filtre(rng.standard_normal(m), (1000, 6000)) * env(m, 0.001, 0.045), int(SR * dt)) for dt in (0, 0.008, 0.017))
clap += np.sin(2 * np.pi * 220 * t(0.22)) * env(m, 0.001, 0.03) * 0.5
m = int(SR * 0.04)
hat = filtre(rng.standard_normal(m), 8000, "high") * env(m, 0.0005, 0.012)
m = int(SR * 0.25)
ohat = filtre(rng.standard_normal(m), 7000, "high") * env(m, 0.001, 0.08)
m = int(SR * 2.5)
crash = filtre(rng.standard_normal(m), 5000, "high") * env(m, 0.001, 0.7)

note = lambda midi: 440 * 2 ** ((midi - 69) / 12)
accords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
basses = [33, 29, 36, 31]


def supersaw(freqs, d):
    tb = t(d)
    s = np.zeros(len(tb))
    for fr in freqs:
        for dt in (-0.012, -0.006, 0, 0.006, 0.012):
            s += 2 * ((fr * (1 + dt) * tb + rng.random()) % 1) - 1
    return s


# Temps « calmes » juste avant un drop (pas de grosse caisse pendant 2 temps)
def avant_drop(x):
    return any(0 < r - x <= 2 * temps + 1e-3 for r in REPERES if r > 0.5)


nb = int(DUREE_MUSIQUE / temps) + 1
for b in range(nb):
    x = b * temps
    mesure = b // 4
    acc = accords[mesure % 4]
    calme = avant_drop(x)
    if not calme:
        poser(kick_bus, kick, x)
        k0 = int(SR * x)
        dur = int(SR * temps * 0.75)
        if k0 < N:
            fin = min(N, k0 + dur)
            sidechain[k0:fin] = np.minimum(sidechain[k0:fin], 1 - 0.65 * np.exp(-np.arange(fin - k0) / (SR * 0.09)))
    if b % 2 == 1:
        poser(bus, clap * 0.55, x, 0.95, 1.0)
    for h in range(4):
        poser(bus, hat * (0.22 if h % 2 else 0.12), x + h * temps / 4, 0.75, 1.0)
    poser(bus, ohat * 0.16, x + temps / 2, 1.0, 0.8)
    # Basse sur le contretemps (house)
    tb = t(temps / 2)
    fb = note(basses[mesure % 4])
    sb = (np.sin(2 * np.pi * fb * tb) * 0.9 + 0.35 * (2 * ((2 * fb * tb) % 1) - 1)) * env(len(tb), 0.004, 0.14)
    poser(bus, filtre(sb, 900) * 0.75, x + temps / 2)
    # Accords supersaw courts sur les contretemps
    if b % 4 in (0, 1, 2, 3):
        st = supersaw([note(m_ + 12) for m_ in acc], temps * 0.35) * env(int(SR * temps * 0.35), 0.003, 0.06)
        poser(bus, filtre(st, 3800) * 0.05, x + temps / 2, 0.9, 1.1)
    # Arpège brillant en doubles croches
    for h in range(4):
        tb = t(temps / 4 * 1.4)
        fa = note(acc[(b * 4 + h) % 3] + 24)
        sc = 2 * ((fa * tb) % 1) - 1
        cote = 0.55 + 0.45 * ((b * 4 + h) % 2)
        poser(bus, filtre(sc, 5000) * env(len(tb), 0.002, 0.06) * 0.07, x + h * temps / 4, cote, 1.55 - cote)

# Montées avant chaque changement de scène + cymbale au drop
for r in REPERES:
    if r < 0.5:
        continue
    d = min(1.6, r)
    tb = t(d)
    bruit = rng.standard_normal(len(tb))
    rise = np.zeros(len(tb))
    blocs = 30
    for k in range(blocs):
        a_, b_ = k * len(tb) // blocs, (k + 1) * len(tb) // blocs
        fc = 400 * (9000 / 400) ** (k / blocs)
        rise[a_:b_] = filtre(bruit, (fc * 0.7, min(fc * 1.4, 20000)))[a_:b_]
    rise *= np.linspace(0, 1, len(tb)) ** 2
    rise += np.sin(2 * np.pi * np.cumsum(200 + 600 * (tb / d) ** 2) / SR) * (tb / d) ** 2 * 0.25
    poser(bus, rise * 0.22, r - d)
    poser(bus, crash * 0.3, r)
    poser(kick_bus, kick * 1.1, r)

musique = bus * sidechain[:, None] + kick_bus * 0.95
musique = np.tanh(musique * 1.4) / np.tanh(1.4)  # un peu de saturation : plus de punch
fondu = int(SR * 1.2)
musique[-fondu:] *= np.linspace(1, 0, fondu)[:, None]
ecrire("musique.wav", musique, 0.9)
print("Sons prêts dans", DEST)
