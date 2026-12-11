// Live lookups in ArkhamDB's public API (https://arkhamdb.com/api/). Nothing is bundled or saved:
// the pack list, a pack's cards or a single card are fetched only when the Cards screen needs them,
// and kept in memory for this visit only.

export const ARKHAMDB = 'https://arkhamdb.com';

export interface Pack {
  code: string;
  name: string;
  position: number;
  cycle_position: number;
  available: string | null;
  known: number;
  total: number;
}

export interface Card {
  code: string;
  name: string;
  subname?: string;
  type_code: string;
  type_name: string;
  faction_code: string;
  faction_name: string;
  faction2_code?: string;
  faction2_name?: string;
  pack_code: string;
  pack_name: string;
  position: number;
  cost?: number | null;
  xp?: number | null;
  slot?: string;
  traits?: string;
  text?: string;
  back_text?: string;
  flavor?: string;
  back_flavor?: string;
  illustrator?: string;
  health?: number | null;
  sanity?: number | null;
  skill_willpower?: number | null;
  skill_intellect?: number | null;
  skill_combat?: number | null;
  skill_agility?: number | null;
  skill_wild?: number | null;
  is_unique?: boolean;
  permanent?: boolean;
  exceptional?: boolean;
  myriad?: boolean;
  encounter_code?: string;
  subtype_code?: string;
  subtype_name?: string;
  url?: string;
  imagesrc?: string;
  backimagesrc?: string;
}

export const PLAYER_TYPES = ['investigator', 'asset', 'event', 'skill'] as const;
export type PlayerType = (typeof PLAYER_TYPES)[number];

/** Player cards: investigators, assets, events and skills that are not part of an encounter set. */
export const isPlayerCard = (c: Card) => !c.encounter_code && (PLAYER_TYPES as readonly string[]).includes(c.type_code);

async function getJSON<T>(path: string): Promise<T> {
  const r = await fetch(ARKHAMDB + path);
  if (!r.ok) throw new Error(`ArkhamDB answered ${r.status}`);
  return r.json() as Promise<T>;
}

const memo = new Map<string, Promise<unknown>>();
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  let p = memo.get(key) as Promise<T> | undefined;
  if (!p) {
    p = load();
    memo.set(key, p);
    p.catch(() => memo.delete(key)); // let a failed request be tried again
  }
  return p;
}

/** All packs, alphabetically (the list is small: about 120 entries). */
export const fetchPacks = () => once('packs', async () => {
  const packs = await getJSON<Pack[]>('/api/public/packs/');
  return packs.filter((p) => p.known > 0).sort((a, b) => a.name.localeCompare(b.name));
});

/** The player cards of one pack, in collector-number order. */
export const fetchPackCards = (pack: string) => once(`pack:${pack}`, async () => {
  const cards = await getJSON<Card[]>(`/api/public/cards/${encodeURIComponent(pack)}`);
  return cards.filter(isPlayerCard).sort((a, b) => a.position - b.position || a.code.localeCompare(b.code));
});

/** One card by its number, e.g. "01020". */
export const fetchCard = (code: string) => once(`card:${code}`, () => getJSON<Card>(`/api/public/card/${encodeURIComponent(code)}`));

/** Card numbers look like 01020 or 03006b. */
export const looksLikeCardCode = (s: string) => /^\d{5}[a-z]?$/i.test(s.trim());

export const imageUrl = (src?: string) => (src ? ARKHAMDB + src : null);

// ---------- Card text ----------

export type TextPart =
  | { kind: 'text'; text: string; bold: boolean; italic: boolean }
  | { kind: 'icon'; name: string }
  | { kind: 'trait'; text: string }
  | { kind: 'break' };

/** Splits ArkhamDB card text into parts: plain text (with <b>/<i> styling), [icon] symbols,
 *  [[Trait]] references and line breaks. Any other tag is dropped, so no markup reaches the page. */
export function parseCardText(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let bold = 0;
  let italic = 0;
  for (const tok of text.split(/(\[\[[^\]]+\]\]|\[[a-z_]+\]|<\/?[a-z]+[^>]*>|\n)/i)) {
    if (!tok) continue;
    if (tok === '\n') parts.push({ kind: 'break' });
    else if (tok.startsWith('[[')) parts.push({ kind: 'trait', text: tok.slice(2, -2) });
    else if (/^\[[a-z_]+\]$/i.test(tok)) parts.push({ kind: 'icon', name: tok.slice(1, -1).toLowerCase() });
    else if (tok.startsWith('<')) {
      const m = /^<(\/?)([a-z]+)/i.exec(tok)!;
      const delta = m[1] ? -1 : 1;
      const tag = m[2].toLowerCase();
      if (tag === 'b' || tag === 'strong') bold = Math.max(0, bold + delta);
      else if (tag === 'i' || tag === 'em' || tag === 'cite') italic = Math.max(0, italic + delta);
      else if (tag === 'br') parts.push({ kind: 'break' });
    } else parts.push({ kind: 'text', text: tok, bold: bold > 0, italic: italic > 0 });
  }
  return parts;
}

export const FACTION_COLOR: Record<string, string> = {
  guardian: '#2b6fb0',
  seeker: '#c8721f',
  rogue: '#1d7a33',
  mystic: '#5a3fa8',
  survivor: '#b3322b',
  neutral: '#6b6255',
  mythos: '#3a3a3a',
};
