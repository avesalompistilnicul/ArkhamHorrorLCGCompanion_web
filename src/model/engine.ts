// The round engine, ported line by line from GameState.swift and SkillTest.swift.
// Every mutating function changes the draft it is given; the store clones the state first.
import {
  ACTION_TITLE, type ActionKind, type GameState, type Investigator, PHASE_CHART, PHASE_TITLE, type Phase,
  type SkillTestState, SKILL_TEST_STEPS, SKILL_TITLE, type TestOrigin, phaseOf, provokesAoO, testedSkill,
  tokenNeedsLookup, stIndex,
} from './types';
import { uid } from './uid';
import type { GameContext } from './campaign';

export function newGame(names: string[], leadIndex: number, context?: GameContext): GameState {
  return {
    ...(context ? { context } : {}),
    investigators: names.map((name): Investigator => ({ id: uid(), name, hasTakenTurn: false, isEngaged: false })),
    leadIndex,
    round: 1,
    step: 'i1', // Round 1 skips the mythos phase.
    activeIndex: null,
    actionsRemaining: 0,
    cursor: 0,
    skillTest: null,
    log: [{ id: uid(), round: 1, phase: 'investigation', text: 'Game begins. Round 1 skips the Mythos phase.' }],
    resignedBy: null,
  };
}

export const isOver = (s: GameState) => s.resignedBy != null;
export const currentPhase = (s: GameState): Phase => phaseOf(s.step);

/** Indices in player order: the lead investigator first, then clockwise. */
export function playerOrder(s: GameState): number[] {
  const n = s.investigators.length;
  return Array.from({ length: n }, (_, i) => (i + s.leadIndex) % n);
}
export function cursorInvestigatorIndex(s: GameState): number {
  return playerOrder(s)[Math.min(s.cursor, s.investigators.length - 1)];
}
export function activeInvestigator(s: GameState): Investigator | null {
  return s.activeIndex == null ? null : s.investigators[s.activeIndex];
}
export function investigatorsWaitingForTurn(s: GameState): number[] {
  return playerOrder(s).filter((i) => !s.investigators[i].hasTakenTurn);
}

export function record(s: GameState, text: string) {
  s.log.push({ id: uid(), round: s.round, phase: currentPhase(s), text });
  if (s.log.length > 300) s.log.splice(0, s.log.length - 300);
}

/** Whether the generic "Next" control can move on from the current step. */
export const canAdvance = (s: GameState) => s.step !== 'i2'; // an investigator must be chosen

export function advance(s: GameState) {
  const n = s.investigators.length;
  switch (s.step) {
    case 'm4':
      if (s.cursor + 1 < n) s.cursor += 1;
      else { s.cursor = 0; s.step = 'mPW'; }
      break;
    case 'm5': s.step = 'i1'; break;
    case 'i21': endTurn(s); break;
    case 'i22':
      if (s.activeIndex != null) s.investigators[s.activeIndex].hasTakenTurn = true;
      s.activeIndex = null;
      s.actionsRemaining = 0;
      s.step = investigatorsWaitingForTurn(s).length === 0 ? 'i3' : 'i2';
      break;
    case 'i3': s.step = 'e1'; break;
    case 'e3':
      if (s.cursor + 1 < n) { s.cursor += 1; s.step = 'ePW1'; }
      else { s.cursor = 0; s.step = 'ePW2'; }
      break;
    case 'e4': s.step = 'u1'; break;
    case 'u6':
      s.round += 1;
      s.investigators.forEach((inv) => { inv.hasTakenTurn = false; });
      s.step = 'm1';
      record(s, `Round ${s.round} begins.`);
      break;
    default: {
      const chart = PHASE_CHART[currentPhase(s)];
      const i = chart.indexOf(s.step);
      if (i >= 0 && i + 1 < chart.length) s.step = chart[i + 1];
    }
  }
  const phase = currentPhase(s);
  if (s.step === PHASE_CHART[phase][0] && s.step !== 'm1') record(s, `${PHASE_TITLE[phase]} phase begins.`);
}

export function beginTurn(s: GameState, index: number) {
  s.activeIndex = index;
  s.actionsRemaining = 3;
  s.step = 'iPW2';
  record(s, `${s.investigators[index].name}'s turn begins (3 actions).`);
}

/** Resigning ends the game. The players then resolve the scenario's resign conditions. */
export function resign(s: GameState) {
  if (s.activeIndex == null) return;
  const name = s.investigators[s.activeIndex].name;
  record(s, `${name} resigns. The game ends.`);
  s.resignedBy = name;
  s.actionsRemaining = 0;
}

/** An extra action granted by a card, ability or other effect. */
export function gainAction(s: GameState) {
  if (s.activeIndex == null || s.actionsRemaining >= 9) return;
  s.actionsRemaining += 1;
  record(s, `${s.investigators[s.activeIndex].name} gains an additional action (${s.actionsRemaining} left).`);
}

export function endTurn(s: GameState) {
  if (s.activeIndex != null) {
    const a = s.actionsRemaining;
    record(s, `${s.investigators[s.activeIndex].name} ends their turn` + (a > 0 ? ` (forfeits ${a} action${a === 1 ? '' : 's'}).` : '.'));
  }
  s.actionsRemaining = 0;
  s.step = 'i22';
}

export function newSkillTest(origin: TestOrigin, investigatorIndex: number, skill: SkillTestState['skill']): SkillTestState {
  return {
    origin, investigatorIndex, skill, step: 'st1', baseSkill: 3, difficulty: 2,
    ownCardsCommitted: 0, ownIcons: 0, othersAtLocation: {}, otherIcons: {},
    token: null, tokenModifier: 0, otherModifiers: 0, manualSuccess: null, peril: false,
  };
}

/** Spends an action. Actions that test a skill open the skill test; the rest return to the previous player window. */
export function takeAction(s: GameState, action: ActionKind) {
  const i = s.activeIndex;
  if (i == null || s.actionsRemaining <= 0) return;
  s.actionsRemaining -= 1;
  const inv = s.investigators[i];
  let text = `${inv.name}: ${ACTION_TITLE[action]} action.`;
  if (inv.isEngaged && provokesAoO(action)) text += ' Engaged enemies made attacks of opportunity.';
  record(s, text);
  if (action === 'engage') inv.isEngaged = true;
  const skill = testedSkill(action);
  if (skill) s.skillTest = newSkillTest({ type: 'action', action }, i, skill);
  else s.step = 'iPW2';
}

export function startSkillTest(s: GameState, index: number, source: string, peril = false) {
  const t = newSkillTest({ type: 'other', source }, index, null);
  t.peril = peril;
  s.skillTest = t;
}

// ---- Skill test values ----

export function totalIcons(t: SkillTestState): number {
  return t.ownIcons + Object.values(t.otherIcons).reduce((a, b) => a + b, 0);
}
export function tokenValue(t: SkillTestState): number {
  if (t.token == null) return 0;
  if (typeof t.token === 'number') return t.token;
  return tokenNeedsLookup(t.token) ? t.tokenModifier : 0;
}
export const isAutoFail = (t: SkillTestState) => t.token === 'autoFail';
export function rawSkill(t: SkillTestState): number {
  return t.baseSkill + totalIcons(t) + tokenValue(t) + t.otherModifiers;
}
export function modifiedSkill(t: SkillTestState): number {
  return isAutoFail(t) ? 0 : Math.max(0, rawSkill(t));
}
export const computedSuccess = (t: SkillTestState) => !isAutoFail(t) && modifiedSkill(t) >= t.difficulty;
export function isSuccess(t: SkillTestState): boolean {
  if (t.token == null && t.manualSuccess != null) return t.manualSuccess;
  return computedSuccess(t);
}
export function difficultyLabel(t: SkillTestState): string {
  if (t.origin.type === 'action') {
    if (t.origin.action === 'investigate') return 'Location shroud';
    if (t.origin.action === 'fight') return 'Enemy fight value';
    if (t.origin.action === 'evade') return 'Enemy evade value';
  }
  return 'Test difficulty';
}
export const testCanAdvance = (t: SkillTestState) => t.step !== 'st1' || t.skill != null;
export function testAdvance(t: SkillTestState) {
  const i = stIndex(t.step);
  if (i + 1 < SKILL_TEST_STEPS.length) t.step = SKILL_TEST_STEPS[i + 1];
}
export function testGoBack(t: SkillTestState) {
  const i = stIndex(t.step);
  if (i > 0) t.step = SKILL_TEST_STEPS[i - 1];
}

export function finishSkillTest(s: GameState) {
  const t = s.skillTest;
  if (!t) return;
  const name = s.investigators[t.investigatorIndex].name;
  const verdict = isSuccess(t) ? 'succeeded' : 'failed';
  record(s, `${name} ${verdict} a ${t.skill ? SKILL_TITLE[t.skill].toLowerCase() : ''} test (${modifiedSkill(t)} vs ${t.difficulty}).`);
  if (t.origin.type === 'action') s.step = 'iPW2';
  s.skillTest = null;
}

/** Ends the test with a result the players worked out at the table, skipping the steps. */
export function quickFinishSkillTest(s: GameState, success: boolean) {
  const t = s.skillTest;
  if (!t) return;
  const name = s.investigators[t.investigatorIndex].name;
  const skill = t.skill ? (t.skill === 'intellect' || t.skill === 'agility' ? 'an ' : 'a ') + SKILL_TITLE[t.skill].toLowerCase() : 'a';
  record(s, `${name} ${success ? 'succeeded' : 'failed'} ${skill} test (steps skipped).`);
  if (t.origin.type === 'action') s.step = 'iPW2';
  s.skillTest = null;
}

/** Cancelling a test started by an action gives the action back. */
export function cancelSkillTest(s: GameState) {
  const t = s.skillTest;
  if (!t) return;
  if (t.origin.type === 'action') {
    s.actionsRemaining += 1;
    s.step = 'i21';
  }
  s.skillTest = null;
  record(s, 'Skill test cancelled.');
}

/** Accepts saves from this app (and tolerates missing optional fields). */
export function migrate(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<GameState>;
  if (!Array.isArray(s.investigators) || typeof s.step !== 'string') return null;
  return {
    investigators: s.investigators,
    leadIndex: s.leadIndex ?? 0,
    round: s.round ?? 1,
    step: s.step,
    activeIndex: s.activeIndex ?? null,
    actionsRemaining: s.actionsRemaining ?? 0,
    cursor: s.cursor ?? 0,
    skillTest: s.skillTest ?? null,
    log: s.log ?? [],
    resignedBy: s.resignedBy ?? null,
    ...(s.context ? { context: s.context } : {}),
  };
}
