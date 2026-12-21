# SELAH

Application mobile open source pour découvrir la Bible à son rythme, un peu chaque jour, sans connaissance préalable.

**État** : première version Android. Les 49 commentaires sont des brouillons à relire avant toute publication.

Sans compte, sans serveur et sans accès au réseau : la version publiée ne demande pas la permission Internet.

## Lancer le projet

Il faut Node 24 ou plus, Android Studio et un émulateur ou un téléphone. Le widget ne fonctionne pas dans Expo Go : l'app se lance donc en version de développement.

```bash
npm install
npm run build:content
npm run android
```

| Commande | Effet |
|---|---|
| `npm run build:content` | Génère la base des textes à partir de `data/` |
| `npm run typecheck`, `npm test` | Vérifie les types, le domaine et les données |
| `npm run build:apk` | Construit un APK de test dans `dist/` |

## Documentation

- [Vision produit et technique](docs/VISION.md)
- [Architecture technique](docs/ARCHITECTURE.md)
- [Modèle de données](docs/DATA_MODEL.md)

## Sources

Louis Segond 1910 et World English Bible, domaine public, par [eBible.org](https://ebible.org). Polices Inter et Lora (SIL OFL 1.1), icônes Lucide (ISC). Licences du code et des commentaires à choisir.
