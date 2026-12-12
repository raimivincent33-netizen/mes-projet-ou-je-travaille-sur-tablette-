import os, sys, time, json
import numpy as np, soundfile as sf
from voxcpm import VoxCPM
OUT = sys.argv[1]
vox = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False)
V = [
 ("1-presentatrice-tele-africaine",
  "A confident West African woman TV news anchor in her thirties, speaking French with a warm Malian and Ivorian accent, clear, polished, authoritative broadcast delivery, medium pace",
  "Bonsoir à toutes et à tous, et bienvenue dans votre journal. Ce soir, nous partons à Bamako, où une nouvelle génération d'entrepreneurs change la façon de faire des affaires."),
 ("2-femme-malienne-chaleureuse",
  "A warm Malian woman in her forties from Bamako, speaking French with a strong Malian Bambara accent, friendly, smiling, storyteller tone, relaxed pace",
  "Ah, mon frère, ma sœur ! Écoute-moi bien. Chez nous, au Mali, on dit que la patience est un arbre dont la racine est amère, mais le fruit très doux."),
 ("3-homme-malien-pose",
  "A calm Malian man in his fifties, deep warm voice, speaking French with a natural Malian accent, wise, slow and reassuring narrator",
  "Il était une fois, au bord du fleuve Niger, un jeune homme qui rêvait de voir le monde. Mais son grand-père lui répétait toujours : commence par connaître ton village."),
 ("4-presentateur-radio-africain",
  "An energetic young West African man, radio and TV host from Abidjan or Bamako, speaking French with a lively African accent, upbeat, punchy, charismatic",
  "Salut la famille ! C'est votre émission préférée, en direct ! Aujourd'hui, on parle business, musique et réussite. Restez avec nous, ça va être chaud !"),
]
only = set(sys.argv[2:])
rep = []
for name, style, text in V:
    if only and name not in only: continue
    for k in range(2):  # deux essais par voix
        t0 = time.time()
        w = vox.generate(text=f"({style})" + text, cfg_value=2.0, inference_timesteps=10)
        p = f"{OUT}/{name}-{'ab'[k]}.wav"
        sf.write(p, np.asarray(w), vox.tts_model.sample_rate)
        rep.append((p, round(time.time() - t0, 1), round(len(w) / vox.tts_model.sample_rate, 1)))
        print(rep[-1], flush=True)
json.dump(rep, open(f"{OUT}/rapport.json", "w"), indent=1)
