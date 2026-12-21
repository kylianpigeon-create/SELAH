# Architecture technique de SELAH

Version 1, 21 décembre 2026. Périmètre : le MVP décrit dans [VISION.md](VISION.md).
Le modèle de données est détaillé dans [DATA_MODEL.md](DATA_MODEL.md).

## Vue d'ensemble

L'app n'a pas de serveur. Elle embarque deux bases SQLite :

| Base | Contenu | Accès | Cycle de vie |
|---|---|---|---|
| `content.db` | Textes bibliques, passages, commentaires, parcours | Lecture seule | Générée au build, remplacée à chaque version de l'app |
| `user.db` | Réglages, historique, favoris, progression | Lecture et écriture | Créée au premier lancement, évolue par migrations |

Cette séparation permet de corriger un commentaire ou d'ajouter une traduction sans jamais toucher aux données de la personne.

```
Sources USFM + contenus éditoriaux (repo)
        │  npm run build:content
        ▼
   content.db ──► dépôts de lecture ──┐
                                      ├──► domaine ──► écrans
   user.db ◄──► dépôts personnels ────┘        │
                                               └──► widget, rappels
```

## Stack

Versions constatées sur npm le 21 décembre 2026. Les paquets Expo s'installent avec `npx expo install`, qui choisit la version compatible avec le SDK.

| Besoin | Choix | Remarque |
|---|---|---|
| Base | Expo SDK 58, React Native, TypeScript strict | |
| Navigation | Expo Router | Liens profonds pour le widget et les rappels |
| Données | expo-sqlite | SQL direct dans des dépôts typés, sans ORM |
| État global | Zustand | Réglages en mémoire et état d'interface seulement |
| Rappels | expo-notifications | Notifications locales uniquement |
| Widget | expo-widgets | iOS et Android, sans code natif à écrire |
| Tests | Jest, jest-expo | |

Partage d'un verset : la carte (`src/components/VerseCard.tsx`, composant Figma « Carte de verset ») est dessinée une seconde fois hors de l'écran à 1080 px de large, puis capturée en JPEG. Deux dépendances pour cela : `react-native-view-shot` transforme une vue en image, `expo-sharing` ouvre la feuille de partage avec un fichier, ce que `Share` de React Native ne fait pas sur Android. Aucun accès au réseau ni aux photos.

Pas d'ORM : il y a une quinzaine de tables et peu de requêtes, une dépendance de plus n'apporterait pas assez.

Le widget ne fonctionne pas dans Expo Go. Le projet utilise donc des *development builds* dès le départ, et le README devra l'expliquer aux contributeurs.

## Organisation du dépôt

```
SELAH/
├── src/
│   ├── app/                Routes Expo Router, sans logique métier
│   ├── features/           today, reading, share, discover, favorites, journey, onboarding, settings, wallpaper
│   ├── components/         Design system (KP KIT)
│   ├── motion/             Ressorts, courbes et transitions du KP Kit pour Reanimated
│   ├── domain/             Règles pures : sélection, progression, références, créneaux
│   ├── database/           Ouverture des bases, migrations, dépôts
│   ├── services/           Passage du jour, widget, rappels
│   ├── widgets/            Widget de l'écran d'accueil
│   ├── stores/             Zustand
│   └── i18n/
├── data/
│   ├── bible/              Sources USFM
│   ├── books.psv           Livres, groupes, phrase de présentation
│   ├── versification/      Correspondances de numérotation par traduction
│   └── discovery-paths/    Histoires, thèmes, passages et commentaires
├── tools/build-content/    Génère assets/db/content.db
├── modules/app-icon/       Module Android : change l'icône de l'app (un alias de lanceur par icône ; Android retient le choix)
├── plugins/                Retire l'accès au réseau de la version publiée ; laisse le lanceur aux alias d'icône
├── scripts/build-apk.sh
├── docs/
└── tests/
```

Règle de dépendance : `src/app → features → domain`, et `features → database / services`. Le dossier `domain` n'importe ni React, ni Expo, ni SQLite. Ses règles se testent donc sans simulateur.

SQLite reste la source de vérité. Zustand ne garde jamais une copie des favoris ou de l'historique.

## Production du contenu

`npm run build:content` suit ces étapes :

1. Vérifier la somme de contrôle des sources.
2. Lire les fichiers USFM. Ce format est préféré au texte simple car il conserve les vers, les titres de psaumes et les « Pause » (la traduction de *selah* dans la Segond).
3. Appliquer les correspondances de numérotation.
4. Découper les chapitres en passages pour le mode « Dans l'ordre », selon les paragraphes de la source, avec des corrections manuelles possibles.
5. Ajouter les passages, commentaires et parcours rédigés.
6. Contrôler, puis écrire `content.db`.

Le build échoue si un verset n'a pas de correspondance, si un parcours cite un passage absent, ou si deux passages se chevauchent. Avec `--release`, il refuse aussi tout commentaire sans relecteur. Sans cette option, l'app affiche « Brouillon, pas encore relu. »

Sources :

| Traduction | Identifiant eBible | Statut constaté |
|---|---|---|
| Louis Segond 1910 | `fraLSG` | Domaine public |
| World English Bible, 66 livres | `engwebp` | Domaine public. Le nom est une marque : un texte modifié ne peut plus s'appeler ainsi |

L'identifiant `engweb` cité dans la vision ne donne plus accès à l'archive (erreur 404). `engwebp` est l'édition à 66 livres, la même liste de livres que la Segond.

## Choisir le passage du jour

Une fonction pure reçoit le mode, son état, l'historique récent et la date, puis renvoie une plage de versets.

| Mode | Règle |
|---|---|
| Dans l'ordre | Passage suivant le curseur. Il n'avance que lorsque le passage est lu |
| Un chapitre par jour | Même règle, au chapitre |
| Au hasard | Parmi les passages rédigés, hors ceux proposés depuis 60 jours. Si tous l'ont été, le plus ancien |
| Par thèmes | Premier passage non lu du thème choisi |
| Grandes histoires | Passage non lu suivant de l'histoire choisie |

- La proposition est enregistrée : elle ne change pas quand on rouvre l'app.
- Un créneau manqué n'est jamais réclamé. On ne montre que le créneau en cours.
- Si la personne change de mode, la proposition du jour est remplacée seulement si elle n'est pas encore lue. L'état des autres modes ne bouge pas.
- Le rythme est une liste d'heures (`slot_times`), indépendante du mode. « Toutes les deux heures » est traduit en liste d'heures à l'enregistrement.

## Fond d'écran (Android 9 et plus)

La personne choisit une photo et la hauteur du verset. SELAH dessine l'image et la pose sur l'écran de verrouillage seulement, avec `SET_WALLPAPER`, accordée à l'installation.

- `src/domain/dailyVerse.ts` prépare trente jours de versets : un verset par jour, le premier d'un passage d'abord, puis les suivants tant que le passage n'est pas lu. Le verset affiché ne change pas en cours de journée.
- `modules/lock-wallpaper/` garde le réglage et la photo, dessine et programme le réveil de la nuit. Il ne lit ni SQLite ni JavaScript : le verset change donc même si l'app reste fermée. Après trente jours sans ouverture, la liste reprend au début.
- Le réveil utilise `setAndAllowWhileIdle`, sans autorisation d'alarme exacte : Android peut le retarder. Un redémarrage, une mise à jour de l'app ou un changement d'heure relancent la vérification.
- Android ne laisse pas lire le fond actuel. SELAH ne peut donc ni le reprendre ni le rendre, et l'écran le dit avant l'activation.
- Si l'identifiant du fond n'est plus celui posé par SELAH, l'app n'y touche plus jusqu'à ce que la personne le demande.
- L'aperçu (`src/features/wallpaper/LockScreen.tsx`) et le dessin (`LockWallpaper.kt`) partagent les mêmes mesures, et l'aperçu reprend les lignes coupées par Android. Changer l'un oblige à changer l'autre.
- Le voile est le plus léger qui donne un contraste de 4,5 sous le verset.
- Photo et réglage sont dans `noBackupFilesDir` : ils ne partent pas dans la sauvegarde Google.

iOS ne permet à aucune app de changer le fond d'écran : la ligne y est masquée.

## Widget

L'app envoie au widget la référence, un extrait et le lien du passage. Le widget n'accède pas à SQLite.

| | iOS | Android |
|---|---|---|
| Mise à jour | Plusieurs jours programmés d'avance (`updateTimeline`) | Uniquement `updateSnapshot` |
| Conséquence | Change de passage même si l'app reste fermée | Change à l'ouverture de l'app |

Une tâche de fond peut rafraîchir Android, mais le système ne la lance que s'il y a du réseau et assez de batterie. Elle ne garantit donc rien hors ligne. Constat sur Android avec expo-widgets 58 : la police n'est pas transmise au widget, le texte y est donc dans la police du système et non en Lora.

Le widget Android affiche « Ton passage » plutôt que « Aujourd'hui », pour rester juste s'il date de la veille.

Pour les modes suivis, la programmation iOS répète le même passage tant qu'il n'est pas lu.

## Rappels

- Désactivés par défaut. L'autorisation est demandée quand la personne choisit une heure, jamais au lancement.
- Un rappel quotidien répété par créneau, au texte générique : rien à reprogrammer chaque jour.
- Pas d'alarme exacte sur Android : quelques minutes d'écart sont acceptables et cela évite une permission de plus.

## Accessibilité et langue

- Chaque texte biblique est annoncé comme tel au lecteur d'écran, avec sa référence. Les commentaires ont leur propre titre.
- Les écrans suivent la taille de texte du système, et la lecture reste utilisable en très grand.
- Interface en français et en anglais dès la structure. La traduction biblique se règle à part.

## Tests

| Niveau | Objet |
|---|---|
| Domaine | Sélection par mode, changement de mode, progression, changement d'heure et de fuseau |
| Contenu | Contrôles du build, passages témoins comparés dans les deux traductions |
| Base | Chaque migration depuis chaque version précédente, avec données |
| Écrans | Onboarding, lecture, favoris |
| Manuel | Widget et rappels sur appareils réels, mode avion, VoiceOver et TalkBack |

## Synchronisation future

Rien n'est construit en V1, mais trois choix évitent une refonte : identifiants UUID, dates de modification, suppressions marquées au lieu d'être effacées. Une synchronisation V3 échangerait ces lignes sans changer le fonctionnement local.

## Plan de réalisation

1. **Socle** : projet Expo, qualité de code, intégration continue, ouverture des deux bases.
2. **Contenu** : import des deux traductions, contrôles, découpage en passages.
3. **Lecture** : écran de passage, favoris, « lu ».
4. **Rendez-vous** : sélection par mode, Aujourd'hui, onboarding.
5. **Parcours** : historique et progression, Découvrir.
6. **Widget et rappels**, puis vérification sur appareils.

Le design system se définit avant l'étape 3.

## Décisions à prendre par Kylian

1. **Contenu des thèmes et histoires en V1.** Recommandation : livrer trois histoires et trois thèmes rédigés, au lieu d'attendre la V2. Sans eux, deux des cinq modes sont vides, et « Au hasard » n'a rien à proposer.
2. **Commentaires.** Qui rédige, qui relit ? C'est le plus gros travail du projet hors code. Un passage du mode « Dans l'ordre » sans commentaire affiche le texte seul, sans explication inventée.
3. **Licences.** Recommandation : MIT pour le code, CC BY 4.0 pour les commentaires.
4. **Rappels en V1.** Recommandation : inclure le rappel simple, puisque l'onboarding demande une heure. La personnalisation reste en V2.
