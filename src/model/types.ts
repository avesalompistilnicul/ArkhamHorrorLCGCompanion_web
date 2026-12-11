import type { GameContext } from './campaign';
// Core game types, ported from the iPad app's GameState.swift and SkillTest.swift.

export type Phase = 'mythos' | 'investigation' | 'enemy' | 'upkeep';
export const PHASES: Phase[] = ['mythos', 'investigation', 'enemy', 'upkeep'];

export const PHASE_TITLE: Record<Phase, string> = {
  mythos: 'Mythos',
  investigation: 'Investigation',
  enemy: 'Enemy',
  upkeep: 'Upkeep',
};
export const PHASE_NUMERAL: Record<Phase, string> = { mythos: 'I', investigation: 'II', enemy: 'III', upkeep: 'IV' };

export type StepID =
  | 'm1' | 'm2' | 'm3' | 'm4' | 'mPW' | 'm5'
  | 'i1' | 'iPW1' | 'i2' | 'iPW2' | 'i21' | 'i22' | 'i3'
  | 'e1' | 'e2' | 'ePW1' | 'e3' | 'ePW2' | 'e4'
  | 'u1' | 'uPW' | 'u2' | 'u3' | 'u4' | 'u5' | 'u6';

/** Framework events and player windows of each phase, in timing-chart order (Arkham Grimoire, "Timing and Gameplay"). */
export const PHASE_CHART: Record<Phase, StepID[]> = {
  mythos: ['m1', 'm2', 'm3', 'm4', 'mPW', 'm5'],
  investigation: ['i1', 'iPW1', 'i2', 'iPW2', 'i21', 'i22', 'i3'],
  enemy: ['e1', 'e2', 'ePW1', 'e3', 'ePW2', 'e4'],
  upkeep: ['u1', 'uPW', 'u2', 'u3', 'u4', 'u5', 'u6'],
};
export const ALL_STEPS: StepID[] = PHASES.flatMap((p) => PHASE_CHART[p]);

export function phaseOf(step: StepID): Phase {
  return PHASES.find((p) => PHASE_CHART[p].includes(step))!;
}
export function isPlayerWindow(step: StepID): boolean {
  return ['mPW', 'iPW1', 'iPW2', 'ePW1', 'ePW2', 'uPW'].includes(step);
}

export type ActionKind =
  | 'investigate' | 'move' | 'draw' | 'resource' | 'play' | 'activate'
  | 'fight' | 'engage' | 'evade' | 'parley' | 'resign';
export const ACTIONS: ActionKind[] = ['investigate', 'move', 'draw', 'resource', 'play', 'activate', 'fight', 'engage', 'evade', 'parley', 'resign'];

export const ACTION_TITLE: Record<ActionKind, string> = {
  investigate: 'Investigate', move: 'Move', draw: 'Draw', resource: 'Resource', play: 'Play', activate: 'Activate',
  fight: 'Fight', engage: 'Engage', evade: 'Evade', parley: 'Parley', resign: 'Resign',
};
export const ACTION_SUMMARY: Record<ActionKind, string> = {
  investigate: "Intellect test vs. your location's shroud. Success: discover 1 clue there.",
  move: 'Move to a location connected to yours.',
  draw: 'Draw 1 card from your deck.',
  resource: 'Gain 1 resource from the token pool.',
  play: "Play an asset or event from hand, paying its resource cost. (Fast cards don't cost an action.)",
  activate: 'Use a ➡ action ability on a card you control, at your location, in your threat area, or on the act/agenda.',
  fight: "Fight test vs. an enemy's fight value. Success: deal 1 damage (or more from card effects).",
  engage: 'Engage an enemy at your location, moving it to your threat area.',
  evade: "Agility test vs. an enemy's evade value. Success: exhaust it and disengage.",
  parley: 'Use a card ability that says "Parley".',
  resign: 'Use a "Resign" ability to leave the scenario. This ends the game. Then check the scenario\'s resign conditions.',
};

export type Skill = 'willpower' | 'intellect' | 'combat' | 'agility';
// "combat" stays as the stored value (as in the iPad app) but the UI calls it "Fight".
export const SKILLS: Skill[] = ['willpower', 'intellect', 'combat', 'agility'];
export const SKILL_TITLE: Record<Skill, string> = { willpower: 'Willpower', intellect: 'Intellect', combat: 'Fight', agility: 'Agility' };
export const SKILL_ICON: Record<Skill, string> = {
  willpower: 'skill-willpower', intellect: 'skill-intellect', combat: 'skill-fight', agility: 'skill-agility',
};

export function testedSkill(a: ActionKind): Skill | null {
  return a === 'investigate' ? 'intellect' : a === 'fight' ? 'combat' : a === 'evade' ? 'agility' : null;
}
/** Fight, evade, parley and resign never provoke attacks of opportunity. */
export function provokesAoO(a: ActionKind): boolean {
  return !['fight', 'evade', 'parley', 'resign'].includes(a);
}

export type SymbolToken = 'skull' | 'cultist' | 'tablet' | 'elderThing' | 'autoFail' | 'elderSign';
/** A numeric chaos token is stored as its number. */
export type ChaosToken = number | SymbolToken;
export const NUMBER_TOKENS: ChaosToken[] = [1, 0, -1, -2, -3, -4, -5, -6, -7, -8];
export const SYMBOL_TOKENS: SymbolToken[] = ['skull', 'cultist', 'tablet', 'elderThing', 'autoFail', 'elderSign'];
const TOKEN_LABEL: Record<SymbolToken, string> = {
  skull: 'Skull', cultist: 'Cultist', tablet: 'Tablet', elderThing: 'Elder Thing', autoFail: 'Auto-fail', elderSign: 'Elder Sign',
};
export function tokenLabel(t: ChaosToken): string {
  return typeof t === 'number' ? (t > 0 ? `+${t}` : `${t}`) : TOKEN_LABEL[t];
}
export function tokenIcon(t: ChaosToken): string | null {
  return typeof t === 'number' ? null : `token-${t}`;
}
/** Symbol tokens whose value comes from a card the player must look up. */
export function tokenNeedsLookup(t: ChaosToken): boolean {
  return typeof t !== 'number' && t !== 'autoFail';
}
export function tokenEffectText(t: ChaosToken): string {
  if (typeof t === 'number') return `No symbol effect. The token modifies your skill value by ${t > 0 ? `+${t}` : `${t}`}.`;
  switch (t) {
    case 'autoFail': return 'You automatically fail. Your skill value for this test is 0.';
    case 'elderSign': return 'Resolve the Elder Sign ability on your investigator card. Enter its modifier below and apply its effect.';
    default:
      return `Resolve the ${tokenLabel(t)} ability on the scenario reference card (use the side for your difficulty). Enter its modifier below and apply any extra effect it describes.`;
  }
}

export type TestOrigin = { type: 'action'; action: ActionKind } | { type: 'other'; source: string };

/** Steps of a skill test (Arkham Grimoire, "Skill Test Timing"). Index = position. */
export type SkillTestStep = 'st1' | 'window1' | 'st2' | 'window2' | 'st3' | 'st4' | 'st5' | 'st6' | 'st7' | 'st8';
export const SKILL_TEST_STEPS: SkillTestStep[] = ['st1', 'window1', 'st2', 'window2', 'st3', 'st4', 'st5', 'st6', 'st7', 'st8'];
export const stIndex = (s: SkillTestStep) => SKILL_TEST_STEPS.indexOf(s);
export const stIsWindow = (s: SkillTestStep) => s === 'window1' || s === 'window2';
export function stCode(s: SkillTestStep): string {
  return stIsWindow(s) ? '◆' : `ST.${s.slice(2)}`;
}
export const ST_TITLE: Record<SkillTestStep, string> = {
  st1: 'Determine skill type. Test begins.',
  window1: 'Player Window',
  st2: 'Commit cards from hand',
  window2: 'Player Window',
  st3: 'Reveal chaos token',
  st4: 'Apply chaos symbol effect',
  st5: 'Determine modified skill value',
  st6: 'Determine success or failure',
  st7: 'Apply skill test results',
  st8: 'Skill test ends',
};

export interface SkillTestState {
  origin: TestOrigin;
  investigatorIndex: number;
  skill: Skill | null;
  step: SkillTestStep;
  baseSkill: number;
  difficulty: number;
  /** Cards and matching icons committed by the investigator making the test (no card limit). */
  ownCardsCommitted: number;
  ownIcons: number;
  /** Other investigators at the same location may commit at most 1 card each. Keyed by investigator id. */
  othersAtLocation: Record<string, boolean>;
  otherIcons: Record<string, number>;
  /** Recording the chaos token is optional. Without one, the player can set the outcome in ST.6. */
  token: ChaosToken | null;
  tokenModifier: number;
  otherModifiers: number;
  manualSuccess: boolean | null;
  peril: boolean;
}

export interface Investigator {
  id: string;
  name: string;
  hasTakenTurn: boolean;
  isEngaged: boolean;
}

export interface LogEntry {
  id: string;
  round: number;
  phase: Phase;
  text: string;
}

export interface GameState {
  investigators: Investigator[];
  leadIndex: number;
  round: number;
  step: StepID;
  /** Investigator taking their turn during the investigation phase. */
  activeIndex: number | null;
  actionsRemaining: number;
  /** Position in player order for per-investigator steps (1.4 and 3.3). */
  cursor: number;
  skillTest: SkillTestState | null;
  log: LogEntry[];
  /** Name of the investigator who resigned, ending the game. */
  resignedBy: string | null;
  /** The campaign or standalone scenario this game belongs to; absent in free play. */
  context?: GameContext;
}
