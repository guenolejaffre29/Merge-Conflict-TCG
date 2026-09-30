"""Fabrique les sons du jeu (assets/sons/*.wav) par synthèse, sans fichier extérieur.

Lancer : python3 outils/generer-sons.py
Pour utiliser de vrais sons, remplacer les fichiers .wav (même nom) et ne plus lancer ce script.
"""

import math
import random
import struct
import wave
from pathlib import Path

TAUX = 22050
DOSSIER = Path(__file__).resolve().parent.parent / 'assets' / 'sons'
random.seed(2026)


def silence(duree):
    return [0.0] * int(duree * TAUX)


def note(frequence, duree, attaque=0.005, declin=4.0, harmoniques=((1, 1.0), (2, 0.35), (3, 0.12))):
    """Note de cloche douce : quelques harmoniques qui s'éteignent."""
    n = int(duree * TAUX)
    sortie = []
    for i in range(n):
        t = i / TAUX
        enveloppe = min(1.0, t / attaque) * math.exp(-declin * t)
        valeur = sum(a * math.sin(2 * math.pi * frequence * h * t) for h, a in harmoniques)
        sortie.append(enveloppe * valeur)
    return sortie


def bruit(duree, coupure_debut, coupure_fin, declin=6.0, attaque=0.01):
    """Souffle filtré dont le filtre glisse de coupure_debut à coupure_fin (Hz)."""
    n = int(duree * TAUX)
    sortie = []
    precedent = 0.0
    for i in range(n):
        t = i / TAUX
        coupure = coupure_debut + (coupure_fin - coupure_debut) * (i / n)
        alpha = 1 - math.exp(-2 * math.pi * coupure / TAUX)
        precedent += alpha * (random.uniform(-1, 1) - precedent)
        enveloppe = min(1.0, t / attaque) * math.exp(-declin * t)
        sortie.append(enveloppe * precedent)
    return sortie


def melanger(*pistes):
    longueur = max(len(p) for p, _ in pistes)
    sortie = [0.0] * longueur
    for piste, decalage in pistes:
        debut = int(decalage * TAUX)
        for i, v in enumerate(piste):
            if debut + i < longueur:
                sortie[debut + i] += v
            else:
                sortie.append(v)
    return sortie


def ecrire(nom, echantillons, volume=0.8):
    crete = max(1e-9, max(abs(v) for v in echantillons))
    DOSSIER.mkdir(parents=True, exist_ok=True)
    with wave.open(str(DOSSIER / f'{nom}.wav'), 'wb') as fichier:
        fichier.setnchannels(1)
        fichier.setsampwidth(2)
        fichier.setframerate(TAUX)
        fichier.writeframes(b''.join(struct.pack('<h', int(v / crete * volume * 32767)) for v in echantillons))


# Booster qui se déchire : souffle qui monte, avec de petits craquements.
craquements = [bruit(0.04, 3000, 6000, declin=60) for _ in range(5)]
ecrire('dechirure', melanger((bruit(0.5, 800, 5000, declin=3, attaque=0.08), 0),
                             *[(c, 0.08 + 0.07 * i) for i, c in enumerate(craquements)]), volume=0.6)

# Carte retournée : petit « flip » bref.
ecrire('retourne', melanger((bruit(0.12, 2500, 900, declin=30, attaque=0.003), 0), (note(660, 0.08, declin=40), 0)), volume=0.5)

# Carte rare : deux notes claires.
ecrire('rare', melanger((note(880, 0.5, declin=5), 0), (note(1318.5, 0.5, declin=5), 0.09)), volume=0.6)

# Carte en or : arpège de trois notes.
ecrire('tres-rare', melanger((note(784, 0.8, declin=4), 0), (note(987.8, 0.8, declin=4), 0.08),
                             (note(1568, 0.8, declin=3.5), 0.16)), volume=0.7)

# Carte secrète : arpège plus long et scintillement.
scintillement = [note(random.choice([2093, 2349, 2637, 3136]), 0.25, declin=12) for _ in range(8)]
ecrire('secrete', melanger((note(523.3, 1.3, declin=2.5), 0), (note(659.3, 1.2, declin=2.5), 0.1),
                           (note(784, 1.1, declin=2.5), 0.2), (note(1046.5, 1.0, declin=2.5), 0.3),
                           *[(s, 0.35 + 0.08 * i) for i, s in enumerate(scintillement)]), volume=0.8)

# Combat : carte posée, coup porté, victoire et défaite.
ecrire('pose', melanger((bruit(0.1, 1200, 400, declin=35, attaque=0.002), 0), (note(220, 0.1, declin=35), 0)), volume=0.5)
ecrire('coup', melanger((note(110, 0.25, declin=14, harmoniques=((1, 1.0), (1.5, 0.4))), 0),
                        (bruit(0.15, 4000, 500, declin=25, attaque=0.001), 0)), volume=0.8)
ecrire('victoire', melanger((note(523.3, 0.3, declin=6), 0), (note(659.3, 0.3, declin=6), 0.12),
                            (note(784, 0.3, declin=6), 0.24), (note(1046.5, 0.9, declin=3), 0.36)), volume=0.7)
ecrire('defaite', melanger((note(392, 0.4, declin=5), 0), (note(349.2, 0.4, declin=5), 0.2),
                           (note(311.1, 0.9, declin=3), 0.4)), volume=0.6)
print('Sons écrits dans', DOSSIER)
