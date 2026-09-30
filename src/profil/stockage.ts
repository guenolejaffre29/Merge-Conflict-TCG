// Sauvegarde du profil sur l'appareil.

import AsyncStorage from "@react-native-async-storage/async-storage";

import { lireProfil, Profil, PROFIL_VIDE } from "./profil";

export const CLE_PROFIL = "merge-conflict/profil/v1";

export async function chargerProfil(): Promise<Profil> {
  const texte = await AsyncStorage.getItem(CLE_PROFIL);
  if (texte === null) return PROFIL_VIDE;
  try {
    return lireProfil(JSON.parse(texte));
  } catch {
    return PROFIL_VIDE;
  }
}

export async function sauvegarderProfil(profil: Profil): Promise<void> {
  await AsyncStorage.setItem(CLE_PROFIL, JSON.stringify(profil));
}
