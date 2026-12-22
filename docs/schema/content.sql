-- content.db : textes bibliques et contenus éditoriaux.
-- Générée par script, embarquée dans l'app, jamais modifiée sur l'appareil.
--
-- Identifiant de verset canonique : livre * 1 000 000 + chapitre * 1 000 + verset.
--   Psaume 3, verset 2 (numérotation de référence) = 19003002
--   verset 0 = titre d'un psaume (« Psaume de David… »)

CREATE TABLE bible_translations (
  id            TEXT PRIMARY KEY,            -- 'lsg1910', 'ncl', 'web'
  lang          TEXT NOT NULL,               -- 'fr', 'en'
  name          TEXT NOT NULL,
  license       TEXT NOT NULL,
  license_url   TEXT NOT NULL,
  source_url    TEXT NOT NULL,
  source_date   TEXT NOT NULL,               -- date des fichiers source
  source_sha256 TEXT NOT NULL
) STRICT;

CREATE TABLE bible_books (
  id            INTEGER PRIMARY KEY,         -- 1 = Genèse … 66 = Apocalypse
  usfm_code     TEXT NOT NULL UNIQUE,        -- 'GEN', 'PSA', 'REV'
  testament     TEXT NOT NULL CHECK (testament IN ('old', 'new')),
  section       TEXT NOT NULL,               -- 'law', 'gospels', 'letters'…
  chapter_count INTEGER NOT NULL CHECK (chapter_count > 0)
) STRICT;

CREATE TABLE bible_book_names (
  book_id INTEGER NOT NULL REFERENCES bible_books(id),
  lang    TEXT NOT NULL,
  name    TEXT NOT NULL,
  abbr    TEXT NOT NULL,
  summary TEXT NOT NULL,
  PRIMARY KEY (book_id, lang)
) STRICT, WITHOUT ROWID;

CREATE TABLE bible_chapters (
  id          INTEGER PRIMARY KEY,           -- livre * 1000 + chapitre
  book_id     INTEGER NOT NULL REFERENCES bible_books(id),
  number      INTEGER NOT NULL,
  verse_count INTEGER NOT NULL,              -- versets canoniques, titre (0) exclu
  UNIQUE (book_id, number),
  CHECK (id = book_id * 1000 + number)
) STRICT;

CREATE TABLE bible_verses (
  id         INTEGER PRIMARY KEY,
  chapter_id INTEGER NOT NULL REFERENCES bible_chapters(id),
  number     INTEGER NOT NULL CHECK (number >= 0),
  CHECK (id = chapter_id * 1000 + number)
) STRICT;

-- Un verset tel qu'imprimé dans une traduction, avec SA numérotation,
-- relié à un ou plusieurs versets canoniques.
CREATE TABLE bible_verse_texts (
  translation_id TEXT NOT NULL REFERENCES bible_translations(id),
  position       INTEGER NOT NULL,           -- ordre de lecture dans la traduction
  book_id        INTEGER NOT NULL REFERENCES bible_books(id),
  chapter        INTEGER NOT NULL,           -- numéro affiché
  verse          INTEGER NOT NULL,           -- numéro affiché ; 0 = titre non numéroté
  verse_start_id INTEGER NOT NULL REFERENCES bible_verses(id),
  verse_end_id   INTEGER NOT NULL REFERENCES bible_verses(id),
  text           TEXT NOT NULL,              -- texte brut (partage, widget, recherche)
  layout         TEXT CHECK (layout IS NULL OR json_valid(layout)), -- vers, alinéas, « Pause »
  PRIMARY KEY (translation_id, position),
  CHECK (verse_start_id <= verse_end_id)
) STRICT, WITHOUT ROWID;

CREATE UNIQUE INDEX idx_texts_display ON bible_verse_texts (translation_id, book_id, chapter, verse);
CREATE INDEX idx_texts_canonical ON bible_verse_texts (translation_id, verse_start_id, verse_end_id);

-- Unité de lecture : une plage cohérente. Montre ce qui entoure un verset.
CREATE TABLE passages (
  id             TEXT PRIMARY KEY,           -- identifiant stable : 'luc-15-fils-perdu'
  verse_start_id INTEGER NOT NULL REFERENCES bible_verses(id),
  verse_end_id   INTEGER NOT NULL REFERENCES bible_verses(id),
  origin         TEXT NOT NULL CHECK (origin IN ('generated', 'curated')),
  CHECK (verse_start_id <= verse_end_id)
) STRICT;

CREATE INDEX idx_passages_order ON passages (origin, verse_start_id);

-- Versets proposés un par un, choisis dans data/verses.txt parce qu'ils se comprennent seuls.
-- position : ordre mélangé, fixe. Le verset du jour est celui du rang « jour modulo nombre de versets ».
CREATE TABLE daily_verses (
  position INTEGER PRIMARY KEY,
  verse_id INTEGER NOT NULL UNIQUE REFERENCES bible_verses(id)
) STRICT;

-- Titres : intertitres de la source pour les passages générés, rédigés pour les autres.
CREATE TABLE passage_titles (
  passage_id TEXT NOT NULL REFERENCES passages(id),
  lang       TEXT NOT NULL,
  title      TEXT NOT NULL,
  PRIMARY KEY (passage_id, lang)
) STRICT, WITHOUT ROWID;

-- Contenu éditorial, dans une table à part : il ne peut pas être confondu avec le texte.
CREATE TABLE passage_commentaries (
  passage_id  TEXT NOT NULL REFERENCES passages(id),
  lang        TEXT NOT NULL,
  context     TEXT NOT NULL,                 -- niveau « accompagné »
  explanation TEXT NOT NULL,                 -- niveau « accompagné »
  key_idea    TEXT NOT NULL,                 -- niveau « accompagné »
  history     TEXT,                          -- niveau « approfondi »
  theology    TEXT,                          -- niveau « approfondi »
  author      TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('draft', 'reviewed')),
  reviewer    TEXT,                          -- obligatoire dès que status = 'reviewed'
  sources     TEXT NOT NULL CHECK (json_valid(sources)),
  CHECK (status = 'draft' OR reviewer IS NOT NULL),
  PRIMARY KEY (passage_id, lang)
) STRICT, WITHOUT ROWID;

-- Thèmes, grandes histoires et parcours guidés partagent la même structure.
CREATE TABLE discovery_paths (
  id       TEXT PRIMARY KEY,
  kind     TEXT NOT NULL CHECK (kind IN ('theme', 'story', 'guided')),
  source   TEXT,                             -- JSON : livre d'où vient l'histoire, par langue
  position INTEGER NOT NULL
) STRICT;

CREATE TABLE discovery_path_texts (
  path_id     TEXT NOT NULL REFERENCES discovery_paths(id),
  lang        TEXT NOT NULL,
  title       TEXT NOT NULL,
  description TEXT NOT NULL,
  PRIMARY KEY (path_id, lang)
) STRICT, WITHOUT ROWID;

CREATE TABLE discovery_path_items (
  path_id    TEXT NOT NULL REFERENCES discovery_paths(id),
  position   INTEGER NOT NULL,
  passage_id TEXT NOT NULL REFERENCES passages(id),
  PRIMARY KEY (path_id, position),
  UNIQUE (path_id, passage_id)
) STRICT, WITHOUT ROWID;
