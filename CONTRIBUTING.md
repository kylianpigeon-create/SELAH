# Contribuer à SELAH

Merci de ton intérêt. SELAH montre un seul verset à la fois, sans rien demander avant : toute proposition doit garder cette simplicité.

## Avant de commencer

Pour un bug, ouvre une *issue* avec le modèle du téléphone, la version du système et les étapes pour le reproduire. Pour une nouvelle fonction, ouvre d'abord une *issue* : un réglage ou un choix de plus sera rarement accepté.

## Modifier le code

1. Installer le projet en suivant le [README](README.md#lancer-le-projet).
2. Lire l'[architecture](docs/ARCHITECTURE.md), en particulier la règle de dépendance entre les dossiers.
3. Vérifier avant de proposer : `npm run build:content`, `npm run typecheck` et `npm test`.
4. Pour un changement visible, joindre une capture sur Android et sur iPhone, ou préciser ce qui n'a pas été essayé.

`ios/` et `android/` sont générés et ignorés par git : un réglage natif passe par `app.json`, `plugins/` ou `modules/`. L'app doit rester hors ligne et sans compte.

## Proposer un verset

Ajouter sa référence dans `data/verses.txt`, en numérotation anglaise courante, puis lancer `npm run build:content`. Le verset doit se comprendre seul, sans connaître la Bible, et rester fidèle au sens de son contexte.

## Ajouter une traduction

Seulement si sa licence permet de la redistribuer dans une app. Donne la source et le texte de la licence dans l'*issue*.

## Licence des contributions

Les contributions au code sont publiées sous [licence MIT](LICENSE).
