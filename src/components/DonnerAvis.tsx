// « Donner mon avis » : un bouton dans le bandeau du jeu, sur tous les onglets, qui ouvre une
// fenêtre pour signaler un bug ou proposer une idée. L'onglet ouvert, la version de l'appli et
// l'appareil partent avec le message (étape 19 du livre des étapes).

import Constants from 'expo-constants';
import { usePathname } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import { useCompte } from '../enLigne/CompteProvider';
import { useProfil } from '../profil/ProfilProvider';
import { envoyerRetour } from '../retours/enLigne';
import {
  decrireAppareil,
  LIBELLES_RETOUR,
  LONGUEUR_MAX_TEXTE,
  nomNavigateur,
  preparerRetour,
  raisonRefusRetour,
  TYPES_RETOUR,
  TypeRetour,
} from '../retours/retours';
import { couleurs, polices } from '../theme/theme';
import { Bouton, Panneau, Texte } from './ui';

const PLACEHOLDERS: Record<TypeRetour, string> = {
  bug: 'Qu’est-ce qui ne marche pas ? Qu’est-ce que tu faisais juste avant ?',
  idee: 'Une carte, une règle, un écran… qu’est-ce qui rendrait le jeu meilleur ?',
  autre: 'Ton message',
};

// Bouton rond du bandeau ; ouvre la fenêtre.
export function BoutonAvis() {
  const [ouverte, setOuverte] = useState(false);
  const { width } = useWindowDimensions();
  return (
    <>
      <Pressable
        onPress={() => setOuverte(true)}
        accessibilityRole="button"
        accessibilityLabel="Donner mon avis"
        style={({ pressed }) => [styles.bouton, width < 640 && styles.boutonRond, pressed && styles.appuye]}
      >
        <Text style={styles.boutonIcone}>✎</Text>
        {width >= 640 ? <Text style={styles.boutonTexte}>Donner mon avis</Text> : null}
      </Pressable>
      {ouverte ? <FenetreAvis onFermer={() => setOuverte(false)} /> : null}
    </>
  );
}

type Etat = { genre: 'saisie' } | { genre: 'envoi' } | { genre: 'envoye' } | { genre: 'erreur'; message: string };

function FenetreAvis({ onFermer }: { onFermer: () => void }) {
  const onglet = usePathname();
  const { width, height } = useWindowDimensions();
  const { utilisateur } = useCompte();
  const { profil } = useProfil();
  const [type, setType] = useState<TypeRetour>('bug');
  const [texte, setTexte] = useState('');
  const [etat, setEtat] = useState<Etat>({ genre: 'saisie' });

  // Pas de constantes d’appareil dans un navigateur.
  const constantes = (Platform.constants ?? {}) as { Model?: string; Brand?: string };
  const appareil = decrireAppareil({
    os: Platform.OS,
    version: Platform.Version,
    modele: constantes.Model ? [constantes.Brand, constantes.Model].filter(Boolean).join(' ') : null,
    navigateur: Platform.OS === 'web' && typeof navigator !== 'undefined' ? nomNavigateur(navigator.userAgent) : null,
    largeur: width,
    hauteur: height,
  });
  const version = Constants.expoConfig?.version ?? '?';
  const refus = raisonRefusRetour(texte);

  const envoyer = () => {
    if (refus) return;
    setEtat({ genre: 'envoi' });
    envoyerRetour(
      preparerRetour({
        type,
        texte,
        onglet,
        version,
        appareil,
        uid: utilisateur?.uid ?? null,
        pseudo: profil.pseudo.trim() || null,
      }),
    ).then(
      () => setEtat({ genre: 'envoye' }),
      (e: { code?: string; message?: string }) =>
        setEtat({
          genre: 'erreur',
          message:
            e.message === 'delai'
              ? 'L’envoi prend du temps : vérifie ta connexion. Le message partira tout seul quand elle reviendra, si l’appli reste ouverte.'
              : `Envoi impossible (${e.code ?? 'erreur inconnue'}). Réessaie plus tard.`,
        }),
    );
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onFermer}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.voile}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onFermer} accessibilityLabel="Fermer" />
        <Panneau or style={styles.fenetre}>
          <Text style={styles.titre}>Donner mon avis</Text>
          {etat.genre === 'envoye' ? (
            <>
              <Texte>Merci ! Ton message est bien arrivé, l’équipe du jeu va le lire.</Texte>
              <Bouton titre="Fermer" onPress={onFermer} />
            </>
          ) : (
            <>
              <View style={styles.types}>
                {TYPES_RETOUR.map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => setType(t)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: type === t }}
                    style={[styles.type, type === t && styles.typeActif]}
                  >
                    <Text style={styles.typeIcone}>{LIBELLES_RETOUR[t].icone}</Text>
                    <Text style={[styles.typeNom, type === t && styles.typeNomActif]}>{LIBELLES_RETOUR[t].nom}</Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                style={styles.champ}
                value={texte}
                onChangeText={setTexte}
                placeholder={PLACEHOLDERS[type]}
                placeholderTextColor={couleurs.texteDoux}
                multiline
                maxLength={LONGUEUR_MAX_TEXTE}
                textAlignVertical="top"
                accessibilityLabel="Ton message"
                autoFocus
              />
              <Texte doux style={styles.contexte}>
                Envoyé avec : onglet {onglet}, version {version}, {appareil}
                {utilisateur ? `, ton compte${profil.pseudo.trim() ? ` (${profil.pseudo.trim()})` : ''}` : ''}.
              </Texte>
              {etat.genre === 'erreur' ? <Text style={styles.erreur}>{etat.message}</Text> : null}
              <View style={styles.boutons}>
                <Bouton titre="Annuler" variante="discret" onPress={onFermer} style={styles.flex} />
                <Bouton
                  titre={etat.genre === 'envoi' ? 'Envoi…' : 'Envoyer'}
                  onPress={envoyer}
                  desactive={refus !== null || etat.genre === 'envoi'}
                  style={styles.flex}
                />
              </View>
            </>
          )}
        </Panneau>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bouton: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 36,
    height: 36,
    paddingLeft: 14,
    paddingRight: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(216,169,59,0.55)',
    backgroundColor: 'rgba(58,27,77,0.6)',
    justifyContent: 'center',
  },
  boutonRond: {
    width: 36,
    paddingLeft: 0,
    paddingRight: 0,
  },
  appuye: {
    opacity: 0.7,
  },
  boutonIcone: {
    color: couleurs.orClair,
    fontSize: 14,
    fontWeight: '700',
  },
  boutonTexte: {
    color: couleurs.orClair,
    fontSize: 12,
    fontWeight: '600',
  },
  voile: {
    flex: 1,
    backgroundColor: 'rgba(10,4,16,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  fenetre: {
    width: '100%',
    maxWidth: 480,
    gap: 12,
  },
  titre: {
    color: couleurs.orClair,
    fontFamily: polices.titre,
    fontSize: 24,
    fontWeight: '700',
  },
  types: {
    flexDirection: 'row',
    gap: 8,
  },
  type: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: couleurs.panneau,
  },
  typeActif: {
    borderColor: couleurs.or,
    backgroundColor: couleurs.panneauClair,
  },
  typeIcone: {
    fontSize: 20,
  },
  typeNom: {
    color: couleurs.texteDoux,
    fontSize: 13,
    fontWeight: '800',
  },
  typeNomActif: {
    color: couleurs.orClair,
  },
  champ: {
    minHeight: 120,
    maxHeight: 240,
    color: couleurs.texte,
    fontSize: 15,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: 'rgba(22,9,32,0.6)',
  },
  contexte: {
    fontSize: 12,
  },
  erreur: {
    color: '#F7A8B6',
    fontWeight: '700',
  },
  boutons: {
    flexDirection: 'row',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
});
