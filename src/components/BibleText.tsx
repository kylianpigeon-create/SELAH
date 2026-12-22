import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { VerseRow } from '@/database/content';
import { color, family, space, type } from '@/theme';

type Run = { verse: number | null; text: string; row: VerseRow };
type Block = { kind: 'prose' | 'line' | 'indented' | 'title'; gap: boolean; verses: number; runs: Run[] };

const KIND: Record<string, Block['kind']> = { q1: 'line', q2: 'indented', q3: 'indented', d: 'title' };
/** Au-delà, un paragraphe de la Segond devient un mur sur téléphone : on aère à la fin d'une phrase. */
const LONG_PARAGRAPH = 5;

/** Regroupe les versets en paragraphes et en vers, selon la mise en page de la source. */
export function toBlocks(rows: VerseRow[]): Block[] {
  const blocks: Block[] = [];
  for (const row of rows) {
    let at = 0;
    (row.layout ?? [['', row.text.length] as [string, number]]).forEach(([style, length], i) => {
      const text = row.text.slice(at, at + length);
      at += length + 1;
      const verse = i === 0 && row.verse > 0 ? row.verse : null;
      const last = blocks[blocks.length - 1];
      const breathe = !style && i === 0 && last?.kind === 'prose' && last.verses >= LONG_PARAGRAPH && /[.!?»”]$/.test(last.runs[last.runs.length - 1].text);
      if (!last || (style && !(style === 'm' && i > 0)) || last.kind === 'title' || breathe) {
        const kind = KIND[style] ?? 'prose';
        const poem = kind === 'line' || kind === 'indented';
        const lastPoem = last && (last.kind === 'line' || last.kind === 'indented');
        blocks.push({ kind, gap: blocks.length > 0 && !(poem && lastPoem && verse === null), verses: 1, runs: [{ verse, text, row }] });
      } else {
        last.runs.push({ verse, text, row });
        if (i === 0) last.verses += 1;
      }
    });
  }
  return blocks;
}

type Props = {
  rows: VerseRow[];
  label: string;
  /** Verset mis en avant : les autres passent en gris. */
  focus?: number;
  onFocus?: (y: number) => void;
  /** Verset choisi, surligné. */
  picked?: number | null;
  onPick: (verse: number) => void;
};
/** Un titre de psaume ne se choisit pas seul : ce n'est pas un verset. */
const canPick = (row: VerseRow) => row.end % 1000 > 0;

/** Texte biblique, toujours en Lora. Rien d'autre dans l'app n'utilise cette police. */
export const BibleText = memo(function BibleText({ rows, label, focus, onFocus, picked, onPick }: Props) {
  const here = (r: Run) => focus !== undefined && r.row.start <= focus && r.row.end >= focus;
  const blocks = toBlocks(rows);
  const first = blocks.findIndex((b) => b.runs.some(here));
  const runs = (list: Run[]) =>
    list.map((r, i) => [
      i > 0 ? ' ' : null,
      <Text
        key={i}
        onPress={canPick(r.row) ? () => onPick(r.row.end) : undefined}
        style={[focus !== undefined && !here(r) && r.row.end !== picked && s.quiet, canPick(r.row) && r.row.end === picked && s.picked]}
      >
        {r.verse ? <Text style={s.number}>{r.verse}{'\u00A0'}</Text> : null}
        {r.text}
      </Text>,
    ]);
  return (
    <View accessibilityLabel={label}>
      {blocks.map((b, i) => (
        <Text key={i} onLayout={i === first ? (e) => onFocus?.(e.nativeEvent.layout.y) : undefined} style={[type.verse, b.gap && s.gap, b.kind === 'indented' && s.indented, b.kind === 'title' && s.title]}>{runs(b.runs)}</Text>
      ))}
    </View>
  );
});

const s = StyleSheet.create({
  picked: { color: color.text, backgroundColor: family.gospels },
  quiet: { color: color.secondary },
  number: { fontFamily: 'Inter_500Medium', fontSize: 11, color: color.secondary },
  gap: { marginTop: space.md },
  indented: { paddingLeft: space.lg },
  title: { fontSize: 16, lineHeight: 26, color: color.secondary },
});
