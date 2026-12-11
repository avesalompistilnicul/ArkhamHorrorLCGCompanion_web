// The logic checks from the iPad app's specification (section 12), ported to Vitest.
import { describe, expect, it } from 'vitest';
import {
  advance, beginTurn, canAdvance, endTurn, finishSkillTest, gainAction, isSuccess, migrate, modifiedSkill, newGame, playerOrder,
  quickFinishSkillTest, resign, startSkillTest, takeAction, testAdvance, cancelSkillTest,
} from '../src/model/engine';
import { SKILL_TITLE } from '../src/model/types';

const game = () => newGame(['Roland', 'Daisy'], 1);

describe('round engine', () => {
  it('starts player order with the lead investigator', () => {
    expect(playerOrder(game())).toEqual([1, 0]);
  });

  it('starts round 1 at step 2.1 (Mythos skipped)', () => {
    const s = game();
    expect(s.round).toBe(1);
    expect(s.step).toBe('i1');
  });

  it("can't advance from 2.2 until an investigator is chosen", () => {
    const s = game();
    advance(s);
    advance(s);
    expect(s.step).toBe('i2');
    expect(canAdvance(s)).toBe(false);
  });

  it('spends an action on Investigate and opens a skill test', () => {
    const s = game();
    beginTurn(s, 0);
    takeAction(s, 'investigate');
    expect(s.actionsRemaining).toBe(2);
    expect(s.skillTest?.skill).toBe('intellect');
  });

  it('computes skill test results', () => {
    const s = game();
    beginTurn(s, 0);
    takeAction(s, 'investigate');
    const t = s.skillTest!;
    t.baseSkill = 3; t.ownIcons = 1; t.token = 0; t.difficulty = 4;
    expect(isSuccess(t)).toBe(true);
    t.token = 'autoFail';
    expect(modifiedSkill(t)).toBe(0);
    expect(isSuccess(t)).toBe(false);
    t.token = -8;
    expect(modifiedSkill(t)).toBe(0);
  });

  it('returns to the player window after a test started by an action', () => {
    const s = game();
    beginTurn(s, 0);
    takeAction(s, 'fight');
    finishSkillTest(s);
    expect(s.skillTest).toBeNull();
    expect(s.step).toBe('iPW2');
  });

  it('runs both turns, then the enemy and upkeep phases, into round 2', () => {
    const s = game();
    beginTurn(s, 0);
    endTurn(s);
    expect(s.step).toBe('i22');
    advance(s);
    expect(s.step).toBe('i2');
    beginTurn(s, 1);
    endTurn(s);
    advance(s);
    expect(s.step).toBe('i3');
    advance(s);
    expect(s.step).toBe('e1');
    advance(s); // e2
    advance(s); // ePW1
    advance(s); // e3, first investigator
    expect(s.step).toBe('e3');
    advance(s);
    expect(s.step).toBe('ePW1');
    expect(s.cursor).toBe(1);
    advance(s); // e3, second investigator
    advance(s);
    expect(s.step).toBe('ePW2');
    advance(s);
    expect(s.step).toBe('e4');
    advance(s);
    expect(s.step).toBe('u1');
    for (let i = 0; i < 7; i++) advance(s);
    expect(s.round).toBe(2);
    expect(s.step).toBe('m1');
    expect(s.investigators.every((i) => !i.hasTakenTurn)).toBe(true);
  });

  it('draws encounter cards in player order, then goes to the player window', () => {
    const s = game();
    s.step = 'm4';
    advance(s);
    expect(s.step).toBe('m4');
    expect(s.cursor).toBe(1);
    advance(s);
    expect(s.step).toBe('mPW');
  });

  it('round-trips the save format through JSON', () => {
    const s = game();
    beginTurn(s, 0);
    takeAction(s, 'evade');
    expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('handles optional token recording and manual results', () => {
    const s = game();
    startSkillTest(s, 0, 'Card effect');
    const t = s.skillTest!;
    t.skill = 'willpower';
    for (let i = 0; i < 4; i++) testAdvance(t); // to ST.3
    expect(t.step).toBe('st3');
    testAdvance(t); // skipped without a token
    expect(t.step).toBe('st4');
    t.baseSkill = 1; t.difficulty = 3;
    expect(isSuccess(t)).toBe(false); // computed result applies
    t.manualSuccess = true;
    expect(isSuccess(t)).toBe(true); // manual success applies without a token
    t.token = 1;
    expect(isSuccess(t)).toBe(false); // a recorded token overrides it
  });

  it('calls the combat skill "Fight"', () => {
    expect(SKILL_TITLE.combat).toBe('Fight');
  });

  it('lets a gained action be taken after running out, and only during a turn', () => {
    const s = game();
    gainAction(s);
    expect(s.actionsRemaining).toBe(0);
    beginTurn(s, 0);
    takeAction(s, 'draw'); takeAction(s, 'draw'); takeAction(s, 'draw');
    expect(s.actionsRemaining).toBe(0);
    gainAction(s);
    takeAction(s, 'move');
    expect(s.actionsRemaining).toBe(0);
    expect(s.log.at(-1)?.text).toContain('Move action');
  });

  it('ends the game on resign, and older saves without resignedBy still load', () => {
    const s = game();
    beginTurn(s, 0);
    resign(s);
    expect(s.resignedBy).toBe('Roland');
    const old = JSON.parse(JSON.stringify(game()));
    delete old.resignedBy;
    expect(migrate(old)?.resignedBy).toBeNull();
  });

  it('gives the action back when a test is cancelled, and logs a skipped test', () => {
    const s = game();
    beginTurn(s, 0);
    takeAction(s, 'investigate');
    cancelSkillTest(s);
    expect(s.actionsRemaining).toBe(3);
    expect(s.step).toBe('i21');
    takeAction(s, 'evade');
    quickFinishSkillTest(s, true);
    expect(s.log.at(-1)?.text).toBe('Roland succeeded an agility test (steps skipped).');
  });
});
