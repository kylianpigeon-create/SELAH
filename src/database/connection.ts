import { Directory } from 'expo-file-system';
import { defaultDatabaseDirectory, importDatabaseFromAssetAsync, openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { CONTENT_VERSION } from './contentVersion';
import { USER_MIGRATIONS } from './userMigrations';

let content: SQLiteDatabase | null = null;
let user: SQLiteDatabase | null = null;

export const contentDb = () => content ?? missing();
export const userDb = () => user ?? missing();

function missing(): never {
  throw new Error('Base utilisée avant son ouverture');
}

/** Ouvre user.db et applique les migrations manquantes, chacune dans sa transaction. */
export function openUserDb() {
  if (user) return user;
  const db = openDatabaseSync('user.db');
  db.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const version = db.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0;
  if (version > USER_MIGRATIONS.length) throw new Error(`user.db vient d'une version plus récente (${version})`);
  for (let v = version; v < USER_MIGRATIONS.length; v++) {
    db.withTransactionSync(() => {
      db.execSync(USER_MIGRATIONS[v]);
      db.execSync(`PRAGMA user_version = ${v + 1}`);
    });
  }
  user = db;
  return db;
}

/** Copie la base des textes au premier lancement de chaque version, puis l'ouvre en lecture. */
export async function openContentDb() {
  if (content) return content;
  const name = `content-${CONTENT_VERSION}.db`;
  await importDatabaseFromAssetAsync(name, { assetId: require('../../assets/db/content.db') });
  const db = openDatabaseSync(name);
  db.execSync('PRAGMA query_only = ON;');
  if (!db.getFirstSync('SELECT 1 FROM bible_verse_texts LIMIT 1')) throw new Error('Base des textes vide');
  content = db;
  removeOldContent(name);
  return db;
}

/** Les textes pèsent 15 Mo : on ne garde pas ceux de la version précédente. user.db n'est jamais concernée. */
function removeOldContent(current: string) {
  try {
    const folder = String(defaultDatabaseDirectory);
    for (const file of new Directory(folder.startsWith('file:') ? folder : `file://${folder}`).list()) {
      if (/^content-[0-9a-f]+\.db/.test(file.name) && !file.name.startsWith(current)) file.delete();
    }
  } catch (error) {
    console.warn(error);
  }
}
