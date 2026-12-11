// Scenario setup instructions, step by step, as printed in the campaign guides. Extracted with
// scripts/campaigns/extract_setup.py (see docs/ADDING_A_CAMPAIGN.md); the text is the guide's own.
import brethren from '../data/setup/brethren.json';
import children from '../data/setup/children.json';
import traces from '../data/setup/traces.json';
import type { CampaignDef, Difficulty } from './campaigns';

export type SetupBlock =
  | { kind: 'step' | 'sub' | 'note'; text: string }
  | { kind: 'sets'; sets: { name: string; icon?: string; core?: boolean }[] };

export interface GuideSetup { page: number; blocks: SetupBlock[] | null }

const DATA: Record<CampaignDef['id'], Record<string, GuideSetup>> = {
  brethren: brethren as Record<string, GuideSetup>,
  children: children as Record<string, GuideSetup>,
  traces: traces as Record<string, GuideSetup>,
};

/** Scenarios whose guide gives more than one setup, chosen by the group before setting up. */
export const SETUP_VARIANTS: Record<string, { key: string; label: string; detail: string }[]> = {
  'new-horizons': [
    { key: 'new-horizons', label: 'Search during the day', detail: 'Prepare to talk your way in · Setup (v. I)' },
    { key: 'new-horizons:v2', label: 'Search after dark', detail: 'Prepare to fight your way in · Setup (v. II)' },
  ],
};

export function guideSetup(def: CampaignDef['id'], key: string): GuideSetup | undefined {
  const s = DATA[def]?.[key];
  return s?.blocks ? s : undefined;
}

/** One guide step: the Æ line with its = sub-steps, notes and encounter-set grids. */
export interface GuideStep { text: string; children: SetupBlock[] }

export function guideSteps(setup: GuideSetup): GuideStep[] {
  const steps: GuideStep[] = [];
  for (const b of setup.blocks ?? []) {
    if (b.kind === 'step') steps.push({ text: b.text, children: [] });
    else if (steps.length) steps[steps.length - 1].children.push(b);
  }
  return steps;
}

const DIFF_WORDS: Record<Difficulty, string> = { easy: 'Easy', standard: 'Standard', hard: 'Hard', expert: 'Expert' };

/** Whether a conditional line applies to this game: true / false, or undefined when it can't be told. */
export function applies(text: string, ctx: { difficulty?: Difficulty; players?: number; notes?: string[] }): boolean | undefined {
  const t = text.replace(/^…/, '');
  const diff = /^If you are playing on ((?:Easy|Standard|Hard|Expert)(?:(?:,| or| and)\s*(?:Easy|Standard|Hard|Expert))*) difficulty/i.exec(t);
  if (diff && ctx.difficulty) return diff[1].includes(DIFF_WORDS[ctx.difficulty]);
  const count = /^(?:Additionally, )?if there are (\d)(?: or (\d))? (?:investigators|players)/i.exec(t) ?? /^exactly (\d)(?: or (\d))?\b/i.exec(t);
  if (count && ctx.players) return [count[1], count[2]].includes(String(ctx.players));
  if (ctx.notes && /^If /.test(t)) {
    const hit = ctx.notes.some((n) => t.toLowerCase().includes(n.replace(/\.$/, '').toLowerCase()));
    if (hit) return true;
  }
  return undefined;
}
