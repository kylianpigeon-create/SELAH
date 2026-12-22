# SELAH

Application mobile open source pour lire la Bible un verset à la fois, sans connaissance préalable. On l'ouvre, on lit le verset du jour, et un bouton en tire un autre au hasard. L'onglet Découvrir ouvre un chapitre entier, où l'on touche un verset pour le partager en image.

**État** : premières versions Android et iPhone. La sélection de versets (`data/verses.txt`) reste à relire avant toute publication.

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
- [Vision produit et technique](docs/VISION.md)
- [Architecture technique](docs/ARCHITECTURE.md)
- [Modèle de données](docs/DATA_MODEL.md)

## Sources

Louis Segond 1910 et World English Bible, domaine public, par [eBible.org](https://ebible.org). Néo-Crampon Libre, © 2022 Fraternité de Tibériade, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), par eBible.org : SELAH en retire les notes, les intertitres et les ajouts grecs, et ce texte reste sous cette licence quelle que soit celle du code. Polices Inter et Lora (SIL OFL 1.1), icônes Lucide (ISC). Licences du code et des commentaires à choisir.
