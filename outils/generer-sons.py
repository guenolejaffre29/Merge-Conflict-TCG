"""Fabrique les sons du jeu (assets/sons/*.mp3) par synthèse, sans fichier extérieur.

Lancer : python3 outils/generer-sons.py (ffmpeg nécessaire pour passer du WAV au MP3)
Pour utiliser de vrais sons, remplacer les fichiers .mp3 (même nom) et ne plus lancer ce script.
Les sons sont en MP3 (mono, 64 kbit/s) : 8 fois plus légers que le WAV, ils arrivent plus vite
sur le site au premier son joué.

Sons doux (demande de GornSoup, 2026-10-05) : sinusoïdes presque pures façon marimba ou carillon
feutré, attaques adoucies, pas de bruit strident, volume bas.
"""

import math
import random
import shutil
import struct
import subprocess
import wave
from pathlib import Path

TAUX = 44100
DOSSIER = Path(__file__).resolve().parent.parent / 'assets' / 'sons'
random.seed(2026)


def note(frequence, duree, attaque=0.012, declin=5.0, harmoniques=((1, 1.0), (2, 0.12), (4, 0.03)), glisse=1.0):
    """Note feutrée : une sinusoïde, un soupçon d'harmoniques qui s'éteignent plus vite.
    `glisse` : rapport de fréquence atteint à la fin (1 = note tenue)."""
    n = int(duree * TAUX)
    sortie = []
    phase = [0.0] * len(harmoniques)
    for i in range(n):
        t = i / TAUX
        f = frequence * (glisse ** (i / n))
        # Attaque en demi-cosinus : pas de clic.
        montee = 0.5 - 0.5 * math.cos(math.pi * min(1.0, t / attaque))
        valeur = 0.0
        for k, (h, a) in enumerate(harmoniques):
            phase[k] += 2 * math.pi * f * h / TAUX
            # Les harmoniques s'éteignent plus vite que la fondamentale : le son s'arrondit.
            valeur += a * math.exp(-declin * (h - 1) * 0.8 * t) * math.sin(phase[k])
        sortie.append(montee * math.exp(-declin * t) * valeur)
    return sortie


def souffle(duree, coupure_debut, coupure_fin, attaque=0.1, declin=5.0):
    """Souffle très filtré (deux passes), comme un papier qui glisse."""
    n = int(duree * TAUX)
    sortie = []
    a1 = a2 = 0.0
    for i in range(n):
        t = i / TAUX
        coupure = coupure_debut + (coupure_fin - coupure_debut) * (i / n)
        alpha = 1 - math.exp(-2 * math.pi * coupure / TAUX)
        a1 += alpha * (random.uniform(-1, 1) - a1)
        a2 += alpha * (a1 - a2)
        montee = 0.5 - 0.5 * math.cos(math.pi * min(1.0, t / attaque))
        sortie.append(montee * math.exp(-declin * t) * a2)
    return sortie


def melanger(*pistes):
    longueur = max(int(decalage * TAUX) + len(p) for p, decalage, _ in pistes)
    sortie = [0.0] * longueur
    for piste, decalage, gain in pistes:
        debut = int(decalage * TAUX)
        for i, v in enumerate(piste):
            sortie[debut + i] += v * gain
    return sortie


def ecrire(nom, echantillons, volume):
    # Fondu de sortie de 30 ms : la fin ne claque pas.
    fondu = int(0.03 * TAUX)
    for i in range(min(fondu, len(echantillons))):
        echantillons[-1 - i] *= i / fondu
    crete = max(1e-9, max(abs(v) for v in echantillons))
    DOSSIER.mkdir(parents=True, exist_ok=True)
    wav = DOSSIER / f'{nom}.wav'
    with wave.open(str(wav), 'wb') as fichier:
        fichier.setnchannels(1)
        fichier.setsampwidth(2)
        fichier.setframerate(TAUX)
        fichier.writeframes(b''.join(struct.pack('<h', int(v / crete * volume * 32767)) for v in echantillons))
    ffmpeg = shutil.which('ffmpeg')
    if not ffmpeg:
        raise SystemExit('ffmpeg introuvable : il faut ffmpeg pour écrire les MP3.')
    subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-i', str(wav), '-ac', '1', '-b:a', '64k',
                    str(DOSSIER / f'{nom}.mp3')], check=True)
    wav.unlink()


# Notes (Hz).
DO4, MI4b, SOL4 = 261.6, 311.1, 392.0
DO5, MI5, SOL5, LA5, SI5 = 523.3, 659.3, 784.0, 880.0, 987.8
DO6, MI6, SOL6 = 1046.5, 1318.5, 1568.0

# Booster qu'on ouvre : un froissement doux, sans craquements.
ecrire('dechirure', souffle(0.45, 500, 1600, attaque=0.12, declin=6), volume=0.16)

# Carte retournée : petite note de bois, brève.
ecrire('retourne', note(587.3, 0.16, attaque=0.006, declin=28, glisse=0.94), volume=0.2)

# Carte rare : deux notes de marimba.
ecrire('rare', melanger((note(MI5, 0.6, declin=6), 0, 1), (note(SI5, 0.6, declin=6), 0.1, 0.8)), volume=0.26)

# Carte en or : arpège de trois notes feutrées.
ecrire('tres-rare', melanger((note(DO5, 0.9, declin=4.5), 0, 1), (note(MI5, 0.9, declin=4.5), 0.1, 0.85),
                             (note(SOL5, 0.9, declin=4), 0.2, 0.75)), volume=0.3)

# Carte secrète : accord qui s'ouvre lentement et quelques clochettes lointaines.
clochettes = [(note(random.choice([DO6, MI6, SOL6]), 0.5, attaque=0.01, declin=8, harmoniques=((1, 1.0),)),
               0.35 + 0.11 * i, 0.18) for i in range(5)]
ecrire('secrete', melanger((note(DO5, 1.6, attaque=0.08, declin=2.2), 0, 1), (note(MI5, 1.5, attaque=0.08, declin=2.2), 0.08, 0.8),
                           (note(SOL5, 1.4, attaque=0.08, declin=2.2), 0.16, 0.7), (note(DO6, 1.3, attaque=0.08, declin=2.4), 0.24, 0.5),
                           *clochettes), volume=0.34)

# Carte Créateur, pendant qu'elle tremble (1,5 s) : un souffle qui monte et une note grave qui glisse
# vers l'aigu, de plus en plus fort, coupé net au retournement.
montee = melanger((souffle(1.5, 250, 2600, attaque=1.45, declin=0), 0, 0.9),
                  (note(DO4 / 2, 1.5, attaque=1.4, declin=0, harmoniques=((1, 1.0), (2, 0.3), (3, 0.12)), glisse=4.0), 0, 0.7),
                  (note(SOL4 / 2, 1.5, attaque=1.4, declin=0, harmoniques=((1, 1.0), (2, 0.2)), glisse=4.0), 0, 0.4))
ecrire('createur-montee', montee, volume=0.3)

# Carte Créateur retournée : grand accord de do majeur sur trois octaves qui s'ouvre, puis une cascade
# de clochettes qui descend et remonte.
cascade = [(note([DO6, SOL6, MI6, DO6, SOL5, MI6, SOL6, DO6 * 2][i % 8], 0.7, attaque=0.008, declin=6, harmoniques=((1, 1.0),)),
            0.12 + 0.085 * i, 0.22) for i in range(16)]
ecrire('createur', melanger((note(DO4, 3.0, attaque=0.03, declin=1.1), 0, 1), (note(SOL4, 2.9, attaque=0.03, declin=1.2), 0.02, 0.8),
                            (note(DO5, 2.8, attaque=0.04, declin=1.3), 0.04, 0.8), (note(MI5, 2.7, attaque=0.05, declin=1.4), 0.07, 0.7),
                            (note(SOL5, 2.6, attaque=0.06, declin=1.5), 0.1, 0.6), (note(DO6, 2.5, attaque=0.07, declin=1.6), 0.13, 0.45),
                            (souffle(0.6, 3000, 600, attaque=0.004, declin=6), 0, 0.5), *cascade), volume=0.38)

# Combat : carte posée (petit toc grave), coup porté (choc sourd), victoire et défaite.
ecrire('pose', note(196.0, 0.18, attaque=0.006, declin=22, harmoniques=((1, 1.0), (2, 0.25)), glisse=0.85), volume=0.26)
ecrire('coup', melanger((note(130.8, 0.26, attaque=0.004, declin=16, harmoniques=((1, 1.0), (2, 0.2)), glisse=0.7), 0, 1),
                        (souffle(0.12, 900, 300, attaque=0.004, declin=30), 0, 0.5)), volume=0.3)
ecrire('victoire', melanger((note(DO5, 0.4, declin=6), 0, 1), (note(MI5, 0.4, declin=6), 0.13, 0.9),
                            (note(SOL5, 0.4, declin=6), 0.26, 0.85), (note(DO6, 1.0, declin=3), 0.39, 0.7)), volume=0.3)
ecrire('defaite', melanger((note(SOL4, 0.5, declin=5), 0, 1), (note(MI4b, 0.5, declin=5), 0.22, 0.9),
                           (note(DO4, 1.0, declin=3), 0.44, 0.9)), volume=0.26)
print('Sons écrits dans', DOSSIER)
