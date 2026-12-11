// A campaign in progress: the campaign log, the chaos bag and the scenario being played.
import { uid } from './uid';
import type { GameState } from './types';
import {
  applyBagChange, bag, campaignDef, type BagChange, type CampaignDef, type CampaignStep, type ChaosBag, type Difficulty, type Resolution,
} from './campaigns';

export interface CampaignInvestigator {
  id: string;
  /** The player's name, optional. */
  player: string;
  investigator: string;
  /** Unspent experience. */
  xp: number;
  physical: number;
  mental: number;
  storyAssets: string[];
  status: 'active' | 'killed' | 'insane';
}

export interface CustomNote { id: string; text: string; crossedOut: boolean }

export interface ScenarioRecord {
  stepId: string;
  resolution: string;
  /** Experience earned, by investigator id. */
  xp: Record<string, number>;
  date: string;
}

export interface Campaign {
  id: string;
  def: CampaignDef['id'];
  difficulty: Difficulty;
  createdAt: string;
  updatedAt: string;
  investigators: CampaignInvestigator[];
  leadIndex: number;
  /** Index into the campaign's steps. Equal to steps.length when the campaign is over. */
  stepIndex: number;
  completed: string[];
  /** Recorded note ids, and those crossed out. */
  notes: string[];
  crossedOut: string[];
  named: Record<string, string>;
  custom: CustomNote[];
  bag: ChaosBag;
  /** Bag changes already applied, as "stepId:index". */
  appliedBagChanges: string[];
  history: ScenarioRecord[];
  outcome: 'win' | 'lose' | null;
  /** The campaign's prologue has been shown once, when the campaign began. */
  prologueShown?: boolean;
  /** The scenario being played, saved on every change. */
  currentGame: GameState | null;
}

/** Where a game is played from. Free play games have none. */
export type GameContext =
  | { kind: 'campaign'; campaignId: string; def: CampaignDef['id']; stepId: string }
  | { kind: 'standalone'; def: CampaignDef['id']; stepId: string; difficulty: Difficulty; bag: ChaosBag };

export function newCampaign(defId: CampaignDef['id'], difficulty: Difficulty, investigators: { player: string; investigator: string }[], leadIndex: number): Campaign {
  const def = campaignDef(defId);
  const now = new Date().toISOString();
  return {
    id: uid(),
    def: defId,
    difficulty,
    createdAt: now,
    updatedAt: now,
    investigators: investigators.map((i) => ({ id: uid(), player: i.player.trim(), investigator: i.investigator.trim(), xp: 0, physical: 0, mental: 0, storyAssets: [], status: 'active' })),
    leadIndex,
    stepIndex: 0,
    completed: [],
    notes: [],
    crossedOut: [],
    named: {},
    custom: [],
    bag: bag(def.bags[difficulty]),
    appliedBagChanges: [],
    history: [],
    outcome: null,
    currentGame: null,
  };
}

export const currentStep = (c: Campaign): CampaignStep | null => campaignDef(c.def).steps[c.stepIndex] ?? null;
export const isFinished = (c: Campaign) => c.stepIndex >= campaignDef(c.def).steps.length || c.outcome === 'lose';

/** Records a note; a note in the same group replaces the others. */
export function recordNote(c: Campaign, noteId: string) {
  const def = campaignDef(c.def);
  const note = def.notes.find((n) => n.id === noteId);
  if (note?.group) {
    const others = def.notes.filter((n) => n.group === note.group && n.step === note.step && n.id !== noteId).map((n) => n.id);
    c.notes = c.notes.filter((id) => !others.includes(id));
  }
  if (!c.notes.includes(noteId)) c.notes.push(noteId);
  c.crossedOut = c.crossedOut.filter((id) => id !== noteId);
}

export function unrecordNote(c: Campaign, noteId: string) {
  c.notes = c.notes.filter((id) => id !== noteId);
  c.crossedOut = c.crossedOut.filter((id) => id !== noteId);
}

export function toggleCrossOut(c: Campaign, noteId: string) {
  c.crossedOut = c.crossedOut.includes(noteId) ? c.crossedOut.filter((id) => id !== noteId) : [...c.crossedOut, noteId];
}

export function toggleBagChange(c: Campaign, step: CampaignStep, index: number) {
  const key = `${step.id}:${index}`;
  const change = step.bagChanges![index];
  const applied = c.appliedBagChanges.includes(key);
  c.bag = applyBagChange(c.bag, change, c.difficulty, applied ? -1 : 1);
  c.appliedBagChanges = applied ? c.appliedBagChanges.filter((k) => k !== key) : [...c.appliedBagChanges, key];
}

/** Moves to the next step not yet completed. */
export function advanceStep(c: Campaign) {
  const steps = campaignDef(c.def).steps;
  let i = c.stepIndex + 1;
  while (i < steps.length && c.completed.includes(steps[i].id)) i++;
  c.stepIndex = i;
}

export function completeStep(c: Campaign, stepId: string) {
  if (!c.completed.includes(stepId)) c.completed.push(stepId);
  c.currentGame = null;
  const steps = campaignDef(c.def).steps;
  if (steps[c.stepIndex]?.id === stepId) advanceStep(c);
}

/** A story asset given to every active investigator. */
export const ALL = '*';

/** What the player confirmed in the resolution form. */
export interface ResolutionEntry {
  stepId: string;
  resolution: Resolution | null;
  /** Experience earned by each investigator (victory display + bonus). */
  xp: Record<string, number>;
  physical: Record<string, number>;
  mental: Record<string, number>;
  status: Record<string, CampaignInvestigator['status']>;
  /** Story asset → investigator id ('' = nobody, ALL = each investigator). */
  storyAssets: Record<string, string>;
  /** Note ids to record; "-id" un-records a note recorded earlier. */
  notes: string[];
  named: Record<string, string>;
  customNote: string;
  /** Applies the resolution's add/remove to the bag. */
  applyBag: boolean;
  /** The players took the resolution's optional bag change. */
  optionalBag: boolean;
}

export function defaultResolutionEntry(c: Campaign, step: CampaignStep, r: Resolution | null): ResolutionEntry {
  const per = (n: number) => Object.fromEntries(c.investigators.map((i) => [i.id, n]));
  const assets: Record<string, string> = {};
  for (const a of r?.storyAssets ?? []) {
    assets[a] = a.includes('(reward)') ? '' : a.includes('(weakness)') ? ALL : c.investigators.find((i) => i.status === 'active')?.id ?? '';
  }
  return {
    stepId: step.id,
    resolution: r,
    xp: per(r?.bonusXp ?? 0),
    physical: per(r?.physical ?? 0),
    mental: per(r?.mental ?? 0),
    status: Object.fromEntries(c.investigators.map((i) => [i.id, i.status])),
    storyAssets: assets,
    notes: [...(r?.records ?? [])],
    named: { ...c.named },
    customNote: '',
    applyBag: !!(r?.bag?.add || r?.bag?.remove),
    optionalBag: false,
  };
}

export function applyResolution(c: Campaign, e: ResolutionEntry) {
  for (const inv of c.investigators) {
    inv.xp += e.xp[inv.id] ?? 0;
    inv.physical += e.physical[inv.id] ?? 0;
    inv.mental += e.mental[inv.id] ?? 0;
    inv.status = e.status[inv.id] ?? inv.status;
  }
  for (const [asset, who] of Object.entries(e.storyAssets)) {
    for (const inv of c.investigators.filter((i) => i.id === who || (who === ALL && i.status === 'active'))) {
      if (!inv.storyAssets.includes(asset)) inv.storyAssets.push(asset);
    }
  }
  for (const n of e.notes) {
    if (n.startsWith('-')) unrecordNote(c, n.slice(1));
    else recordNote(c, n);
  }
  c.named = { ...c.named, ...Object.fromEntries(Object.entries(e.named).filter(([, v]) => v)) };
  if (e.customNote.trim()) c.custom.push({ id: uid(), text: e.customNote.trim(), crossedOut: false });
  if (e.applyBag && e.resolution?.bag) {
    const { add, remove } = e.resolution.bag;
    if (add) c.bag = applyBagChange(c.bag, { label: '', add } as BagChange, c.difficulty, 1);
    if (remove) c.bag = applyBagChange(c.bag, { label: '', add: remove } as BagChange, c.difficulty, -1);
  }
  if (e.optionalBag && e.resolution?.bag?.optionalRemove) {
    c.bag = applyBagChange(c.bag, { label: '', add: e.resolution.bag.optionalRemove }, c.difficulty, -1);
  }
  c.history.push({ stepId: e.stepId, resolution: e.resolution?.label ?? 'Recorded', xp: { ...e.xp }, date: new Date().toISOString() });
  if (e.resolution?.outcome) c.outcome = e.resolution.outcome;
  completeStep(c, e.stepId);
}

/** The bag for a standalone game of a scenario: the guide's standalone bag, or the campaign bag
 *  with every change the campaign makes up to and including that scenario. */
export function standaloneBag(defId: CampaignDef['id'], stepId: string, difficulty: Difficulty): { bag: ChaosBag; fromGuide: boolean } {
  const def = campaignDef(defId);
  const step = def.steps.find((s) => s.id === stepId)!;
  if (step.standaloneBags?.[difficulty]) return { bag: bag(step.standaloneBags[difficulty]!), fromGuide: true };
  let b = bag(def.bags[difficulty]);
  for (const s of def.steps) {
    for (const ch of s.bagChanges ?? []) b = applyBagChange(b, ch, difficulty);
    if (s.id === stepId) break;
  }
  return { bag: b, fromGuide: false };
}

export function migrateCampaigns(raw: unknown): Campaign[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((c) => c && typeof c === 'object' && typeof c.id === 'string' && typeof c.def === 'string').map((c) => ({
    notes: [], crossedOut: [], named: {}, custom: [], appliedBagChanges: [], history: [], outcome: null, currentGame: null, completed: [], ...c,
  }));
}

export const investigatorLabel = (i: CampaignInvestigator) => i.investigator || i.player || 'Investigator';
