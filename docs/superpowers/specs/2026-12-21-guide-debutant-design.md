# Rubik's Cube Guide : guide débutant (version 1)

Date : 21 décembre 2026. Statut : validé par le demandeur le 21 décembre 2026, réalisé.

Ce qui est marqué **(mon choix)** a été décidé par le concepteur, pas par le demandeur : c'est modifiable sans remettre en cause le reste.

## 1. Intention

Une application pour téléphone qui apprend à résoudre un Rubik's Cube 3×3, étape par étape, avec des explications très claires, simples et visuelles.

Le but n'est pas d'aller vite. Le but est d'**apprendre une méthode simple, pour réussir à finir n'importe quel cube, n'importe quand**, et à terme sans l'application.

La personne a un vrai cube mélangé dans les mains et le téléphone posé à côté.

### Objectifs
- Partir de n'importe quel cube mélangé et le finir en suivant l'application, sans aide extérieure.
- Apprendre à *reconnaître* sa situation, pas seulement à exécuter des mouvements.
- Pouvoir s'arrêter, reprendre, ou se repérer quand on est perdu.
- Fonctionner sans réseau une fois l'application ouverte une première fois.

### Hors de la version 1
- **La caméra.** Le demandeur la veut, dans une version suivante.
- **Les niveaux intermédiaire et expert.** Prévus pour la suite. Rien n'est affiché à leur sujet dans la version 1 (mon choix : pas de bouton « bientôt »).
- La saisie des couleurs à la main, le cube virtuel d'entraînement, le chronomètre, les scores, les comptes utilisateur, les autres langues que le français.

### Ce qui en ferait un échec, même si tout marche techniquement
- Des lettres de notation (R, U, F'…) à l'écran : **le demandeur n'en veut pas**.
- Devoir manipuler le cube de l'écran au doigt pour comprendre.
- Des pavés de texte.
- Être perdu au milieu d'une étape sans savoir quoi faire.

## 2. Contraintes
- PWA hébergée sur GitHub Pages, conçue pour téléphone.
- Dépôt : https://github.com/romigour/RubiksCubeGuide (public, vide au départ).
- **Une seule branche, `master`.** Donc pas de branche `gh-pages`.
- Interface et contenus en français, tutoiement, phrases courtes.
- Le langage et les outils sont laissés au concepteur.

## 3. Approches étudiées

### Déroulé du guide
| Approche | Pour | Contre |
|---|---|---|
| **Parcours guidé (retenu par le demandeur)** : l'application demande ce que tu vois, joue le mouvement, fait vérifier | On apprend à lire son cube, on n'est jamais seul | Au début, on peut se tromper de cas |
| Fiches à lire, une par étape | Rapide à consulter quand on connaît | On s'y perd en débutant |
| Cube virtuel d'entraînement | Ludique | Tourner un cube au doigt est moins naturel |

La lecture du cube par la caméra a été étudiée, puis repoussée par le demandeur.

### Style des écrans
Trois directions ont été maquettées : « notice de montage », « cube en grand », « couleur de l'étape ». **Le demandeur a retenu « couleur de l'étape »**, en demandant d'y ajouter la formule complète, sans lettres.

Référence visuelle : [`docs/maquettes/direction-c.png`](../../maquettes/direction-c.png), trois écrans : choix du cas, mouvement, formule longue. Version modifiable : https://claude.ai/artifact/34wVBiiqrbyiNycWUYy28V (privée).

### Dessin du cube (mon choix)
| Approche | Pour | Contre |
|---|---|---|
| **Three.js, cube maison** | Contrôle total de la flèche, du ralenti et des cases grisées ; réutilisable pour la suite | Un peu de code 3D à écrire |
| cubing.js, lecteur tout fait | Rapide à poser | Lourd, difficile de griser des cases, pensé pour la notation en lettres |
| Images fixes précalculées | Très léger | Pas d'animation, alors que c'est elle qui explique le geste |

## 4. La méthode enseignée

Méthode par couches, en 7 étapes. **Le centre jaune reste en haut du début à la fin** : on ne retourne jamais le cube, on le fait seulement pivoter comme une toupie.

**Vérifiée par simulation** ([`docs/verification-methode.mjs`](../../verification-methode.mjs)) : en appliquant uniquement les règles ci-dessous, 10 000 cubes mélangés sur 10 000 sont résolus (et 20 000 sur 20 000 avec une première version des règles). En moyenne, environ 225 mouvements et 20 cas à reconnaître par cube.

La notation en lettres ci-dessous sert **uniquement au code et à ce document**. Elle n'apparaît jamais à l'écran, ni dans les textes lus par un lecteur d'écran.

### Étape 1 : la croix blanche
**Partie A, la marguerite** : quatre pétales blancs autour du centre jaune. On ne regarde que les bords (pièces à deux couleurs). On cherche un blanc et on fait pivoter le cube jusqu'à l'avoir dans une de ces positions :

| Ce que je vois, sur la face devant moi | Avant de jouer | Mouvement |
|---|---|---|
| Blanc dans la rangée du milieu, à droite | tourner le dessus pour qu'il n'y ait pas de pétale à droite | `R` |
| Blanc dans la rangée du milieu, à gauche | idem, à gauche | `L'` |
| Bord du bas, blanc vers le sol | idem, devant | `F2` |
| Bord du bas, blanc face à moi | idem, devant | `F' U' R U` |
| Bord du haut, blanc face à moi | rien | `F U' R U` |
| Quatre pétales blancs | | partie A terminée |

**Partie B, la croix descend.** Pour chaque pétale : tourner le dessus jusqu'à ce que la couleur sur le côté du pétale soit celle du centre de la même face, tenir cette face devant soi, puis `F2`. Terminé quand il n'y a plus de pétale.
**Vérification** : croix blanche en dessous, et chaque branche a la couleur du centre voisin.

### Étape 2 : les coins blancs
**Préparer** : chercher en haut un coin qui a du blanc. L'amener au-dessus de sa place, entre les deux centres de ses deux autres couleurs, et tenir cette place devant à droite.

Formule unique : `R U R' U'`. L'endroit où se trouve le blanc donne le nombre exact de répétitions :

| Où est le blanc de ce coin ? | Mouvement |
|---|---|
| À droite | la formule, 1 fois |
| Sur le dessus | 3 fois |
| Devant | 5 fois |
| Aucun coin blanc en haut, mais un coin du bas est mal mis | tenir ce coin devant à droite, la formule 1 fois, puis recommencer |
| Le premier étage est complet | étape terminée |

### Étape 3 : la couronne du milieu
**Préparer** : chercher en haut un bord **sans jaune**, et tourner le dessus pour que sa couleur de côté rejoigne le centre de la même face, tenue devant soi.

| Ce que je vois | Mouvement |
|---|---|
| Sa couleur du dessus est celle de la face de droite : il va à droite | `U R U' R' U' F' U F` |
| Sa couleur du dessus est celle de la face de gauche : il va à gauche | `U' L' U L U F U' F'` |
| Tous les bords du haut ont du jaune, mais un bord du milieu est mal mis | le tenir devant à droite, jouer une fois « il va à droite », puis recommencer |
| Les deux étages sont complets | étape terminée |

### Étape 4 : la croix jaune
On ne regarde que le jaune sur le dessus, sans les coins. Formule unique : `F R U R' U' F'`, puis on regarde à nouveau (3 passages au plus).

| Ce que je vois | Placement |
|---|---|
| Un point | peu importe |
| Un angle | les deux branches vers le fond et vers la gauche |
| Une ligne | à l'horizontale |
| La croix | étape terminée |

### Étape 5 : aligner la croix jaune
**Préparer** : tourner le dessus jusqu'à ce qu'au moins deux branches aient sur le côté la couleur de leur centre (c'est toujours possible). Formule unique : `R U R' U R U2 R' U` (2 passages au plus).

| Ce que je vois | Placement |
|---|---|
| Deux branches bonnes, voisines | l'une au fond, l'autre à droite |
| Deux branches bonnes, face à face | peu importe |
| Les quatre sont bonnes | étape terminée |

### Étape 6 : placer les coins jaunes
Un coin est « bien placé » si ses trois couleurs sont celles des trois faces qu'il touche, **même s'il est mal tourné**. Formule unique : `U R U' L' U R' U' L` (3 passages au plus).

| Ce que je vois | Placement |
|---|---|
| Un seul coin bien placé | le tenir devant à droite |
| Aucun coin bien placé | peu importe |
| Les quatre sont bien placés | étape terminée |

### Étape 7 : tourner les coins jaunes
**Au début, une seule fois** : choisir comment tenir le cube, jaune en haut. **Ensuite, on ne le fait plus pivoter jusqu'à la fin.**

On traite les quatre coins l'un après l'autre, toujours à la place devant à droite. Formule unique : `R' D' R D`.

| Où est le jaune du coin devant à droite ? | Mouvement |
|---|---|
| Sur le dessus | rien, il est bon |
| À droite | la formule, 2 fois |
| Devant | 4 fois |

Après chaque coin : tourner **seulement le dessus**, d'un quart de tour vers la gauche. Après le quatrième, le dessus est revenu à sa place et le cube est fini.

Deux avertissements obligatoires, visibles avant et pendant l'étape : « Le bas de ton cube va sembler se défaire, c'est normal » et « Ne fais tourner que le dessus, garde le cube dans la même position ».

## 5. Les écrans

### Accueil
Titre, un gros bouton (« Commencer », ou « Reprendre à l'étape 4 » s'il y a une progression), un bouton « J'ai déjà commencé mon cube » (ouvre « Perdu ? ») et la liste des 7 étapes. Toutes les étapes sont ouvrables librement (mon choix : aucun verrou).

### Avant de commencer (première fois, passable, retrouvable depuis l'accueil)
Trois écrans courts :
1. Les centres ne bougent jamais : le centre donne la couleur de sa face.
2. Comment tenir le cube : jaune en haut, téléphone posé. Les couleurs des côtés peuvent être différentes de celles de l'écran.
3. Les gestes : les pictogrammes, avec leur phrase et le cube qui montre le mouvement.

### Une étape, dans l'ordre
1. **Le but** : un dessin du résultat attendu et deux phrases au plus.
2. **Prépare** (étape 1 partie B, étapes 2, 3 et 5) : ce qu'il faut chercher ou tourner avant de regarder les cas. Revient à chaque tour de boucle.
3. **Que vois-tu ?** : les cas sous forme de dessins, à toucher. Le cas « terminé » en fait partie. Un lien « Aucun de ces dessins » donne des conseils (jaune en haut ? fais pivoter le cube), puis propose « Perdu ? ».
4. **Place ton cube** : comment le tenir avant de jouer, avec un dessin. Absent quand le placement est « peu importe » ou déjà fait dans « Prépare ».
5. **Le mouvement** : un écran par mouvement (voir plus bas). Un demi-tour compte pour un seul mouvement. Quand la formule se répète, l'écran indique « fois 2 sur 3 ».
6. Retour à « Prépare » ou à « Que vois-tu ? ».
7. **Vérifie**, après le cas « terminé » : le dessin de l'état attendu. « C'est bon » passe à la suite, « Pas tout à fait » ramène aux cas.

**L'étape 1 a deux parties**, la marguerite puis la croix, chacune avec son but, ses cas et sa vérification. La croix a deux cas : « il reste un pétale » et « il n'y a plus de pétale ».

**L'étape 7 a son propre déroulé** : but et avertissements, prise en main du cube (une seule fois), puis quatre fois « où est le jaune ? », la formule, et le quart de tour du dessus, avec le repère « coin 2 sur 4 ». Il n'y a ni retour à « Place ton cube », ni choix du coin.

Après l'étape 7 : un écran de félicitations simple, avec « Recommencer avec un nouveau mélange » et « Mon cube n'est pas fini » (voir « Cube impossible »).

### L'écran de mouvement
- En haut, le cube 3D et une grosse flèche sur la partie qui tourne.
- **La formule complète, en pictogrammes** : le cube vu de face en petit, où une flèche épaisse remplace la rangée ou la colonne qui tourne, et une flèche ronde pour la face avant. Jusqu'à 6 mouvements sur une rangée ; au-delà, deux rangées de quatre. Le mouvement en cours est en bleu, les précédents sont estompés. Un demi-tour porte la mention « ×2 ». Toucher un pictogramme montre ce mouvement sur le cube, sans changer où on en est.
- Une phrase, par exemple « Monte la face droite d'un quart de tour ».
- Une astuce courte pour retenir, facultative, au plus une par formule, si la place le permet.
- « Revoir » et un très gros « C'est fait ! ».

Phrases des mouvements (mon choix) :

| Code | Phrase | Code | Phrase |
|---|---|---|---|
| `R` | Monte la face droite | `R'` | Descends la face droite |
| `L'` | Monte la face gauche | `L` | Descends la face gauche |
| `U` | Tourne le dessus vers la gauche | `U'` | Tourne le dessus vers la droite |
| `D` | Tourne le dessous vers la droite | `D'` | Tourne le dessous vers la gauche |
| `F` | Tourne la face avant vers la droite | `F'` | Tourne la face avant vers la gauche |

« d'un quart de tour » ou « d'un demi-tour » est toujours précisé dans la phrase. La face arrière n'est jamais utilisée.

### « Perdu ? » (accessible partout)
Au milieu d'une formule, deux choix d'abord (mon choix) :
- **« Reprendre où j'en étais »** : retour au mouvement en cours.
- **« Revenir au début de la formule »** : l'application fait rejouer à l'envers les mouvements déjà faits. Le cube retrouve l'état d'avant, et rien n'est perdu.

Sinon, ou si ça ne suffit pas : « Jusqu'où ton cube est-il fait ? ». Neuf dessins, de « rien » à « terminé », dans l'ordre des étapes, marguerite comprise. Toucher un dessin ouvre la bonne étape. Pour une formule ou une étape 7 commencée puis vraiment perdue, le texte dit honnêtement qu'il faut souvent reprendre à l'étape 1.

### Cube impossible
Un cube démonté et mal remonté ne peut pas être fini. Les signes sont : étape 4, une ou trois branches jaunes ; étape 6, exactement deux coins bien placés ; étape 7, le cube n'est pas fini après les quatre coins.

À l'étape 7, ce signe a **une cause bien plus fréquente : avoir fait pivoter le cube en cours d'étape** (en simulation, cette erreur empêche de finir 9 fois sur 10). L'application le dit d'abord, et propose de reprendre à l'étape 1. Elle ne parle de démonter le cube que si le problème revient. Aux étapes 4 et 6, l'explication se trouve derrière « Aucun de ces dessins ».

## 6. Apparence
- Direction « couleur de l'étape », telle que dans la maquette : fond plein écran, panneau blanc arrondi, gros boutons.
- Le fond indique l'étage construit (mon choix) : blanc cassé `#eae6da` pour les étapes 1 et 2, vert `#45cf86` pour l'étape 3, jaune `#ffcf0d` pour les étapes 4 à 7.
- Encre `#231d00`, bouton principal et flèches `#1c62d6`. Police Fredoka, embarquée dans l'application.
- Les cases sans importance pour l'étape en cours sont **grisées**, sur les dessins comme sur le cube 3D.
- Un seul thème, clair. Mode portrait, à partir de 360 × 640. Sur ordinateur, une colonne centrée de la largeur d'un téléphone.
- Zones à toucher de 44 px minimum, texte de 16 px minimum.

### Le cube 3D
- Vu de face, légèrement d'en haut et de la droite, comme sur la maquette. Vue en miroir pour la formule « il va à gauche ». L'angle ne change jamais au milieu d'une formule.
- À l'arrivée sur un mouvement : une courte pause, le quart de tour joué lentement, deux fois, puis le cube reste sur le résultat. « Revoir » le rejoue.
- On ne peut pas le faire tourner au doigt.
- Il montre l'état exact produit par le cas choisi et les mouvements déjà faits, avec les cases inconnues grisées. Aux étapes 2 et 7, la position du blanc ou du jaune fait partie du cas, donc le coin suivi est toujours juste.
- Si le téléphone demande de réduire les animations : pas de lecture automatique, l'image montre la partie à moitié tournée et la flèche ; « Revoir » joue l'animation.
- Si la 3D n'est pas disponible, les pictogrammes et la phrase suffisent à continuer.

## 7. Technique (mon choix)
- **TypeScript, Vite, Preact** pour l'interface, **Three.js** pour le cube, **vite-plugin-pwa** pour l'installation et le hors ligne. Pas de serveur, pas de compte, aucune mesure d'audience.
- La machine de développement a Node 20.17. Les dernières versions de Vite, Vitest et vite-plugin-pwa demandent plus récent. On prend donc des versions compatibles : Vite 6.4, Vitest 3.2, vite-plugin-pwa 1.3.

### Découpage
| Partie | Rôle | Dépend de |
|---|---|---|
| Moteur | état d'un cube, application des mouvements | rien |
| Contenu | les guides, étapes, cas, formules et textes, sous forme de données | types du moteur |
| Détecteurs | pour un cube complet, quelle étape et quel cas ; servent aux tests, puis à la future caméra | moteur, contenu |
| Dessins | vues à plat et pictogrammes, calculés depuis l'état du cube, jamais dessinés à la main | moteur |
| Cube 3D | affiche un état et anime un mouvement | moteur |
| Parcours | enchaînement des écrans, progression | contenu |
| Écrans | affichage | tout le reste |

Les niveaux suivants seront d'autres guides dans « Contenu ». La caméra fournira un état de cube aux « Détecteurs », qui diront l'étape et le cas.

### Comportements
- **Progression** : la position exacte est gardée sur le téléphone (`localStorage`) : étape, partie, cas, répétition, mouvement, et numéro du coin à l'étape 7. On reprend au mouvement près, car au milieu d'une formule le cube ne ressemble à aucun dessin. À la reprise, l'application rappelle le dernier mouvement fait. Si le stockage est indisponible, l'application marche sans mémoire.
- **Écran allumé** : la mise en veille est bloquée pendant une étape quand le téléphone le permet, car les mains sont prises.
- **Bouton retour d'Android** : revient à l'écran précédent, ne ferme pas l'application par surprise. Une seule adresse, sans routes.
- **Mise à jour** : une nouvelle version s'installe au lancement suivant, jamais pendant une résolution.
- **Installation** : manifeste et icônes. L'invitation à installer reste celle du navigateur.
- **Adresse** : https://romigour.github.io/RubiksCubeGuide/, donc chemins relatifs à `/RubiksCubeGuide/`.

### Mise en ligne
À chaque envoi sur `master`, GitHub Actions lance les tests, construit le site et le met en ligne sur GitHub Pages, sans autre branche. Il faut une fois régler la source de Pages sur « GitHub Actions » dans le dépôt : à faire avec l'accord du demandeur.

## 8. Vérification
- **Moteur** : identités connues (par exemple `R U R' U'` répété 6 fois ne change rien).
- **Méthode** : un test suit le contenu réel de l'application sur 1 000 cubes mélangés, à graine fixe, et les résout tous. Il échoue si une formule, un cas ou un placement est faux.
- **Dessins** : chaque dessin de cas est reconnu par le détecteur de ce même cas.
- **Aucune lettre de notation** dans les textes affichés ni dans les textes pour lecteur d'écran.
- **Parcours** : une étape complète, l'étape 7 et ses quatre coins, « Perdu ? », le retour au début d'une formule, la reprise après fermeture en pleine formule.
- **Sur un vrai téléphone**, avec un vrai cube : installation, mode avion, lisibilité téléphone posé, fluidité.

**Réussi quand** le demandeur part d'un cube mélangé et le finit en suivant l'application, sans aide extérieure.

## 9. Laissé au constructeur
- La rédaction exacte des textes, dans le ton décrit.
- Les durées et courbes d'animation, l'icône de l'application, le détail des écrans non maquettés, dans le style de la direction retenue.
- L'organisation des fichiers et les bibliothèques de test.
