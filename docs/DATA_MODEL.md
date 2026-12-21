# Modèle de données de SELAH

Version 1, 21 décembre 2026. Les schémas complets et commentés font foi :

- [schema/content.sql](schema/content.sql) : textes et contenus, en lecture seule
- [schema/user.sql](schema/user.sql) : données personnelles, sur l'appareil

## Le point délicat : la numérotation des versets

La Segond et la World English Bible ne numérotent pas toujours pareil. Exemples relevés sur eBible :

| Passage | Louis Segond 1910 | World English Bible |
|---|---|---|
| Psaume 3 | 9 versets, le titre est le verset 1 | 8 versets, titre non numéroté |
| Psaume 51 | 21 versets | 19 versets |
| Fin de Romains | 16.25-27 (numérotation de référence) | 14.24-26 |
| « Il se tint sur le sable de la mer » | Apocalypse 12.18 | Début de 13.1 |
| 3 Jean | 15 versets | 14 versets |

Enregistrer « Psaume 3.2 » comme favori donnerait donc un autre texte après un changement de langue.

**Solution** : chaque verset a un identifiant canonique, `livre × 1 000 000 + chapitre × 1 000 + verset`, fondé sur la numérotation anglaise courante. Le verset `0` désigne le titre d'un psaume. Chaque traduction garde sa propre numérotation pour l'affichage et la relie à cet identifiant. Passages, favoris et historique ne stockent que des identifiants canoniques.

Les correspondances de la Segond sont dans `data/versification/lsg1910.json`. Le build échoue si un verset n'a pas d'équivalent. Quatre versets sont vides dans la World English Bible, car absents des plus anciens manuscrits : Luc 17.36, Actes 8.37, 15.34 et 24.7.

## content.db

```mermaid
erDiagram
  bible_books ||--o{ bible_book_names : "nommé"
  bible_books ||--o{ bible_chapters : contient
  bible_chapters ||--o{ bible_verses : contient
  bible_translations ||--o{ bible_verse_texts : fournit
  bible_verses ||--o{ bible_verse_texts : "imprimé comme"
  bible_verses ||--o{ passages : délimite
  passages ||--o{ passage_commentaries : "expliqué par"
  discovery_paths ||--o{ discovery_path_texts : "présenté par"
  discovery_paths ||--o{ discovery_path_items : ordonne
  passages ||--o{ discovery_path_items : "utilisé dans"
```

| Table | Rôle |
|---|---|
| `bible_translations` | Traduction, licence, provenance, somme de contrôle |
| `bible_books`, `bible_book_names` | Les 66 livres et leurs noms par langue |
| `bible_chapters`, `bible_verses` | Structure canonique, indépendante des traductions |
| `bible_verse_texts` | Texte et numérotation affichée, par traduction |
| `passages` | Plage de lecture cohérente, découpée automatiquement ou rédigée |
| `passage_titles` | Titre d'un passage par langue : intertitre de la source, ou titre rédigé |
| `passage_commentaries` | Contexte, explication, idée essentielle, histoire, théologie. `status` vaut `draft` tant que personne n'a relu |
| `discovery_paths` et tables liées | Thèmes, grandes histoires et parcours guidés |

Par rapport à la liste de la vision, j'ajoute `bible_book_names`, `passages`, `passage_commentaries` et `discovery_path_texts`. Le texte biblique et les commentaires vivent dans des tables différentes : l'interface ne peut pas les mélanger par erreur.

## user.db

| Table | Rôle |
|---|---|
| `settings` | Une seule ligne : mode, accompagnement, langue de l'app, traduction, heures, rappels |
| `mode_states` | Un état par mode, conservé quand on en change |
| `discoveries` | Passage proposé pour chaque jour et créneau |
| `reading_events` | Historique des lectures |
| `favorites` | Passages gardés, sans lien avec l'historique |
| `passage_views` | Derniers passages ouverts |
| `path_enrollments` | Parcours commencés et terminés |

Il n'y a pas de clé étrangère entre les deux bases : une mise à jour du contenu ne peut pas casser un favori. Les notes personnelles (V2) seront ajoutées par une migration.

## Requêtes de référence

Texte d'un passage dans une traduction :

```sql
SELECT chapter, verse, text, layout
FROM bible_verse_texts
WHERE translation_id = :translation
  AND verse_start_id <= :end
  AND verse_end_id   >= :start
ORDER BY position;
```

Cette forme retrouve aussi les versets fusionnés. Sur environ 31 000 versets par traduction, elle prend 1,3 ms sur un Mac. À mesurer sur un téléphone d'entrée de gamme.

Lu et favori, indépendamment :

```sql
SELECT
  EXISTS (SELECT 1 FROM favorites
          WHERE verse_start_id = :start AND verse_end_id = :end AND deleted_at IS NULL) AS is_favorite,
  EXISTS (SELECT 1 FROM reading_events
          WHERE verse_start_id <= :start AND verse_end_id >= :end AND deleted_at IS NULL) AS is_read;
```

## Calculer la progression sans tromper

Rien n'est stocké : tout se déduit de `reading_events`, dans une fonction du domaine.

- **Passages découverts** : plages distinctes lues.
- **Chapitre lu** : tous ses versets sont couverts par l'union des lectures. Le titre (verset 0) ne compte pas.
- **Livre exploré** : au moins un passage lu. On affiche « 3 chapitres lus sur 28 », jamais « terminé » avant que tous le soient.
- **Parcours terminé** : tous ses passages ont été lus.
- Aucune série de jours n'est calculée ni stockée.

## Migrations

- `user.db` : `PRAGMA user_version`, migrations numérotées, chacune dans une transaction. On n'en modifie jamais une déjà publiée.
- `content.db` : pas de migration. Le nom du fichier porte la version du contenu (`content-0ca0d1be.db`, empreinte des sources) ; l'app copie la nouvelle base, l'ouvre, puis supprime l'ancienne.
- L'identifiant d'un passage publié ne change jamais. Si sa plage doit changer, on crée un nouveau passage.

## Vérifié

Les deux schémas ont été exécutés avec SQLite 3.45 sur des lignes d'essai : les cinq écarts de numérotation ci-dessus, le changement de mode, l'indépendance des favoris, le refus des doublons et des commentaires sans relecteur. L'import complet des deux traductions a été fait le 21 décembre 2026 : 31 219 identifiants, aucun verset sans correspondance. `npm test` vérifie des passages témoins et la conformité des schémas.
