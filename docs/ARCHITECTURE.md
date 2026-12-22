# Architecture technique de SELAH

Version 1, 21 décembre 2026. Périmètre : le MVP décrit dans [VISION.md](VISION.md).
Le modèle de données est détaillé dans [DATA_MODEL.md](DATA_MODEL.md).

## Vue d'ensemble

L'app n'a pas de serveur. Elle embarque deux bases SQLite :

| Base | Contenu | Accès | Cycle de vie |
|---|---|---|---|
| `content.db` | Textes bibliques, versets proposés, passages | Lecture seule | Générée au build, remplacée à chaque version de l'app |
| `user.db` | Réglages, favoris, versets déjà vus | Lecture et écriture | Créée au premier lancement, évolue par migrations |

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
│   ├── features/           verse, discover, reading, share, favorites, settings, wallpaper
│   ├── components/         Design system (KP KIT)
│   ├── motion/             Ressorts, courbes et transitions du KP Kit pour Reanimated
│   ├── domain/             Règles pures : verset du jour, tirage au hasard, références
│   ├── database/           Ouverture des bases, migrations, dépôts
│   ├── services/           Widget, rappels, fond d'écran
│   ├── widgets/            Widget de l'écran d'accueil
│   ├── stores/             Zustand : réglages, verset à l'écran
│   └── i18n/
├── data/
│   ├── bible/              Sources USFM
│   ├── books.psv           Livres, groupes, phrase de présentation
│   ├── versification/      Correspondances de numérotation par traduction
│   ├── verses.txt          Versets proposés un par un
│   └── discovery-paths/    Histoires et commentaires rédigés, plus affichés
├── tools/build-content/    Génère assets/db/content.db
├── modules/app-icon/       Change l'icône de l'app (Android : un alias de lanceur par icône ; iOS : une icône alternative). Le système retient le choix
├── plugins/                Retire l'accès au réseau de la version publiée ; laisse le lanceur aux alias d'icône ; signe la version publiée ; iOS : ajoute l'icône blanche et retire les notifications à distance
├── scripts/                build-apk.sh, build-ios.sh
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
4. Découper les chapitres en passages, selon les paragraphes de la source : ils servent à « Lire autour ».
5. Ajouter les versets de `data/verses.txt`, dans un ordre mélangé mais fixe, puis les contenus rédigés.
6. Contrôler, puis écrire `content.db`.

Le build échoue si un verset n'a pas de correspondance, si un verset proposé n'est pas imprimé seul dans chacune des traductions, si un parcours cite un passage absent, ou si deux passages se chevauchent. Avec `--release`, il refuse aussi tout commentaire sans relecteur. L'app n'affiche plus ces commentaires depuis le 22 décembre 2026.

Sources :

| Traduction | Identifiant eBible | Statut constaté |
|---|---|---|
| Louis Segond 1910 | `fraLSG` | Domaine public |
| Néo-Crampon Libre | `francl` | © 2022 Fraternité de Tibériade, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Citer la source, signaler les changements, garder la même licence pour le texte |
| World English Bible, 66 livres | `engwebp` | Domaine public. Le nom est une marque : un texte modifié ne peut plus s'appeler ainsi |

L'identifiant `engweb` cité dans la vision ne donne plus accès à l'archive (erreur 404). `engwebp` est l'édition à 66 livres, la même liste de livres que la Segond.

La Néo-Crampon mêle au texte des notes et des intertitres d'éditeur, et comprend les livres deutérocanoniques et les ajouts grecs d'Esther et de Daniel. `tools/build-content/ncl.mjs` les écarte selon `data/versification/ncl.json`, sans réécrire le texte, sauf l'espace en trop après certaines apostrophes. L'écran « Sources et licences » le dit, et `content.credit()` ajoute la licence au nom de la traduction sur les cartes et les textes partagés.

## Choisir le verset

Il n'y a ni mode, ni rythme, ni progression : l'app s'ouvre sur un verset, sans questionnaire (demande de Kylian, 22 décembre 2026).

- **Verset du jour** : `verseOfDay(date)` prend le verset de rang « jour modulo nombre de versets » dans `daily_verses`. Rien n'est enregistré : l'app, le widget et le fond d'écran font le même calcul et tombent sur le même verset.
- **Un autre verset** : `drawVerse` tire au hasard parmi les 30 % de versets vus il y a le plus longtemps, ou jamais vus. La flèche revient au verset précédent. Le lendemain, l'accueil repart du verset du jour.
- **Lire autour** : ouvre le passage découpé qui contient le verset. Le verset garde sa couleur, le reste est en gris.
- **Découvrir** : les 66 livres en tableau périodique, puis le chapitre, affiché en entier : seul le tirage de l'accueil montre un verset isolé. Toucher un verset le surligne et propose de le garder ou d'en faire une image (`src/features/reading/ReadingScreen.tsx`, commun avec « Lire autour »). `src/domain/families.ts` range les livres en familles ; sur cinq colonnes, la Loi, la Poésie, les Grands prophètes et les Évangiles avec les Actes remplissent chacun une ligne. Les numéros affichés sont ceux de la traduction choisie : Malachie a 3 ou 4 chapitres.
- **D'où viennent les versets** : `data/verses.txt`, une sélection de versets compréhensibles seuls. Tirer dans toute la Bible donnerait souvent une généalogie ou une moitié de phrase. Pour en ajouter un, écrire sa référence en numérotation anglaise, puis `npm run build:content`.

## Fond d'écran (Android 9 et plus)

La personne choisit une photo et la hauteur du verset. SELAH dessine l'image et la pose sur l'écran de verrouillage seulement, avec `SET_WALLPAPER`, accordée à l'installation.

- `src/domain/dailyVerse.ts` prépare trente jours de versets : les mêmes que ceux de l'accueil. Tirer un autre verset dans l'app ne change pas le fond.
- `modules/lock-wallpaper/` garde le réglage et la photo, dessine et programme le réveil de la nuit. Il ne lit ni SQLite ni JavaScript : le verset change donc même si l'app reste fermée. Après trente jours sans ouverture, la liste reprend au début.
- Le réveil utilise `setAndAllowWhileIdle`, sans autorisation d'alarme exacte : Android peut le retarder. Un redémarrage, une mise à jour de l'app ou un changement d'heure relancent la vérification.
- Android ne laisse pas lire le fond actuel. SELAH ne peut donc ni le reprendre ni le rendre, et l'écran le dit avant l'activation.
- Si l'identifiant du fond n'est plus celui posé par SELAH, l'app n'y touche plus jusqu'à ce que la personne le demande.
- L'aperçu (`src/features/wallpaper/LockScreen.tsx`) et le dessin (`LockWallpaper.kt`) partagent les mêmes mesures, et l'aperçu reprend les lignes coupées par Android. Changer l'un oblige à changer l'autre.
- Le voile est le plus léger qui donne un contraste de 4,5 sous le verset.
- Photo et réglage sont dans `noBackupFilesDir` : ils ne partent pas dans la sauvegarde Google.

iOS ne permet à aucune app de changer le fond d'écran : la ligne y est masquée.

## Widget

L'app envoie au widget le verset du jour, sa référence et son lien. Le widget n'accède pas à SQLite.

| | iOS | Android |
|---|---|---|
| Mise à jour | Plusieurs jours programmés d'avance (`updateTimeline`) | Uniquement `updateSnapshot` |
| Conséquence | Change chaque nuit, même si l'app reste fermée, pendant 30 jours | Change à l'ouverture de l'app |

Une tâche de fond peut rafraîchir Android, mais le système ne la lance que s'il y a du réseau et assez de batterie. Elle ne garantit donc rien hors ligne. Constat sur Android avec expo-widgets 58 : la police n'est pas transmise au widget, le texte y est donc dans la police du système et non en Lora.

Le widget affiche « Ton verset » plutôt que « Verset du jour », pour rester juste s'il date : de la veille sur Android, ou de plus de 30 jours sans ouvrir l'app sur iOS.

Le dessin est écrit deux fois, avec Jetpack Compose (`SelahPassage.tsx`) et SwiftUI (`SelahPassage.ios.tsx`), pour les mêmes données.

## Rappels

- Désactivés par défaut. L'autorisation est demandée quand la personne active le rappel, jamais au lancement.
- Un seul rappel par jour, au texte générique : rien à reprogrammer chaque jour.
- Pas d'alarme exacte sur Android : quelques minutes d'écart sont acceptables et cela évite une permission de plus.

## Accessibilité et langue

- Chaque texte biblique est annoncé comme tel au lecteur d'écran, avec sa référence.
- Les écrans suivent la taille de texte du système, et la lecture reste utilisable en très grand.
- Interface en français et en anglais dès la structure. La traduction biblique se règle à part.

## Tests

| Niveau | Objet |
|---|---|
| Domaine | Verset du jour, tirage sans répétition, changement d'heure |
| Contenu | Contrôles du build, passages témoins comparés dans les deux traductions |
| Base | Chaque migration depuis chaque version précédente, avec données |
| Écrans | Verset, lecture autour, favoris |
| Manuel | Widget et rappels sur appareils réels, mode avion, VoiceOver et TalkBack |

## Signature

Android n'accepte une mise à jour que si elle est signée avec la même clé que l'app installée. La clé de SELAH n'est pas dans le dépôt :

- le fichier : `~/.selah-signing/selah-release.p12`, alias `selah` ;
- son mot de passe : dans le trousseau du Mac, élément `selah-signing`.

`npm run build:apk` les prend automatiquement. Sur une machine sans la clé, il signe avec la clé de développement et le dit : cet APK ne doit pas être publié. Si le fichier ou le mot de passe est perdu, il n'est plus possible de mettre à jour les apps installées. Il faut donc une copie des deux ailleurs que sur ce Mac.

Empreinte SHA-256 du certificat, à comparer avec `apksigner verify --print-certs` :
`0c871a1e04e18c7dad8f402731d61b1ce89cb32f7583db2d73e79ef8181b9ce8`

La version 0.1.0 est signée avec la clé de développement : il faut la désinstaller avant d'installer une version suivante.

## Installation sur iPhone

iOS n'installe que des apps signées avec un compte Apple. `npm run build:ipa` construit un `.ipa` sans signature : le télécharger sur un iPhone ne suffit pas. Les étapes pour l'installer sont dans le [guide d'installation](INSTALLATION.md#sur-iphone).

- **Avec un compte Apple gratuit** : un outil comme AltStore ou Sideloadly signe le fichier et l'installe depuis un ordinateur. La signature expire après 7 jours, puis se renouvelle de la même façon.
- **Depuis Xcode** : ouvrir `ios/SELAH.xcworkspace`, choisir son équipe pour les cibles `SELAH` et `ExpoWidgetsTarget`, puis lancer sur l'iPhone branché. Même durée de 7 jours avec un compte gratuit.
- **Pour une installation simple par d'autres personnes** : TestFlight ou l'App Store, avec le programme Apple Developer payant.

L'app et son widget se parlent par un groupe d'app (`group.com.kpstudio.selah`). Si l'outil d'installation change ce nom, le widget peut rester vide ; l'app, elle, fonctionne.

## Synchronisation future

Rien n'est construit en V1, mais trois choix évitent une refonte : identifiants UUID, dates de modification, suppressions marquées au lieu d'être effacées. Une synchronisation V3 échangerait ces lignes sans changer le fonctionnement local.

## Décisions à prendre par Kylian

1. **Licences.** Recommandation : MIT pour le code.
2. **Sélection des versets.** `data/verses.txt` n'a pas encore été relu : une relecture est souhaitable avant publication.
3. **Contenus rédigés.** Les 49 passages commentés ne sont plus affichés. Les garder pour plus tard, ou les retirer du dépôt.
