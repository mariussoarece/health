import { ABDOMEN_REGIONS, ABDOMEN_STATES, FIELDS, NO_CRAVING, PAIN_AREAS, VITALS, labelOf } from './schema';
import { emptyDay, type Day, type SavedRecord, type SavedValues, type SectionId } from './types';

/**
 * What is typed into a section sits in the day itself until "Save" turns it into
 * a record with a time. Unsaved answers are kept, and still count in the report.
 */
export const SAVED_SECTIONS: SectionId[] = ['externals', 'internals', 'mental', 'physical', 'vitals'];

const pick = <V,>(from: Record<string, V>, ids: string[]) =>
  Object.fromEntries(ids.filter((id) => from[id] !== undefined).map((id) => [id, from[id]])) as Record<string, V>;
const drop = <V,>(from: Record<string, V>, ids: string[]) =>
  Object.fromEntries(Object.entries(from).filter(([id]) => !ids.includes(id))) as Record<string, V>;
const filled = (v: object) => Object.keys(v).length > 0;

/** Only the answers that belong to one section, without empty groups. */
export function answersOf(day: Day, section: SectionId): SavedValues {
  if (section === 'physical') return trim({ abdomen: day.abdomen, pain: day.pain });
  if (section === 'vitals') return trim({ manual: day.manual });
  const ids = (FIELDS[section] ?? []).map((f) => f.id);
  return trim({
    choices: pick(day.choices, ids), scales: pick(day.scales, ids), notes: pick(day.notes, ids),
    ...(section === 'mental' && { cravings: day.cravings }),
  });
}
const trim = (v: SavedValues) => Object.fromEntries(Object.entries(v).filter(([, x]) => filled(x))) as SavedValues;
export const hasAnswers = (v: SavedValues) => filled(v);

/** The change that empties a section's form. */
function cleared(day: Day, section: SectionId): Partial<Day> {
  if (section === 'physical') return { abdomen: {}, pain: {} };
  if (section === 'vitals') return { manual: {} };
  const ids = (FIELDS[section] ?? []).map((f) => f.id);
  return {
    choices: drop(day.choices, ids), scales: drop(day.scales, ids), notes: drop(day.notes, ids),
    ...(section === 'mental' && { cravings: [] }),
  };
}

/** Changes a saved record. An answer whose question has since moved to another section stays in it. */
export function editRecord(r: SavedRecord, change: (d: Day) => Partial<Day>): SavedRecord {
  const d = asDay(r), next = answersOf({ ...d, ...change(d) }, r.section);
  const moved = drop(d.choices, (FIELDS[r.section] ?? []).map((f) => f.id));
  return { ...r, values: trim({ ...next, choices: { ...moved, ...next.choices } }) };
}

/** Turns the form into a record and empties it. With nothing filled in, nothing changes. */
export function saveSection(day: Day, section: SectionId, id: string, time: string): Partial<Day> {
  const values = answersOf(day, section);
  if (!hasAnswers(values)) return {};
  return { ...cleared(day, section), records: [...day.records, { id, time, section, values }] };
}
export const recordsOf = (day: Day, section: SectionId) =>
  day.records.filter((r) => r.section === section).sort((a, b) => a.time.localeCompare(b.time));

/** A record seen as a day of its own, so the same forms and rules work on it. */
export const asDay = (r: SavedRecord): Day => ({ ...emptyDay(), ...r.values });

/** The day as the report sees it: the latest answer to each question, unsaved ones last. */
export function wholeDay(day: Day): Day {
  if (!day.records.length) return day;
  const parts = [...[...day.records].sort((a, b) => a.time.localeCompare(b.time)).map(asDay), day];
  const merge = <K extends 'choices' | 'scales' | 'notes' | 'abdomen' | 'pain' | 'manual'>(k: K): Day[K] =>
    Object.assign({}, ...parts.map((p) => p[k]));
  const cravings = [...new Set(parts.flatMap((p) => p.cravings))];
  return {
    ...day, choices: merge('choices'), scales: merge('scales'), notes: merge('notes'), abdomen: merge('abdomen'),
    pain: merge('pain'), manual: merge('manual'), // "Nothing" in the morning no longer holds once a craving was saved later.
    cravings: cravings.length > 1 ? cravings.filter((c) => c !== NO_CRAVING) : cravings,
  };
}

/** Everything in a record except the written texts, in words. */
export function describe(v: SavedValues): string {
  const parts: string[] = [];
  for (const f of Object.values(FIELDS).flat()) {
    if (f.kind === 'scale' && v.scales?.[f.id] !== undefined) parts.push(`${f.label} ${v.scales[f.id]}/10`);
    if (f.kind === 'choice' && v.choices?.[f.id]) parts.push(`${f.label}: ${labelOf(f.options, v.choices[f.id])?.toLowerCase()}`);
    if (f.kind === 'cravings' && v.cravings?.length) parts.push(`${f.label}: ${v.cravings.join(' and ')}`);
  }
  for (const [r, state] of Object.entries(v.abdomen ?? {})) parts.push(`${labelOf(ABDOMEN_REGIONS, r)}: ${labelOf(ABDOMEN_STATES, state)?.toLowerCase()}`);
  for (const [a, n] of Object.entries(v.pain ?? {})) parts.push(`${labelOf(PAIN_AREAS, a)} pain ${n}/10`);
  for (const x of VITALS) if (v.manual?.[x.id] !== undefined) parts.push(`${x.label} ${v.manual[x.id]} ${x.unit}`);
  return parts.join(', ');
}
