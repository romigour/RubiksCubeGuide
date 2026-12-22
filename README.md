# Rubik’s Cube Guide

Une application pour téléphone qui apprend à finir un Rubik’s Cube, étape par étape, avec des dessins et un cube animé. Pas besoin d’aller vite ni de connaître la notation : elle montre un mouvement à la fois.

**L’ouvrir : https://romigour.github.io/RubiksCubeGuide/**

## L’installer sur son téléphone

- **Android (Chrome)** : ouvrir l’adresse, menu ⋮, « Ajouter à l’écran d’accueil », puis « Installer ».
- **iPhone (Safari)** : ouvrir l’adresse, bouton Partager, « Sur l’écran d’accueil ».

Une fois ouverte une première fois, elle marche sans réseau. La progression reste sur le téléphone, rien n’est envoyé.

## Les trois niveaux

Le centre jaune reste toujours en haut. Chaque niveau garde sa propre progression.

| Niveau | Étapes | Formules | Mouvements, en moyenne |
| --- | --- | --- | --- |
| Débutant | 7 | 12 | 150 |
| Intermédiaire | 6 | 45 | 75 |
| Expert | 4 | 125 | 60 |

- **Débutant** : la croix, les coins blancs, la couronne du milieu, puis le dessus en quatre étapes.
- **Intermédiaire** : un coin et un bord descendent ensemble, puis une formule par étape.
- **Expert** : une croix sans détour, toutes les paires, puis deux formules pour finir. Quelques questions mènent au bon dessin.

Les tests suivent les écrans de l’application sur 1 000 cubes mélangés par niveau, et les finissent tous.

## La lancer sur son ordinateur

Il faut Node 20.17 ou plus récent.

```sh
npm install
npm run dev         # l’application, mise à jour à chaque modification
npm test            # les tests
npm run test:build  # construit le site et le contrôle
```

Chaque envoi sur `master` lance les tests, puis met le site en ligne.

- Ce que l’application doit faire : [le guide débutant](docs/superpowers/specs/2026-12-21-guide-debutant-design.md), [les niveaux](docs/superpowers/specs/2026-12-22-niveaux-design.md)
- Le contenu des guides (étapes, cas, textes) est dans [src/content](src/content) : `beginner.ts`, `intermediate.ts` et `expert.ts`.
