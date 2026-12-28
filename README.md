# Pic et Pouf

Un cactus qui rêve d'un câlin, un ballon qui a peur des piquants. Jeu de plateforme coopératif pour deux joueurs, sur un clavier ou un écran tactile.

| | Bouger | Sauter | Actionner (maintenu : tirer une caisse) |
|---|---|---|---|
| Pic | Q D | Z | S |
| Pouf | ← → | ↑ (maintenu : planer) | ↓ |

`Échap` : pause. `R` : recommencer le niveau.

## À deux téléphones

« À deux téléphones » sur l'accueil : l'un crée la partie, l'autre entre le code (ou ouvre le lien). Chacun a son personnage et sa caméra, dans le même monde. Pause, niveau suivant et recommencer agissent sur les deux.
`js/net.js` relie les téléphones directement (WebRTC), avec [PeerJS](https://peerjs.com) (licence MIT) pour la mise en relation. Rien n'est contacté tant qu'on n'utilise pas ce mode.

## Avec le robot

« Avec le robot » sur l'accueil : on joue seul, le robot tient l'autre personnage. Il suit, tient les dalles, tire les leviers et se sert des pouvoirs. On lui donne un ordre en touchant un objet ou le sol, on échange les personnages avec ⇄ (touche E), et il revient en ballon s'il reste coincé.
`js/robot.js` cherche son chemin (A*) en simulant ses gestes dans une copie du monde, avec la vraie physique du jeu. Tout est calculé dans l'appareil, 5 ms par image au plus.

## Chapitre 2 : les pouvoirs qu'on se prête (niveaux 11 à 16)

- **Épines** (S) : plantées dans le liège, elles font un escalier pour Pouf ; elles déclenchent aussi les cibles.
- **Souffle** (↓) : fait tourner les moulins, avancer les nuages et pousse Pic en plein saut.
- **Ficelle** (S près de Pouf) : Pic s'accroche, Pouf pilote le vol. S ou Z pour lâcher.
- **Bascule** : Pic saute d'un côté, Pouf s'envole de l'autre.
- **Câlin** : S et ↓ ensemble sur le tapis au cœur.

## Chapitre 3 : les attractions de minuit (niveaux 17 à 22)

- **Canon** : Pic entre avec S, Pouf souffle la mèche.
- **Fantômes** : ils poursuivent Pic, Pouf les chasse d'un souffle.
- **Noir** : Pouf éclaire le chemin.
- **Train** : il part quand les deux sont à bord.
- **Monsieur Ressort** : Pouf souffle un moulin, il baisse sa garde, Pic vise son nez. Trois fois.

## Chapitre 4 : au pays de la gomme (niveaux 23 à 30)

- **Gonfler** (↓, ou toucher Pouf) : Pic rebondit très haut sur Pouf. Un second appui le dégonfle.
- **Bulle** (↓ près de Pic, ou toucher Pic) : Pic flotte, marche sur le rose, monte dans les souffleries et ne craint plus les fantômes. Elle éclate au bout de cinq secondes, ou sur une fléchette.
- **Mur de gomme** : Pouf y colle et y grimpe, comme Pic sur le liège.

## Couleurs et secrets

Vert : pour Pic. Rose : pour Pouf. Rayé jaune et noir : pour personne.
Seize peluches se cachent derrière de faux murs, marqués d'un carré cousu.

## Installer sur l'écran d'accueil

- **iPhone, iPad** (Safari) : Partager, puis « Sur l'écran d'accueil ».
- **Android** (Chrome) : menu ⋮, puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».
- **Ordinateur** (Chrome, Edge) : icône d'installation dans la barre d'adresse.

## Fichiers

HTML, CSS et JavaScript simples, sans étape de construction.

- `js/levels.js` : les niveaux
- `js/heroes.js` : le dessin des personnages
- `js/world.js` : les décors et les objets
- `js/game.js` : les règles, la caméra et les écrans
- `js/audio.js` : les sons et la musique
- `sw.js`, `manifest.webmanifest` : l'installation et le jeu hors connexion

Polices : Baloo 2 et Londrina Solid (SIL Open Font License).
