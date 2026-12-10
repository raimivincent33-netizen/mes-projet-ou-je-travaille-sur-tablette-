"""Voix off « Pub IA à 0 € » (TikTok 30 s) avec la voix Adam de la série Histoire des Prophètes
(VoxCPM2, clonage à partir de la référence voice-ref.wav créée par voice design, Apache-2.0).
Chaque phrase est générée, retranscrite par Whisper et régénérée si un mot est faux.
Usage : python voix-pubia.py DOSSIER_SORTIE DOSSIER_REF [indices...]
Écrit DOSSIER_SORTIE/voix-N.wav, rapport.json et src/pubia/minutage.ts (si lancé depuis mon-montage/)."""
import difflib, json, os, re, sys, time
import numpy as np, soundfile as sf

OUT, REFD = sys.argv[1], sys.argv[2]
ONLY = set(sys.argv[3:])
CFG = json.load(open(os.path.join(REFD, "voice.json"), encoding="utf-8"))
REF = os.path.join(REFD, "voice-ref.wav")
STYLE = CFG["style"] + ", upbeat energetic advertising delivery, confident and punchy"
SR = 48000
TRIES = int(os.environ.get("VO_TRIES", "5"))

# Texte attendu (pour vérifier) et variantes prononcées (orthographe qui aide le modèle)
LIGNES = [
    ("Tu veux faire des pubs pro avec l'IA, sans payer un seul abonnement ?",
     ["Tu veux faire des pubs pro avec l'I.A.… sans payer un seul abonnement ?", "Tu veux faire des pubs pro avec l'I A, sans payer un seul abonnement ?"]),
    ("Le problème : trop d'outils, trop d'abonnements, et tu ne sais pas par où commencer.",
     ["Le problème : trop d'outils, trop d'abonnements… et tu ne sais pas par où commencer."]),
    ("Pub IA à zéro euro, c'est le guide qui te prend par la main.",
     ["Pub. I. A. À zéro euro : c'est le guide qui te prend par la main.", "Pubbe, I, A, à zéro euro : c'est le guide qui te prend par la main.",
      "Pub, i, a, à zéro euro, c'est le guide qui te prend par la main."]),
    ("Des affiches, des vidéos pub : avec ChatGPT, Gemini, Canva ou Claude, en version gratuite.",
     ["Des affiches, des vidéos pub : avec Tchate G P T, Gémini, Canva ou Claude, en version gratuite.",
      "Des affiches. Des vidéos pub. Avec Tchate G P T, Gémini, Canva ou Claude, en version gratuite."]),
    ("Des prompts à copier, des exercices à tester, plus de soixante pages, étape par étape.",
     ["Des promptes à copier, des exercices à tester, plus de soixante pages, étape par étape.",
      "Des prommptes, à copier. Des exercices à tester. Plus de soixante pages, étape par étape.",
      "Des « prompts » à copier, des exercices à tester, plus de soixante pages, étape par étape."]),
    ("Quinze dollars au lieu de trente-cinq. Commente Chariow, ou clique sur le lien dans ma bio.",
     ["Quinze dollars au lieu de trente-cinq ! Commente « Chario », ou clique sur le lien dans ma bio.", "Quinze dollars au lieu de trente-cinq. Commente Chariow, ou clique sur le lien dans ma bio."]),
]


def mots(s):
    s = s.lower().replace("’", "'").replace("€", " euro ")
    s = s.replace("chat gpt", "chatgpt").replace("tchat gpt", "chatgpt").replace("chariot", "chariow").replace("chario ", "chariow ")
    s = re.sub(r"\bi\.?\s*a\b\.?", "ia", s)
    for n_, m_ in (("35", "trente cinq"), ("60", "soixante"), ("15", "quinze"), ("0", "zéro")):
        s = re.sub(rf"\b{n_}\b", m_, s)
    s = s.replace("trente-cinq", "trente cinq").replace("euros", "euro").replace(" lia ", " l ia ")
    w = re.findall(r"[\wàâäéèêëîïôöùûüç]+", s)
    out = []
    for x in w:
        if out and out[-1].startswith("chat") and x in ("gpt", "g", "p", "t"):
            out[-1] = "chatgpt"
            continue
        out.append(x)
    return out


def score(ref, hyp):
    a, b = mots(ref), mots(hyp)
    ch = difflib.SequenceMatcher(a="".join(a), b="".join(b), autojunk=False).ratio()
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    diffs = [f"{op}: {' '.join(a[i1:i2])!r} -> {' '.join(b[j1:j2])!r}" for op, i1, i2, j1, j2 in sm.get_opcodes() if op != "equal"]
    return ch, diffs


def couper(a, sr, seuil=0.01):
    idx = np.where(np.abs(a) > seuil)[0]
    return a if not len(idx) else a[max(0, idx[0] - int(0.03 * sr)): idx[-1] + int(0.08 * sr)]


def main():
    import torch, librosa
    from voxcpm import VoxCPM
    from faster_whisper import WhisperModel
    torch.set_num_threads(os.cpu_count())
    vox = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False)
    wh = WhisperModel("small", device="cpu", compute_type="int8")
    os.makedirs(OUT, exist_ok=True)
    rp = os.path.join(OUT, "rapport.json")
    rapport = json.load(open(rp, encoding="utf-8")) if os.path.exists(rp) else {}
    for i, (texte, variantes) in enumerate(LIGNES):
        if ONLY and str(i) not in ONLY:
            continue
        meilleur = None
        for essai in range(TRIES):
            dit = variantes[essai % len(variantes)]
            graine = 7 + essai * 101
            torch.manual_seed(graine)
            t0 = time.time()
            w = vox.generate(text=f"({STYLE})" + dit, reference_wav_path=REF, cfg_value=2.0, inference_timesteps=10)
            sr = vox.tts_model.sample_rate
            a = couper(np.asarray(w, dtype=np.float32), sr)
            seg, _ = wh.transcribe(librosa.resample(a, orig_sr=sr, target_sr=16000), language="fr", beam_size=5,
                                   initial_prompt="Pub IA à zéro euro. ChatGPT, Gemini, Canva, Claude. Des prompts. Commente Chariow.")
            hyp = " ".join(x.text.strip() for x in seg).strip()
            sc, diffs = score(texte, hyp)
            # Fluidité : plus longue pause à l'intérieur de la phrase (en ms)
            env = np.convolve(np.abs(a), np.ones(int(0.02 * sr)) / int(0.02 * sr), mode="same")
            silence = env < 0.012
            pause, cur = 0, 0
            for v in silence[int(0.1 * sr):-int(0.1 * sr)]:
                cur = cur + 1 if v else 0
                pause = max(pause, cur)
            pause_ms = int(pause / sr * 1000)
            if pause_ms > 450:
                diffs = diffs + [f"pause {pause_ms} ms"]
            print(f"[{i}] essai {essai + 1} ({time.time() - t0:.0f}s) score {sc:.3f} pause {pause_ms}ms « {hyp} » {diffs}", flush=True)
            if meilleur is None or (sc, -len(diffs)) > (meilleur["score"], -len(meilleur["diffs"])):
                meilleur = dict(score=sc, diffs=diffs, audio=a, sr=sr, hyp=hyp, dit=dit, graine=graine, pause=pause_ms)
            if not diffs or sc >= 0.985:
                break
        ancien = rapport.get(str(i))
        if ancien and ancien.get("texte") == texte and (ancien["score"], -len(ancien["diffs"])) >= (meilleur["score"], -len(meilleur["diffs"])):
            print(f"[{i}] ancienne prise conservée", flush=True)
            continue
        a = librosa.resample(meilleur["audio"], orig_sr=meilleur["sr"], target_sr=SR)
        sf.write(os.path.join(OUT, f"voix-{i}.wav"), a, SR, subtype="PCM_16")
        rapport[str(i)] = {"texte": texte, "dit": meilleur["dit"], "transcription": meilleur["hyp"], "score": round(meilleur["score"], 4),
                           "diffs": meilleur["diffs"], "duree": round(len(a) / SR, 3), "graine": meilleur["graine"]}
        json.dump(dict(sorted(rapport.items())), open(rp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
