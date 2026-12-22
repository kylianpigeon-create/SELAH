# Installer SELAH

- [Sur Android](#sur-android) : quelques minutes, depuis le téléphone.
- [Sur iPhone](#sur-iphone) : avec un ordinateur et un compte Apple, à renouveler tous les 7 jours.

Le dépôt est privé : il faut être connecté à un compte GitHub qui y a accès pour télécharger les fichiers.

## Sur Android

Il faut Android 7 ou plus récent et un processeur 64 bits (arm64).

1. Sur le téléphone, ouvrir la [version 0.1.1](https://github.com/kylianpigeon-create/SELAH/releases/tag/v0.1.1) et télécharger `SELAH-0.1.1.apk`, sous « Assets ».
2. Ouvrir le fichier téléchargé.
3. Si Android le bloque, autoriser l'installation d'applications depuis le navigateur ou le gestionnaire de fichiers utilisé, puis revenir en arrière.
4. Toucher « Installer », puis « Ouvrir ».

### Mettre à jour

Installer la nouvelle version par-dessus l'ancienne : les favoris et les réglages sont conservés.

Seule exception, la version 0.1.0 : elle était signée avec une autre clé. Il faut la désinstaller d'abord, ce qui efface les favoris et les réglages.

## Sur iPhone

Il faut iOS 16.4 ou plus récent, un ordinateur (Mac ou Windows), un câble et un compte Apple, même gratuit.

iOS n'installe que des apps signées avec un compte Apple, et le fichier de SELAH ne l'est pas. L'ouvrir sur l'iPhone ne suffit donc pas : un outil comme [Sideloadly](https://sideloadly.io) le signe avec ton compte, puis l'installe. Sideloadly n'est lié ni à SELAH ni à Apple, et il demande ton compte Apple pour signer l'app.

> Cette installation n'a pas encore été essayée sur un vrai iPhone : SELAH a été testée sur le simulateur.

### Installer

1. Sur l'ordinateur, ouvrir la [version iPhone 0.1.1](https://github.com/kylianpigeon-create/SELAH/releases/tag/v0.1.1-ios) et télécharger `SELAH-0.1.1.ipa`, sous « Assets ».
2. Installer Sideloadly. Sur Windows, il lui faut aussi iTunes et iCloud dans leur version téléchargée sur le site d'Apple, pas celle du Microsoft Store.
3. Brancher l'iPhone, le déverrouiller et faire confiance à l'ordinateur.
4. Glisser `SELAH-0.1.1.ipa` dans Sideloadly, saisir son compte Apple et lancer l'installation. Ne pas activer l'option qui retire les extensions : elle supprimerait le widget.
5. Sur l'iPhone, ouvrir Réglages › Général › VPN et gestion de l'appareil, toucher son compte Apple et lui faire confiance.
6. Ouvrir Réglages › Confidentialité et sécurité › Mode développeur, l'activer et redémarrer l'iPhone.
7. Ouvrir SELAH.

### Tous les 7 jours

Avec un compte Apple gratuit, l'app cesse de s'ouvrir au bout de 7 jours. Refaire l'étape 4 avec le même compte Apple, sans désinstaller l'app, car la désinstaller efface les favoris. Sideloadly peut aussi la renouveler seul quand l'iPhone est branché ou sur le même Wi-Fi que l'ordinateur.

Un compte gratuit permet 3 apps installées de cette façon à la fois.

[AltStore Classic](https://faq.altstore.io) est une autre possibilité, avec les mêmes limites.

### Si quelque chose ne marche pas

| Problème | Que faire |
|---|---|
| « Développeur non approuvé » | Refaire l'étape 5 |
| L'iPhone demande le mode développeur | Refaire l'étape 6 |
| L'app ne s'ouvre plus après une semaine | La signature a expiré : voir « Tous les 7 jours » |
| Le widget reste vide | Ouvrir l'app une fois. S'il reste vide, l'outil a sans doute changé l'identifiant qui relie le widget à l'app ; le reste de l'app fonctionne |

## Vérifier le fichier téléchargé

Facultatif : comparer l'empreinte SHA-256 du fichier avec celle indiquée sur sa page de version.
