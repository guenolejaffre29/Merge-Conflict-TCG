import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useBoosters } from '../../boosters/BoostersProvider';
import { couleurs, polices } from '../../theme/theme';
import { LogoStat } from '../accueil/PastillesStats';
import { Bouton, Panneau, Texte } from '../ui';

// Lots proposés dans la boutique (onglet Quêtes).
export const LOTS_BOUTIQUE = [1, 5] as const;

export function formaterPieces(n: number): string {
  return n.toLocaleString('fr-FR');
}

// Boutique : les tokens Claude des quêtes (« pieces » dans le code et les sauvegardes) achètent des boosters bonus, à ouvrir depuis l'accueil.
export function Boutique({ telephone }: { telephone: boolean }) {
  const { pieces, prixBooster, acheter, charge } = useBoosters();
  const [achat, setAchat] = useState<number | null>(null);

  const payer = (nombre: number) => {
    if (acheter(nombre)) setAchat(nombre);
  };

  return (
    <Panneau style={[styles.panneau, telephone && styles.panneauTelephone]}>
      <View style={styles.solde}>
        <LogoStat icone="tokens" taille={telephone ? 34 : 40} />
        <View style={styles.soldeTexte}>
          <Text style={styles.surtitre}>Boutique</Text>
          <Text style={[styles.chiffre, telephone && styles.chiffrePetit]}>
            {formaterPieces(pieces)} <Text style={styles.unite}>token{pieces > 1 ? 's' : ''} Claude</Text>
          </Text>
          <Texte doux style={styles.prix}>
            1 booster = {formaterPieces(prixBooster)} tokens · les quêtes en rapportent
          </Texte>
        </View>
      </View>
      <View style={[styles.boutons, telephone && styles.boutonsTelephone]}>
        {LOTS_BOUTIQUE.map((nombre) => (
          <Bouton
            key={nombre}
            petit
            titre={`${nombre} booster${nombre > 1 ? 's' : ''} · ${formaterPieces(nombre * prixBooster)}`}
            desactive={!charge || pieces < nombre * prixBooster}
            onPress={() => payer(nombre)}
            style={telephone ? styles.boutonTelephone : null}
          />
        ))}
      </View>
      {achat !== null ? (
        <Text style={styles.merci}>
          +{achat} booster{achat > 1 ? 's' : ''}, à ouvrir sur l’accueil ✦
        </Text>
      ) : null}
    </Panneau>
  );
}

const styles = StyleSheet.create({
  panneau: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14,
  },
  panneauTelephone: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 12,
  },
  solde: {
    flex: 1,
    minWidth: 220,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  soldeTexte: {
    flex: 1,
    gap: 2,
  },
  surtitre: {
    color: couleurs.orClair,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.7,
    textTransform: 'uppercase',
  },
  chiffre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 26,
    lineHeight: 32,
  },
  chiffrePetit: {
    fontSize: 22,
    lineHeight: 28,
  },
  unite: {
    fontSize: 15,
    color: couleurs.texteDoux,
  },
  prix: {
    fontSize: 12,
  },
  boutons: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  boutonsTelephone: {
    flexWrap: 'nowrap',
  },
  boutonTelephone: {
    flex: 1,
  },
  merci: {
    width: '100%',
    color: couleurs.vert,
    fontSize: 13,
    fontWeight: '700',
  },
});
