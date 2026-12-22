export const fr = {
  common: { back: 'Retour', undo: 'Annuler', retry: 'Réessayer' },
  tabs: { index: 'Verset', discover: 'Découvrir', favorites: 'Favoris' },
  verse: {
    daily: 'Verset du jour', other: 'Un verset', another: 'Un autre verset', previous: 'Verset précédent', around: 'Lire autour', share: 'Partager',
    bibleText: (ref: string) => `Texte biblique, ${ref}`,
  },
  discover: {
    old: 'Ancien Testament', new: 'Nouveau Testament', oldDetail: 'Avant Jésus', newDetail: 'Jésus et les premiers chrétiens',
    families: { law: 'La Loi', history: 'Histoire', poetry: 'Poésie et sagesse', major: 'Grands prophètes', minor: 'Petits prophètes', gospels: 'Évangiles et Actes', letters: 'Lettres et Apocalypse' },
    chapters: 'Choisis un chapitre', verses: 'Choisis un verset', chapter: (n: number) => `Chapitre ${n}`, verse: (n: number) => `Verset ${n}`,
  },
  error: { title: "Les textes n'ont pas pu s'ouvrir.", text: "Tes favoris sont intacts. Si le problème revient, réinstalle la dernière version sans supprimer l'app." },
  share: {
    title: 'Partager un verset', verse: 'Verset', formats: { post: 'Publication', story: 'Story' }, backgrounds: { color: 'Colorée', white: 'Blanche' },
    format: "Format de l'image", background: 'Fond de la carte', image: "Partager l'image", text: 'Partager en texte', card: (ref: string, text: string) => `Aperçu de la carte. ${text} ${ref}`,
    error: "L'image n'a pas pu être créée. Réessaie, ou partage le verset en texte.",
  },
  favorites: { emptyTitle: 'Garde ici les versets que tu aimes.', emptyText: 'Touche le cœur sous un verset pour le retrouver ici.', emptyAction: 'Lire un verset', add: 'Ajouter aux favoris', remove: 'Retirer des favoris', removed: 'Retiré des favoris' },
  settings: {
    title: 'Réglages', reminder: 'Rappel', off: 'Coupé',
    language: "Langue de l'app", translation: 'Traduction', theme: 'Thème', icon: "Icône de l'app", icons: { color: 'Colorée', white: 'Blanche' }, iconNote: "La nouvelle icône apparaît quand tu quittes l'app.", about: 'À propos', sources: 'Sources et licences', code: 'Code source', credit: 'Conçu et développé par Kylian PIGEON',
    languages: { fr: 'Français', en: 'English' }, translationDetails: { ncl: 'Français modernisé, tradition catholique' } as Record<string, string>, translationNote: 'Tes favoris restent les mêmes dans chaque traduction.',
    remindMe: 'Me le rappeler', stopReminding: 'Ne plus me le rappeler', time: 'Heure', reminderNote: 'Un message discret, une fois par jour.',
    deniedTitle: 'Les notifications sont coupées pour SELAH.', deniedText: (when: string) => `Autorise-les dans les réglages du téléphone pour recevoir le rappel de ${when}.`, openSystem: 'Ouvrir les réglages du téléphone',
    reminderOn: (when: string) => `Rappel à ${when}`, reminderOff: 'Rappel coupé',
  },
  wallpaper: {
    title: "Fond d'écran", off: 'Désactivé', on: 'Activé', replacedShort: 'Remplacé',
    headline: 'Le verset du jour sur ton écran de verrouillage', intro: 'Choisis une photo et place le verset où tu veux. SELAH le change chaque jour.',
    warning: 'Ton fond actuel sera remplacé. SELAH ne pourra pas te le rendre : garde sa photo.',
    pick: 'Choisir une photo', landscape: 'Prendre le paysage de SELAH', photo: 'Photo', sources: { photo: 'Ta photo', selah: 'Paysage de SELAH' }, text: 'Texte',
    note: 'Le verset du jour change dans la nuit, parfois un peu plus tard si le téléphone économise la batterie. Plusieurs notifications peuvent le recouvrir.',
    move: 'Déplacer le verset', stop: 'Ne plus changer mon fond', stopped: 'Ton fond reste tel quel.',
    replacedTitle: 'Ton téléphone affiche un autre fond.', replacedText: "Un thème ou un autre réglage l'a remplacé. SELAH n'y touche plus tant que tu ne remets pas le verset.", restore: 'Remettre le verset',
    hint: 'Fais glisser le verset vers le haut ou le bas.', size: 'Taille', sizes: { small: 'Petite', medium: 'Moyenne', large: 'Grande' },
    align: 'Position', aligns: { left: 'Gauche', center: 'Centre', right: 'Droite' }, tone: 'Couleur', tones: { light: 'Claire', dark: 'Sombre' },
    use: 'Utiliser ce fond', done: 'Le verset est sur ton écran de verrouillage.', clockZone: 'Horloge et notifications', shortcutZone: 'Raccourcis et empreinte',
    closeTitle: "Le verset passe sous l'horloge.", closeText: "L'heure sera écrite par-dessus et le début sera difficile à lire.", lower: "Le descendre sous l'horloge", leave: 'Laisser ici',
    preview: (ref: string) => `Aperçu de l'écran de verrouillage, ${ref}`, up: 'Monter', down: 'Descendre',
    error: "Le fond d'écran n'a pas pu être changé. Réessaie, ou choisis une autre photo.",
  },
  sources: {
    lsg: 'Texte français, domaine public. Source : eBible.org.',
    ncl: "Sainte Bible néo-Crampon Libre, modernisation de la traduction Crampon. © 2022 Fraternité de Tibériade, sous licence Creative Commons BY-SA 4.0 (creativecommons.org/licenses/by-sa/4.0). Source : eBible.org. SELAH n'affiche que le texte des 66 livres : les notes, les intertitres et les ajouts grecs d'Esther et de Daniel sont retirés, quelques espaces sont corrigées. Ces changements n'engagent pas la Fraternité de Tibériade.",
    web: 'Texte anglais, domaine public. Source : eBible.org.',
    fonts: 'Polices', fontsText: 'Inter et Lora, sous licence SIL Open Font License 1.1.', icons: 'Icônes', iconsText: 'Lucide, sous licence ISC.',
  },
  notification: { channel: 'Rappel de lecture', title: 'Ton verset du jour est là.', body: 'Prends un instant pour le lire.' },
  widget: { title: 'Ton verset' },
};

export type Dictionary = typeof fr;
