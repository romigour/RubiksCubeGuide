# Rubik's Cube Guide : niveaux Intermédiaire et Expert

Date : 22 décembre 2026. Statut : validé par le demandeur le 22 décembre 2026 (« Ça me va », expert complet).

Complète la [conception du guide débutant](2026-12-21-guide-debutant-design.md), dont toutes les règles restent valables : français, tutoiement, phrases courtes, **aucune lettre de notation à l'écran**, jaune toujours en haut, un mouvement par écran, cases sans importance grisées, face arrière jamais utilisée. **(mon choix)** signale ce que le concepteur a décidé.

## 1. Intention
Une fois le débutant acquis, finir son cube avec moins de mouvements, toujours en reconnaissant sa situation sur un dessin. Le but reste d'apprendre, pas de battre un chronomètre.

**Hors de cette version** : le chronomètre, l'entraînement à une formule isolée, un formulaire à parcourir, la caméra.

**Ce qui en ferait un échec** : une page de 57 dessins ; une progression mélangée entre niveaux ; perdre la progression déjà enregistrée sur le téléphone ; un guide débutant modifié.

## 2. Approches étudiées
| Approche | Pour | Contre |
|---|---|---|
| **Expert complet (retenu)** : 41 cas de paires, 57 formules de face jaune, 21 de dernier étage | La vraie méthode ; l'application montre tout, on apprend petit à petit | Beaucoup de contenu à prouver |
| Expert allégé : face jaune en deux fois | Environ 50 formules de moins | Quelques mouvements de plus |

Choisir un cas parmi beaucoup : **questions en cascade, 8 dessins au plus à la fois (retenu)**, plutôt qu'une longue page ou une recherche.

## 3. Les méthodes
Simulées sur les mêmes 1 000 cubes, en prenant toujours la paire la plus courte : environ 160 mouvements au débutant, 80 à l'intermédiaire, un peu moins de 70 à l'expert.

### Intermédiaire, 6 étapes
1. **La croix blanche** : l'étape 1 du débutant, à l'identique.
2. **Les paires** : un coin blanc en haut, amené au-dessus de sa place (devant à droite), et son bord, en haut aussi. 24 cas : où est le blanc du coin (dessus, à droite, devant), puis où est le bord (4 places × 2 sens). Un bord coincé au milieu, ou un coin coincé en bas, remonte avec `R U R'`.
3. **La croix jaune** : point, angle, ligne ; une formule chacun, qui finit l'étape.
4. **Finir la face jaune** : 7 cas.
5. **Placer les coins** : des phares (deux coins de la même couleur sur un côté) sur un seul côté, ou aucun phare ; 2 formules.
6. **Placer les bords** : 4 cas.

Soit 16 formules pour les étapes 3 à 6.

### Expert, 4 étapes
1. **La croix blanche sans marguerite** : chaque bord blanc descend directement, ou remonte d'abord en haut.
2. **Les paires, tous les cas** : les 24, plus le bord déjà à sa place (6) et le coin déjà à sa place (11).
3. **La face jaune en une fois** : 57 cas. Questions : point, angle, ligne ou croix ; puis combien de coins jaunes ; puis le dessin. L'angle se tient au fond à gauche, la ligne à l'horizontale.
4. **Le dernier étage en une fois** : 21 cas. Questions : des phares sur combien de côtés ; puis, phares à gauche, la couleur du bord entre eux ; puis le dessin.

### Règles des paires qui évitent de tourner en rond
- **Bord coincé** : on met son coin blanc au fond à gauche avant de le faire remonter. Les deux pièces sont alors en haut, et la paire se joue au tour suivant.
- **Coin coincé** : on place un coin qui a du jaune au-dessus. Il y en a toujours un quand un coin blanc est en bas à une mauvaise place.

### Prise en main
Un dessin est montré comme on tient le cube pour répondre à la question. Si la formule demande une autre prise en main, l'écran « Place ton cube » dit de quel quart de tour pivoter et montre le résultat (mon choix).

### Deux nouveaux gestes
La colonne du milieu, et deux colonnes ensemble (à droite, ou à gauche). Les centres bougent alors pendant la formule et reviennent à la fin : le but de l'étape le dit.

## 4. Les écrans
- **Accueil** : trois boutons, Débutant, Intermédiaire, Expert. Une phrase, « Commencer » ou « Reprendre à l'étape N », et la liste des étapes changent avec le niveau. Aucun niveau n'est verrouillé. **Chaque niveau garde sa progression**, et l'application rouvre sur le dernier niveau choisi.
- **Que vois-tu ?** : une carte peut ouvrir une question plus précise. La réponse déjà donnée est rappelée. Retour revient à la question d'avant. « Aucun de ces dessins » propose aussi de revoir la réponse d'avant.
- **Le mouvement** : au-delà de 8 mouvements, la formule passe sur des rangées de six, trois au plus.
- Une formule qui finit la partie mène directement à « Vérifie », sans redemander ce qu'on voit (mon choix).
- **Perdu ?** : les repères sont ceux du niveau.
- **Les bases** : les gestes montrés sont ceux du niveau.

## 5. Technique
- Un guide reste une donnée. Un cas peut dire qu'il se reconnaît dans une autre prise en main ; une partie peut ranger ses cas sous des questions.
- Même clé de stockage, avec le niveau courant et la progression des autres en plus : ce qui est déjà sur le téléphone se relit comme une progression du débutant.

## 6. Vérification
- L'élève simulé finit 1 000 cubes par niveau, uniquement avec les écrans.
- Pour chaque niveau : 8 cartes au plus par question, chaque cas atteignable, chaque cas utilisé au moins une fois en simulation, dessin et réponse d'accord entre eux.
- 21 et 57 cas distincts au dernier étage et sur la face jaune, 41 pour les paires de l'expert.
- Une progression enregistrée par la version en ligne se reprend telle quelle.
- Les écrans tiennent en 360 × 640, y compris une formule de 18 mouvements.
