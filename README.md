# SELAH

Application mobile open source pour lire la Bible un verset à la fois, sans connaissance préalable. On l'ouvre, on lit le verset du jour, et un bouton en tire un autre au hasard. L'onglet Découvrir ouvre un chapitre entier, où l'on touche un verset pour le partager en image.

**État** : premières versions Android et iPhone. La sélection de versets (`data/verses.txt`) est encore en cours de relecture.

Sans compte, sans serveur et sans accès au réseau : sur Android, la version publiée ne demande pas la permission Internet.

## Versets proposés

`data/verses.txt` contient les versets que l'app peut afficher, choisis parce qu'ils se comprennent seuls. Le reste de la Bible est embarqué et sert à « Lire autour ».

## Installer l'app

Le [guide d'installation](docs/INSTALLATION.md) explique les étapes sur Android et sur iPhone.

## Lancer le projet

Il faut Node 24 ou plus, Android Studio pour Android, Xcode et CocoaPods pour iOS, et un émulateur ou un téléphone. Le widget ne fonctionne pas dans Expo Go : l'app se lance donc en version de développement.

```bash
npm install
npm run build:content
npm run android   # ou : npm run ios
```

| Commande | Effet |
|---|---|
| `npm run build:content` | Génère la base des textes à partir de `data/` |
| `npm run typecheck`, `npm test` | Vérifie les types, le domaine et les données |
| `npm run build:apk` | Construit un APK de test dans `dist/` |
| `npm run build:ipa` | Construit un fichier pour iPhone dans `dist/`, à signer au moment de l'installer ([explications](docs/ARCHITECTURE.md#installation-sur-iphone)) |

## Documentation

- [Guide d'installation](docs/INSTALLATION.md)
- [Vision du produit](docs/VISION.md)
- [Architecture technique](docs/ARCHITECTURE.md)
- [Modèle de données](docs/DATA_MODEL.md)

## Contribuer

Le [guide de contribution](CONTRIBUTING.md) explique comment signaler un bug, modifier le code ou proposer un verset. Pour une faille, voir [SECURITY.md](SECURITY.md).

## Licences et sources

| Élément | Licence |
|---|---|
| Code | [MIT](LICENSE) |
| Louis Segond 1910, World English Bible | Domaine public, par [eBible.org](https://ebible.org) |
| Néo-Crampon Libre | © 2022 Fraternité de Tibériade, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), par eBible.org |
| Polices Inter et Lora | SIL Open Font License 1.1 |
| Icônes Lucide | ISC |
| Nom, logo et visuels de SELAH (`assets/brand/`) | © Kylian Pigeon, tous droits réservés |

SELAH retire de la Néo-Crampon les notes, les intertitres et les ajouts grecs. Ce texte garde sa licence, quelle que soit celle du code.

Les animations s'inspirent de [Transitions.dev](https://transitions.dev), de Jakub Antalik.
