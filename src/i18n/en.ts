import type { Dictionary } from './fr';


export const en: Dictionary = {
  common: { back: 'Back', undo: 'Undo', retry: 'Try again' },
  tabs: { index: 'Verse', discover: 'Discover', favorites: 'Favourites' },
  verse: {
    daily: 'Verse of the day', other: 'A verse', another: 'Another verse', previous: 'Previous verse', around: 'Read around it', share: 'Share',
    bibleText: (ref) => `Bible text, ${ref}`,
  },
  discover: {
    old: 'Old Testament', new: 'New Testament', oldDetail: 'Before Jesus', newDetail: 'Jesus and the first Christians',
    families: { law: 'The Law', history: 'History', poetry: 'Poetry and wisdom', major: 'Major prophets', minor: 'Minor prophets', gospels: 'Gospels and Acts', letters: 'Letters and Revelation' },
    chapters: 'Choose a chapter', verses: 'Choose a verse', chapter: (n) => `Chapter ${n}`, verse: (n) => `Verse ${n}`,
  },
  error: { title: 'The texts could not be opened.', text: 'Your favourites are safe. If this happens again, reinstall the latest version without deleting the app.' },
  share: {
    title: 'Share a verse', verse: 'Verse', formats: { post: 'Post', story: 'Story' }, backgrounds: { color: 'Colour', white: 'White' },
    format: 'Image format', background: 'Card background', image: 'Share the image', text: 'Share as text', card: (ref, text) => `Card preview. ${text} ${ref}`,
    error: 'The image could not be created. Try again, or share the verse as text.',
  },
  favorites: { emptyTitle: 'Keep the verses you like here.', emptyText: 'Tap the heart under a verse to find it here again.', emptyAction: 'Read a verse', add: 'Add to favourites', remove: 'Remove from favourites', removed: 'Removed from favourites' },
  settings: {
    title: 'Settings', reminder: 'Reminder', off: 'Off', language: 'App language', translation: 'Translation', theme: 'Theme', icon: 'App icon', icons: { color: 'Colour', white: 'White' }, iconNote: 'The new icon appears when you leave the app.', about: 'About', sources: 'Sources and licences', code: 'Source code', credit: 'Designed and developed by Kylian PIGEON',
    languages: { fr: 'Français', en: 'English' }, translationDetails: { ncl: 'Modernised French, Catholic tradition' }, translationNote: 'Your favourites stay the same in every translation.', remindMe: 'Remind me', stopReminding: 'Stop reminding me', time: 'Time', reminderNote: 'A quiet message, once a day.',
    deniedTitle: 'Notifications are turned off for SELAH.', deniedText: (w) => `Allow them in the phone settings to receive the ${w} reminder.`, openSystem: 'Open phone settings', reminderOn: (w) => `Reminder at ${w}`, reminderOff: 'Reminder off',
  },
  wallpaper: {
    title: 'Wallpaper', off: 'Off', on: 'On', replacedShort: 'Replaced',
    headline: 'The verse of the day on your lock screen', intro: 'Choose a photo and place the verse where you want. SELAH changes it every day.',
    warning: 'Your current wallpaper will be replaced. SELAH cannot give it back, so keep the photo.',
    pick: 'Choose a photo', landscape: 'Use the SELAH landscape', photo: 'Photo', sources: { photo: 'Your photo', selah: 'SELAH landscape' }, text: 'Text',
    note: "The verse of the day changes overnight, sometimes a little later when the phone is saving battery. Several notifications can cover it.",
    move: 'Move the verse', stop: 'Stop changing my wallpaper', stopped: 'Your wallpaper stays as it is.',
    replacedTitle: 'Your phone is showing another wallpaper.', replacedText: 'A theme or another setting replaced it. SELAH leaves it alone until you put the verse back.', restore: 'Put the verse back',
    hint: 'Drag the verse up or down.', size: 'Size', sizes: { small: 'Small', medium: 'Medium', large: 'Large' },
    align: 'Position', aligns: { left: 'Left', center: 'Centre', right: 'Right' }, tone: 'Colour', tones: { light: 'Light', dark: 'Dark' },
    use: 'Use this wallpaper', done: 'The verse is on your lock screen.', clockZone: 'Clock and notifications', shortcutZone: 'Shortcuts and fingerprint',
    closeTitle: 'The verse sits under the clock.', closeText: 'The time will be drawn over it and the beginning will be hard to read.', lower: 'Move it below the clock', leave: 'Leave it here',
    preview: (ref) => `Lock screen preview, ${ref}`, up: 'Move up', down: 'Move down',
    error: 'The wallpaper could not be changed. Try again, or choose another photo.',
  },
  sources: {
    lsg: 'French text, public domain. Source: eBible.org.',
    ncl: 'Sainte Bible néo-Crampon Libre, a modernised Crampon translation in French. © 2022 Fraternité de Tibériade, under the Creative Commons BY-SA 4.0 licence (creativecommons.org/licenses/by-sa/4.0). Source: eBible.org. SELAH shows only the text of the 66 books: notes, headings and the Greek additions to Esther and Daniel are left out, and some spacing is corrected. The Fraternité de Tibériade has not endorsed these changes.',
    web: 'English text, public domain. Source: eBible.org.',
    fonts: 'Fonts', fontsText: 'Inter and Lora, under the SIL Open Font License 1.1.', icons: 'Icons', iconsText: 'Lucide, under the ISC licence.',
  },
  notification: { channel: 'Reading reminder', title: 'Your verse of the day is here.', body: 'Take a moment to read it.' },
  widget: { title: 'Your verse' },
};
