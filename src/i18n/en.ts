import type { Dictionary } from './fr';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const NUMBERS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen'];

export const en: Dictionary = {
  common: { back: 'Back', continue: 'Continue', undo: 'Undo', retry: 'Try again', done: 'Save', of: (a, b) => `${a} of ${b}`, minutes: (n) => `${n} min`, passages: (n) => plural(n, 'passage', 'passages') },
  tabs: { index: 'Today', discover: 'Discover', favorites: 'Favourites', journey: 'Journey' },
  modes: {
    stories: { title: 'The great stories', detail: 'The main accounts and people, explained. A good place to begin.' },
    themes: { title: 'By theme', detail: 'Forgiveness, peace, hope…' },
    in_order: { title: 'In Bible order', detail: 'From Genesis to Revelation, one passage after another.' },
    chapter: { title: 'One chapter a day', detail: 'A whole chapter each time.' },
    random: { title: 'At random', detail: 'Varied passages, with no recent repeats.' },
  },
  support: {
    essential: { title: 'Essential', detail: 'The text and its reference, nothing else.' },
    guided: { title: 'Guided', detail: 'The text, its context and a simple explanation. Recommended.' },
    deep: { title: 'In depth', detail: 'With the history of the time and theological pointers.' },
  },
  rhythm: {
    once: 'Once a day', twice: 'Twice a day', several: 'Several times a day', onceDetail: 'A few minutes are enough.', twiceDetail: 'Morning and evening, for example.', severalDetail: 'You choose the interval and the hours.',
    count: (n) => (n === 1 ? 'Once a day' : n === 2 ? 'Twice a day' : `${n} times a day`), hours: (n) => `${n} hours`, from: 'From', to: 'To',
    perDay: (n) => (n === 1 ? 'One passage a day' : `${NUMBERS[n] ?? n} passages a day`),
    earlier: (l) => `${l}: one hour earlier`, later: (l) => `${l}: one hour later`, first: 'First passage', second: 'Second passage',
  },
  onboarding: {
    title: 'Discover the Bible at your own pace.', intro: "A short passage each day, with what you need to understand it. You don't have to know anything before you begin.",
    start: 'Begin', skip: 'Begin without setting up', promise: 'No account, no connection.', step: (n) => `Step ${n} of 4`,
    mode: 'Where would you like to begin?', modeNote: 'You can change later without losing anything.', story: 'Which story first?', theme: 'Which theme first?', pathNote: 'The others will stay in Discover.',
    rhythm: 'At what pace?', rhythmNote: 'A missed passage is never counted.', interval: 'One passage every how often?', support: 'How much explanation would you like?',
    preview: (l) => `Preview with “${l}”`, previewText: 'Explanation: the poet compares himself to a sheep led by its shepherd.', previewDeep: 'At the time: the shepherd walks ahead of the flock and looks for water, scarce in the dry season.',
    time: 'A moment to read?', timeNote: 'A quiet reminder you can turn off at any time.', morning: 'Morning', noon: 'Noon', evening: 'Evening', other: 'Another time', otherDetail: "Opens the phone's time picker.", remind: 'Remind me', noRemind: 'No reminder',
    ready: 'Your first passage is waiting.', readyNote: 'Everything can be changed in settings.', read: 'Read my first passage',
    rows: { story: 'Story', theme: 'Theme', mode: 'Mode', rhythm: 'Pace', support: 'Explanations', reminder: 'Reminder' }, noReminder: 'None',
  },
  today: {
    settings: 'Settings', before: 'Before you read', read: 'Read the passage', markRead: 'Mark as read', place: (t, a, b) => `${t}, passage ${a} of ${b}`, whereYouAre: 'Where you are', recent: 'Recent passages', readToday: 'Read today',
    next: (w, tomorrow) => (tomorrow ? `Next passage tomorrow at ${w}.` : `Next passage at ${w}.`), reread: 'Read again', keepReading: 'Keep reading now', markedRead: 'Marked as read', noCommentary: 'No commentary for this passage yet.',
    bookPosition: (b, n) => `You are in ${b}, book ${n} of 66.`, chapterPosition: (r) => `You are at ${r}.`, randomPosition: (n) => (n ? `${plural(n, 'passage', 'passages')} discovered so far.` : 'Each day, a passage from somewhere else in the Bible.'),
    finishedTitle: (t) => `You have read all of “${t}”.`, finishedText: 'Choose what you would like to discover next.', finishedAction: 'Choose what comes next',
    errorTitle: 'The texts could not be opened.', errorText: 'Your favourites and progress are safe. If this happens again, reinstall the latest version without deleting the app.', readOn: (w) => `read ${w}`, fav: 'Add to favourites', unfav: 'Remove from favourites',
  },
  reading: {
    share: 'Share', commentary: 'Commentary', notice: 'Written by the SELAH team. Not part of the biblical text.', explanation: 'What the story tells', explanationTheme: 'What the text says', key: 'To remember', history: 'At the time', theology: 'Theological pointers',
    reviewed: (n) => `Reviewed by ${n}`, draft: 'Draft, not reviewed yet.', again: 'Mark as read again', readOn: (w) => `Read ${w}`, bibleText: (r) => `Bible text, ${r}`,
  },
  share: {
    title: 'Share a verse', verse: 'Verse', formats: { post: 'Post', story: 'Story' }, backgrounds: { color: 'Colour', white: 'White' },
    format: 'Image format', background: 'Card background', image: 'Share the image', text: 'Share the whole passage as text', card: (ref, text) => `Card preview. ${text} ${ref}`,
    error: 'The image could not be created. Try again, or share the passage as text.',
  },
  discover: {
    stories: 'The great stories', themes: 'Themes', bible: 'The whole Bible', old: 'Old Testament', new: 'New Testament', oldDetail: 'Before Jesus', newDetail: 'Jesus and the first Christians', books: (n) => plural(n, 'book', 'books'), chapters: (n) => plural(n, 'chapter', 'chapters'),
    sections: { law: 'The Law', history: 'History', poetry: 'Poetry and wisdom', prophets: 'Prophets', gospels: 'Gospels', acts: 'History', letters: 'Letters', revelation: 'Vision' },
    full: 'Fully read', partial: 'Partly read', chapter: (n, s) => `Chapter ${n}${s ? `, ${s}` : ''}`, progress: 'Passages read', readNext: 'Read the next passage', readFirst: 'Read the first passage', rereadAll: 'Read again from the start', makeMine: 'Make this my daily passage', isMine: 'My current daily passage', passages: 'The passages', read: 'read',
  },
  favorites: { emptyTitle: 'Keep the passages you want to come back to here.', emptyText: "Tap the heart at the top of a passage, even if you haven't read it yet.", emptyAction: "See today's passage", read: 'read', unread: 'not read yet', removed: 'Removed from favourites' },
  journey: {
    passages: (n) => (n === 1 ? 'passage discovered' : 'passages discovered'), chapters: (n) => (n === 1 ? 'whole chapter' : 'whole chapters'), books: (n) => (n === 1 ? 'book explored out of 66' : 'books explored out of 66'),
    current: 'In progress', done: 'Finished', completed: (w) => `finished ${w}`, recent: 'Latest readings', all: 'Full history', history: 'History', emptyTitle: 'Your journey begins with your first passage.', emptyText: 'You will find what you have read and your stories in progress here.', emptyAction: "Read today's passage",
  },
  settings: {
    title: 'Settings', mine: 'My daily passage', mode: 'Mode', rhythm: 'Pace', support: 'Explanations', reminder: 'Reminder', off: 'Off', reading: 'Reading', language: 'App language', translation: 'Translation', theme: 'Theme', icon: 'App icon', icons: { color: 'Colour', white: 'White' }, iconNote: 'The new icon appears when you leave the app.', about: 'About', sources: 'Sources and licences', code: 'Source code', credit: 'Designed and developed by Kylian PIGEON',
    modeTitle: 'Discovery mode', modeNote: "Your place in each mode is kept. Today's passage only changes if you haven't read it yet.", current: 'Current mode.', use: 'Use this mode', finished: 'finished', at: (r) => `You are at ${r}.`, notStarted: 'Not started yet.', path: 'Story', pathTheme: 'Theme',
    languages: { fr: 'Français', en: 'English' }, translationNote: 'Your favourites and progress stay the same in every translation.', remindMe: 'Remind me', stopReminding: 'Stop reminding me', time: 'Time', reminderNote: 'A quiet message that does not show the text of the passage.',
    deniedTitle: 'Notifications are turned off for SELAH.', deniedText: (w) => `Allow them in the phone settings to receive the ${w} reminder.`, openSystem: 'Open phone settings', reminderOn: (w) => `Reminder at ${w}`, reminderOff: 'Reminder off',
  },
  wallpaper: {
    title: 'Wallpaper', off: 'Off', on: 'On', replacedShort: 'Replaced',
    headline: 'The verse of the day on your lock screen', intro: 'Choose a photo and place the verse where you want. SELAH changes it every day.',
    warning: 'Your current wallpaper will be replaced. SELAH cannot give it back, so keep the photo.',
    pick: 'Choose a photo', landscape: 'Use the SELAH landscape', photo: 'Photo', sources: { photo: 'Your photo', selah: 'SELAH landscape' }, text: 'Text',
    note: "The verse comes from your passage of the day. It changes overnight, sometimes a little later when the phone is saving battery. Several notifications can cover it.",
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
    lsg: 'French text, public domain. Source: eBible.org.', web: 'English text, public domain. Source: eBible.org.', commentary: 'Commentaries', commentaryText: 'Written by the SELAH team, apart from the biblical text. Those in this version are drafts to be reviewed, in French only.',
    fonts: 'Fonts', fontsText: 'Inter and Lora, under the SIL Open Font License 1.1.', icons: 'Icons', iconsText: 'Lucide, under the ISC licence.',
  },
  notification: { channel: 'Reading reminder', title: 'Your SELAH moment is ready.', body: 'Take a few minutes to discover a new passage.' },
  widget: { title: 'Your passage', empty: 'Open SELAH to choose your first passage.' },
};
