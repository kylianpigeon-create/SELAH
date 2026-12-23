# Contribuer à SELAH

Merci de ton intérêt. SELAH montre un seul verset à la fois, sans rien demander avant : toute proposition doit garder cette simplicité.

## Avant de commencer

Pour un bug, ouvre une *issue* avec le modèle du téléphone, la version du système et les étapes pour le reproduire. Pour une nouvelle fonction, ouvre d'abord une *issue* : un réglage ou un choix de plus sera rarement accepté.

## Lancer le projet

Il faut Node 24 ou plus, Android Studio pour Android, Xcode et CocoaPods pour iOS, et un émulateur ou un téléphone. Le widget ne fonctionne pas dans Expo Go : l'app se lance en version de développement.

```bash
npm install
npm run build:content
npm run android   # ou : npm run ios
```

| Commande | Effet |
|---|---|
| `npm run build:content` | Génère la base des textes à partir de `data/` |
| `npm run typecheck`, `npm test` | Vérifie les types, le domaine et les données |
| `npm run build:apk` | Construit un APK dans `dist/` |
| `npm run build:ipa` | Construit un fichier pour iPhone dans `dist/` ([explications](docs/ARCHITECTURE.md#installation-sur-iphone)) |

Documentation : [vision du produit](docs/VISION.md), [architecture](docs/ARCHITECTURE.md), [modèle de données](docs/DATA_MODEL.md).

## Modifier le code

1. Lancer le projet.
2. Lire l'[architecture](docs/ARCHITECTURE.md), en particulier la règle de dépendance entre les dossiers.
3. Vérifier avant de proposer : `npm run build:content`, `npm run typecheck` et `npm test`.
4. Pour un changement visible, joindre une capture sur Android et sur iPhone.

`ios/` et `android/` sont générés et ignorés par git : un réglage natif passe par `app.json`, `plugins/` ou `modules/`. L'app doit rester hors ligne et sans compte.

## Proposer un verset

Ajouter sa référence dans `data/verses.txt`, en numérotation anglaise courante, puis lancer `npm run build:content`. Le verset doit se comprendre seul, sans connaître la Bible, et rester fidèle au sens de son contexte.

## Ajouter une traduction

Seulement si sa licence permet de la redistribuer dans une app. Donne la source et le texte de la licence dans l'*issue*.

## Licence des contributions

Les contributions au code sont publiées sous [licence MIT](LICENSE). Pour une faille de sécurité, voir [SECURITY.md](SECURITY.md).
