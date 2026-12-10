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


ecrire("whoosh.wav", whoosh(), 0.8)
ecrire("swoosh.wav", whoosh(0.3, 800, 6000), 0.6)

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

# --- Musique de fond : électro douce et énergique, 118 BPM, La mineur (Am - F - C - G) ---
BPM = 118
temps = 60 / BPM
N = int(SR * DUREE_MUSIQUE)
L = np.zeros(N)
R = np.zeros(N)


def poser(sig, debut, gauche=1.0, droite=1.0):
    k = int(SR * debut)
    if k >= N:
        return
    fin = min(N, k + len(sig))
    L[k:fin] += sig[: fin - k] * gauche
    R[k:fin] += sig[: fin - k] * droite


tt = t(0.35)
kick = np.sin(2 * np.pi * np.cumsum(150 * np.exp(-tt * 28) + 48) / SR) * env(len(tt), 0.001, 0.12)
m = int(SR * 0.18)
clap = filtre(rng.standard_normal(m), (900, 5000)) * env(m, 0.001, 0.05)
m = int(SR * 0.05)
hat = filtre(rng.standard_normal(m), 7000, "high") * env(m, 0.0005, 0.015)

note = lambda midi: 440 * 2 ** ((midi - 69) / 12)
accords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]  # Am F C G
basses = [45, 41, 48, 43]
nb_temps = int(DUREE_MUSIQUE / temps) + 1
for b in range(nb_temps):
    debut = b * temps
    mesure = b // 4
    acc = accords[mesure % 4]
    intro = mesure < 1
    if not intro:
        poser(kick * 0.9, debut)
    if b % 2 == 1:
        poser(clap * (0.3 if intro else 0.45), debut, 0.9, 1.0)
    for h in range(2):
        poser(hat * (0.18 if h else 0.1), debut + h * temps / 2, 0.7, 1.0)
    # Basse en croches, coupée par le kick (effet « pompe »)
    for h in range(2):
        d = temps / 2
        tb = t(d)
        fb = note(basses[mesure % 4])
        s = (np.sin(2 * np.pi * fb * tb) + 0.3 * np.sign(np.sin(2 * np.pi * fb * tb))) * env(len(tb), 0.01, 0.12)
        poser(filtre(s, 600) * (0.35 if intro else 0.55), debut + h * d)
    # Arpège pincé en doubles croches
    for h in range(4):
        d = temps / 4
        tb = t(d * 1.5)
        fa = note(acc[(b * 4 + h) % 3] + 12)
        scie = 2 * ((fa * tb) % 1) - 1
        s = filtre(scie, 2200) * env(len(tb), 0.003, 0.09)
        cote = 0.6 + 0.4 * ((b * 4 + h) % 2)
        poser(s * 0.16, debut + h * d, cote, 1.6 - cote)
    # Nappe d'accord au début de chaque mesure
    if b % 4 == 0:
        tb = t(temps * 4)
        s = sum(np.sin(2 * np.pi * note(m_) * tb) + 0.5 * np.sin(2 * np.pi * note(m_) * 1.003 * tb) for m_ in acc)
        s = s * env(len(tb), 0.4, 2.5)
        poser(filtre(s, 1500) * 0.07, debut, 1.0, 0.85)

musique = np.stack([L, R], axis=1)
fondu = int(SR * 1.5)
musique[-fondu:] *= np.linspace(1, 0, fondu)[:, None]
musique[: int(SR * 0.3)] *= np.linspace(0, 1, int(SR * 0.3))[:, None]
ecrire("musique.wav", musique, 0.8)
print("Sons prêts dans", DEST)
