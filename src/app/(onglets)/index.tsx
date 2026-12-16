import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useBoosters } from '../../boosters/BoostersProvider';
import { prochainEstGodPack, tirerGodPack } from '../../boosters/godPack';
import { BOOSTERS_PAR_LOT, nouvellesDuLot } from '../../boosters/plusieurs';
import { CarteTirable, CarteTiree, tirerBooster } from '../../boosters/tirage';
import { BoosterOuvert, OuvertureBooster } from '../../components/booster/OuvertureBooster';
import { boucleVaEtVient } from '../../components/boucles';
import { Paquet } from '../../components/carte/Paquet';
import { LogoStat } from '../../components/accueil/PastillesStats';
import { PART_DU_SACHET, SceneBooster } from '../../components/accueil/SceneBooster';
import { StatsPrincipales } from '../../components/BandeauStats';
import { EcranDefilant, Gemme, Panneau, RangeeDefilante, SousTitre, Surtitre, Texte } from '../../components/ui';
import { useCollection } from '../../collection/CollectionProvider';
import { chancesAffichees, donnees, raretesDeCarte } from '../../donnees';
import { useQuetes } from '../../quetes/QuetesProvider';
import { DecorBarre } from '../../noel/noel';
import { DecorBarreValentin } from '../../valentin/valentin';
import { useSucces } from '../../succes/SuccesProvider';
import { couleurs, degrades, gemme, polices, styleRarete } from '../../theme/theme';

export default function Boosters() {
  const { boosters, personnages, sorts } = donnees();
  const { collection, ajouter } = useCollection();
  const { charge, disponibles, illimite, consommer, garanti, avantGarantie, noterBooster, estGodPack, pieces } =
    useBoosters();
  const { signaler } = useQuetes();
  const { noterBooster: noterBoosterSucces } = useSucces();
  const { width } = useWindowDimensions();

  // L'ouverture se joue en plein écran (OuvertureBooster) ; ici, le sachet attend.
  // Nombre de boosters ouverts ensemble : 0 (rien d'ouvert), 1, ou BOOSTERS_PAR_LOT (« Ouvrir 5 »).
  const [ouverture, setOuverture] = useState(0);
  const [flotte] = useState(() => new Animated.Value(0));
  // Téléphone : les chances s'ouvrent dans une fenêtre, au toucher de « Chances d'obtention ».
  const [chancesOuvertes, setChancesOuvertes] = useState(false);

  // Le sachet flotte doucement en attendant qu'on l'ouvre. Sur le web, l'onglet reste dans la page
  // quand on en choisit un autre : ses boucles s'arrêtent alors (elles prenaient un quart du
  // processeur partout dans le jeu).
  const visible = useIsFocused();
  useEffect(() => {
    if (!visible) return;
    const boucle = boucleVaEtVient(flotte, 2600);
    boucle.start();
    return () => boucle.stop();
  }, [flotte, visible]);

  // Chaque carte avec les raretés dans lesquelles elle existe.
  const cartes: CarteTirable[] = [...personnages, ...sorts].map(({ id, nom }) => ({ id, nom, raretes: raretesDeCarte(id) }));
  const ordreRaretes = boosters.raretes.map((r) => r.nom);

  // Comme dans Figma : sur grand écran, le panneau des chances est à droite du sachet. Sur
  // téléphone (GornSoup, 2026-12-03), pas de chiffres en haut : le sachet est seul en scène, le
  // nombre de boosters dans une étiquette dorée dessous, et les chances dans une fenêtre qu'ouvre
  // « Chances d'obtention », juste au-dessus de la barre d'onglets.
  const telephone = width < 640;
  // Le bouton « Ouvrir 5 » n'apparaît que si le joueur a au moins 5 boosters (ou en illimité).
  const lotPossible = charge && disponibles >= BOOSTERS_PAR_LOT;

  // Tout tient sans défiler : la scène du sachet prend la place qui reste sous les chiffres.
  const [{ largeur: largeurZone, hauteur: hauteurZone }, setZone] = useState({ largeur: 0, hauteur: 0 });
  // Sur un écran large mais bas (petit PC, fenêtre réduite, zoom du navigateur), le panneau des
  // chances ne tient pas en hauteur : les chances passent alors dans la bande, comme sur téléphone.
  // La bande prend de la place à la zone, qui reste donc trop basse : pas d'aller-retour.
  const enBande = !telephone && hauteurZone > 0 && hauteurZone < HAUTEUR_CHANCES;
  const sansPanneau = telephone || enBande;
  // La scène ne dépasse jamais sa zone (sinon elle passe sur le titre et sous la barre d'onglets).
  const tailleScene = Math.max(
    80,
    Math.min(
      560,
      (hauteurZone || 400) - (!telephone && lotPossible ? HAUTEUR_BOUTON_LOT : 0),
      (largeurZone || width) - (sansPanneau ? 0 : LARGEUR_CHANCES + 24),
    ),
  );
  const largeurPaquet = tailleScene * PART_DU_SACHET;

  const commencer = () => {
    if (charge && disponibles > 0) setOuverture(1);
  };

  // Compte des boosters ouverts (réserve, garantie, god packs, quêtes, succès) et ajoute leurs cartes
  // à la collection. `nouvelles` : cartes que le joueur n'avait pas encore, sur tout le lot.
  const noterOuverts = (tires: { tire: CarteTiree<CarteTirable>[]; godPack: boolean }[], nouvelles: boolean[][]) => {
    const toutes = tires.flatMap((t) => t.tire);
    ajouter(toutes);
    for (const { tire, godPack } of tires) {
      noterBooster(tire, godPack);
      noterBoosterSucces(
        tire.map((t) => t.rarete),
        godPack,
      );
    }
    signaler({ type: 'ouvrir_boosters', quantite: tires.length });
    signaler({
      type: 'cartes_obtenues',
      cartes: toutes.map((t, i) => ({
        genre: personnages.some((p) => p.id === t.carte.id) ? 'personnage' : 'sort',
        rarete: t.rarete,
        nouvelle: nouvelles.flat()[i],
      })),
      ordre: boosters.raretes.map((r) => r.nom),
    });
    return tires.map(({ tire }, b) =>
      tire.map((t, i) => ({ carte: { id: t.carte.id }, rarete: t.rarete, nouvelle: nouvelles[b][i] })),
    );
  };

  // Appelé quand le sachet (ou la pile de sachets) est découpé : les boosters sont alors vraiment
  // ouverts. Chacun est tiré comme un booster seul : 0,1 % de chances d'un god pack à chaque booster
  // (ou à coup sûr pour le premier si un admin en a demandé un) ; la garantie de rareté (désactivée)
  // ne vaut que pour le premier.
  const tirer = (nombre: number): BoosterOuvert[] | null => {
    const premierGodPack = estGodPack();
    if (!consommer(nombre)) return null;
    const tires = Array.from({ length: nombre }, (_, i) => {
      const godPack = i === 0 ? premierGodPack : prochainEstGodPack({ godPackDemande: false }, boosters);
      const tire = godPack
        ? tirerGodPack(cartes, boosters)
        : tirerBooster(cartes, boosters, Math.random, i === 0 && garanti);
      return { tire, godPack };
    });
    const nouvelles = nouvellesDuLot(
      tires.map((t) => t.tire),
      collection,
    );
    return noterOuverts(tires, nouvelles).map((cartesDuBooster, i) => ({
      cartes: cartesDuBooster,
      godPack: tires[i].godPack,
    }));
  };

  const indications = !charge
    ? 'Chargement…'
    : disponibles > 0
      ? 'Touche le sachet pour l’ouvrir'
      : 'Plus de booster aujourd’hui : reviens demain ou termine des quêtes !';

  const chances = chancesAffichees(boosters.raretes);

  const sachet = (
    <Animated.View
      style={{ transform: [{ translateY: flotte.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }}
    >
      <Pressable
        onPress={commencer}
        disabled={!charge || disponibles === 0}
        accessibilityRole="button"
        accessibilityLabel="Ouvrir le booster"
        style={disponibles === 0 && charge ? styles.eteint : null}
      >
        <Paquet largeur={largeurPaquet} anime={visible && ouverture === 0} />
      </Pressable>
    </Animated.View>
  );

  // « Ouvrir 5 » dans le thème du jeu : pilule violette bordée d'or, texte doré en petites
  // capitales (une seule couleur, sans étoiles), comme l'étiquette des boosters et les pastilles de l'accueil.
  const boutonLot = lotPossible ? (
    <Pressable
      onPress={() => setOuverture(BOOSTERS_PAR_LOT)}
      accessibilityRole="button"
      accessibilityLabel={`Ouvrir ${BOOSTERS_PAR_LOT} boosters`}
      style={({ pressed }) => [
        styles.boutonLot,
        telephone ? styles.boutonLotTelephone : styles.boutonLotPc,
        pressed && styles.boutonLotAppuye,
      ]}
    >
      <LinearGradient
        colors={['#7A3399', '#3B1450']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[StyleSheet.absoluteFill, styles.boutonLotFond]}
      />
      <LinearGradient
        colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.boutonLotReflet}
      />
      <Text style={[styles.boutonLotTexte, telephone && styles.boutonLotTextePetit]}>
        Ouvrir {BOOSTERS_PAR_LOT}
      </Text>
    </Pressable>
  ) : null;

  return (
    <EcranDefilant remplir gap={telephone ? 12 : 18}>
      <StatsPrincipales />

      <View style={styles.entete}>
        {charge && disponibles > 0 ? (
          <Text style={[styles.appel, telephone ? styles.appelTelephone : styles.appelPc]}>
            Touche le <Text style={styles.appelOr}>sachet</Text> pour l’ouvrir
          </Text>
        ) : (
          <SousTitre style={styles.centre}>{indications}</SousTitre>
        )}
      </View>

      {/* Le sachet en scène et, sur grand écran, le panneau des chances à côté. */}
      <View
        style={[styles.place, sansPanneau && styles.placeTelephone]}
        onLayout={(e) => setZone({ largeur: e.nativeEvent.layout.width, hauteur: e.nativeEvent.layout.height })}
      >
        <View style={styles.zone}>
          {/* Sur PC, « Ouvrir 5 » juste sous le sachet (sur téléphone, sous l'étiquette des boosters). */}
          <View style={styles.colonneSachet}>
            <SceneBooster taille={tailleScene}>{sachet}</SceneBooster>
            {telephone ? null : boutonLot}
          </View>
          {sansPanneau ? null : (
            <Panneau style={styles.panneauChances}>
              {/* Noël : le même tas de neige que sur la barre d'onglets. */}
              <DecorBarre />
              <DecorBarreValentin />
              <View style={styles.chancesTitre}>
                <Surtitre>Chances par carte</Surtitre>
                <LinearGradient
                  colors={['rgba(216,169,59,0.7)', 'rgba(216,169,59,0)']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.chancesFilet}
                />
              </View>
              <ListeChances chances={chances} />
            </Panneau>
          )}
        </View>
      </View>

      {telephone ? (
        <>
          <View style={styles.etiquetteBoosters}>
            <LinearGradient colors={degrades.tuileOr} style={[StyleSheet.absoluteFill, styles.etiquetteFond]} />
            <Text style={styles.etiquetteTexte}>
              ✦ {illimite ? '∞' : disponibles} booster{illimite || disponibles > 1 ? 's' : ''}  ·
            </Text>
            {/* Les tokens Claude des quêtes : la pastille de l'accueil sur PC, ici sur téléphone. */}
            {/* Dans une vue : sur le web, un SVG seul passerait sous le dégradé du fond. */}
            <View>
              <LogoStat icone="tokens" taille={16} />
            </View>
            <Text style={[styles.etiquetteTexte, styles.etiquettePieces]}>{pieces.toLocaleString('fr-FR')}</Text>
          </View>
          {boutonLot}
          <Pressable
            onPress={() => setChancesOuvertes(true)}
            accessibilityRole="button"
            style={styles.lienChances}
          >
            <Text style={styles.lienChancesTexte}>Chances d’obtention ▴</Text>
          </Pressable>
          <Modal visible={chancesOuvertes} transparent animationType="fade" onRequestClose={() => setChancesOuvertes(false)}>
            <Pressable style={styles.voile} onPress={() => setChancesOuvertes(false)}>
              <Pressable onPress={() => {}} style={styles.fenetreChances}>
                <Panneau>
                  <DecorBarre />
                  <DecorBarreValentin />
                  <View style={styles.chancesTitre}>
                    <Surtitre>Chances par carte</Surtitre>
                    <LinearGradient
                      colors={['rgba(216,169,59,0.7)', 'rgba(216,169,59,0)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.chancesFilet}
                    />
                  </View>
                  <ListeChances chances={chances} />
                  <Pressable onPress={() => setChancesOuvertes(false)} accessibilityRole="button" style={styles.fermer}>
                    <Text style={styles.lienChancesTexte}>Fermer</Text>
                  </Pressable>
                </Panneau>
              </Pressable>
            </Pressable>
          </Modal>
        </>
      ) : null}

      {enBande ? (
        <View style={styles.bande}>
          <View style={styles.bandeTitre}>
            <Surtitre style={styles.bandeSurtitre}>Chances par carte</Surtitre>
            <Text style={styles.bandeLegende}>· ↑ ↓ dernière carte</Text>
          </View>
          <RangeeDefilante>
            {chances.map((r) => {
              const or = styleRarete(r.nom).or;
              return (
                <View key={r.nom} style={[styles.puceChance, { borderBottomColor: `${gemme(r.nom).lueur}CC` }]}>
                  <LinearGradient colors={degrades.panneau} style={[StyleSheet.absoluteFill, styles.puceFond]} />
                  <View style={styles.ligneTete}>
                    <Gemme rarete={r.nom} taille={10} />
                    <Text style={[styles.puceNom, or && styles.or]} numberOfLines={1}>
                      {r.nom}
                    </Text>
                  </View>
                  <View style={styles.puceChiffres}>
                    <Text style={[styles.ligneValeur, or && styles.or]}>{r.chance} %</Text>
                    <Text style={styles.ligneDerniere}>{fleche(r)} {r.chance_derniere_carte} %</Text>
                  </View>
                </View>
              );
            })}
          </RangeeDefilante>
        </View>
      ) : null}

      {boosters.garantie && avantGarantie !== null ? (
        <Texte doux style={styles.petit}>
          Garantie : au moins une carte {boosters.garantie.rarete_min} ou plus rare tous les{' '}
          {boosters.garantie.tous_les} boosters.{' '}
          {garanti
            ? 'Le prochain booster en contient une !'
            : `Au plus tard dans ${avantGarantie} booster${avantGarantie > 1 ? 's' : ''}.`}
        </Texte>
      ) : null}

      {ouverture > 0 ? (
        <OuvertureBooster
          key={ouverture}
          raretes={ordreRaretes}
          nombre={ouverture}
          tirer={() => tirer(ouverture)}
          encore={illimite || disponibles >= ouverture}
          onFermer={() => setOuverture(0)}
        />
      ) : null}
    </EcranDefilant>
  );
}

const LARGEUR_CHANCES = 308;
// Place prise sous le sachet par « Ouvrir 5 » sur PC (bouton et écart).
const HAUTEUR_BOUTON_LOT = 58;
// Flèche devant les chances de la dernière carte : vers le bas quand elles sont plus faibles
// que pour les autres cartes (Commune, Holographique), vers le haut sinon.
function fleche(r: { chance: number; chance_derniere_carte: number }) {
  return r.chance_derniere_carte < r.chance ? '↓' : '↑';
}

type Chance = ReturnType<typeof chancesAffichees>[number];

// Lignes des chances (rareté, chances de la dernière carte, chances d'une carte, jauge) et leur
// légende : panneau à droite du sachet sur PC, fenêtre « Chances d'obtention » sur téléphone.
function ListeChances({ chances }: { chances: Chance[] }) {
  return (
    <>
      {chances.map((r) => {
        const or = styleRarete(r.nom).or;
        const teintes = gemme(r.nom).couleurs;
        return (
          <View key={r.nom} style={styles.ligne}>
            <View style={styles.ligneTete}>
              <Gemme rarete={r.nom} />
              <Text style={[styles.ligneNom, or && styles.or]} numberOfLines={1}>
                {r.nom}
              </Text>
              <Text style={styles.ligneDerniere}>{fleche(r)} {r.chance_derniere_carte} %</Text>
              <Text style={[styles.ligneValeur, or && styles.or]}>{r.chance} %</Text>
            </View>
            <View style={styles.jauge}>
              <LinearGradient
                colors={[`${teintes[1]}99`, teintes[0]]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.jaugeRemplie, { width: `${Math.max(3, r.chance)}%` }]}
              />
            </View>
          </View>
        );
      })}
      <Text style={styles.legende}>↑ ↓ : chances de la dernière carte, la plus rare du booster.</Text>
    </>
  );
}

// Hauteur du panneau des chances (6 raretés), un peu de marge comprise.
const HAUTEUR_CHANCES = 370;

const styles = StyleSheet.create({
  colonneSachet: {
    alignItems: 'center',
    gap: 8,
  },
  boutonLot: {
    alignSelf: 'center',
    minWidth: 200,
    paddingHorizontal: 28,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: couleurs.or,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 8px 20px rgba(0,0,0,0.5), 0px 0px 18px rgba(216,169,59,0.35)',
  },
  // Sur PC, remonté vers l'estrade du sachet (GornSoup) ; la place gardée sous la scène ne change pas.
  boutonLotPc: {
    marginTop: -44,
  },
  boutonLotTelephone: {
    minWidth: 180,
    paddingVertical: 9,
  },
  boutonLotAppuye: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  boutonLotFond: {
    borderRadius: 999,
  },
  boutonLotReflet: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '50%',
  },
  boutonLotTexte: {
    color: couleurs.orClair,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  boutonLotTextePetit: {
    fontSize: 13,
    letterSpacing: 1.6,
  },
  etiquetteBoosters: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: -4,
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: couleurs.or,
    overflow: 'hidden',
    boxShadow: '0px 6px 16px rgba(0,0,0,0.45), 0px 0px 14px rgba(216,169,59,0.35)',
  },
  etiquetteFond: {
    borderRadius: 999,
  },
  etiquetteTexte: {
    color: couleurs.orClair,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  etiquettePieces: {
    color: couleurs.texte,
  },
  lienChances: {
    alignSelf: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  lienChancesTexte: {
    color: couleurs.orClair,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
    textDecorationLine: 'underline',
  },
  voile: {
    flex: 1,
    backgroundColor: 'rgba(8,3,14,0.72)',
    justifyContent: 'center',
    padding: 16,
  },
  // Fenêtre opaque : on ne voit pas le sachet au travers (GornSoup).
  fenetreChances: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    borderRadius: 16,
    backgroundColor: couleurs.nuit,
  },
  fermer: {
    alignSelf: 'center',
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  entete: {
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  appel: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 32,
    lineHeight: 43,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  // Sur PC, plus grand et plus visible (GornSoup) : blanc pur, ombre plus nette et plus sombre.
  appelPc: {
    fontSize: 44,
    lineHeight: 58,
    color: '#ffffff',
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  appelTelephone: {
    fontSize: 24,
    lineHeight: 32,
  },
  appelOr: {
    color: couleurs.orClair,
    fontFamily: polices.titreItalique,
  },
  centre: {
    textAlign: 'center',
  },
  place: {
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 240,
  },
  placeTelephone: {
    minHeight: 120,
  },
  zone: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  eteint: {
    opacity: 0.5,
  },
  panneauChances: {
    width: LARGEUR_CHANCES,
    gap: 2,
    paddingHorizontal: 20,
  },
  chancesTitre: {
    gap: 10,
    marginBottom: 4,
  },
  chancesFilet: {
    height: 1,
  },
  ligne: {
    paddingVertical: 8,
    gap: 6,
  },
  ligneTete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ligneNom: {
    flex: 1,
    color: couleurs.texte,
    fontSize: 12,
    fontWeight: '700',
  },
  or: {
    color: couleurs.orClair,
  },
  ligneValeur: {
    color: couleurs.texte,
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  ligneDerniere: {
    color: couleurs.texteDoux,
    fontSize: 10,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  jauge: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(230,220,238,0.08)',
  },
  jaugeRemplie: {
    height: '100%',
    borderRadius: 2,
  },
  legende: {
    color: couleurs.texteDoux,
    fontSize: 10,
    fontStyle: 'italic',
    marginTop: 6,
  },
  bande: {
    gap: 9,
  },
  bandeTitre: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bandeSurtitre: {
    fontSize: 9,
  },
  bandeLegende: {
    color: couleurs.texteDoux,
    fontSize: 9,
    fontWeight: '600',
  },
  puceChance: {
    paddingTop: 9,
    paddingBottom: 9,
    paddingLeft: 12,
    paddingRight: 14,
    gap: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    boxShadow: '0px 6px 16px rgba(0,0,0,0.45)',
  },
  puceFond: {
    borderRadius: 11,
  },
  puceNom: {
    color: couleurs.texte,
    fontSize: 11,
    fontWeight: '700',
  },
  puceChiffres: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  petit: {
    fontSize: 13,
  },
});
