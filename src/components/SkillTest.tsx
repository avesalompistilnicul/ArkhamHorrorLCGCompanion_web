import { useEffect, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, Diamond, Dice5, Eye, EyeOff, FastForward, Layers, ListOrdered, Wind } from 'lucide-react';
import { useGame, useStore } from '../store';
import {
  type ChaosToken, type GameState, NUMBER_TOKENS, SKILLS, SKILL_TEST_STEPS, SKILL_TITLE, ST_TITLE, SYMBOL_TOKENS, type SkillTestState,
  type SkillTestStep, ACTION_TITLE, stCode, stIndex, stIsWindow, tokenEffectText, tokenIcon, tokenLabel, tokenNeedsLookup,
} from '../model/types';
import {
  cancelSkillTest, difficultyLabel, finishSkillTest, isAutoFail, isSuccess, modifiedSkill, quickFinishSkillTest, rawSkill, record,
  testAdvance, testCanAdvance, testGoBack, tokenValue, totalIcons,
} from '../model/engine';
import { skillTestWindowLines } from '../model/stepInfo';
import { CARD_GUIDE, type CardValueGuide } from '../model/rules';
import { BreakdownRow, BulletList, Dialog, Glyph, Ornament, Sheet, SkillIcon, Toggle, ValueStepper, useUI, useWidth } from '../ui';

export type SkillTestMode = 'fullScreen' | 'inlineSteps' | 'inlineControls';

function useTest() {
  const state = useGame();
  const store = useStore();
  const test = state.skillTest!;
  const update = (change: (t: SkillTestState) => void) => store.mutate((s) => { if (s.skillTest) change(s.skillTest); });
  return { state, store, test, update };
}

/** Walks through a skill test one timing step at a time (Grimoire p. 30). */
export function SkillTestView({ mode }: { mode: SkillTestMode }) {
  const store = useStore();
  if (!store.state?.skillTest) return null;
  const quick = store.skipSkillTestSteps && !store.walkThroughCurrentTest;
  if (mode === 'fullScreen') return <FullScreen quick={quick} />;
  if (mode === 'inlineSteps') return quick ? <QuickPanel showsHeader /> : <InlineSteps />;
  return quick ? <QuickBottomBar /> : <BottomBar />;
}

// ---------- Layouts ----------

function FullScreen({ quick }: { quick: boolean }) {
  const { state, test } = useTest();
  const ui = useUI();
  const width = useWidth();
  return (
    <div className="overlay-full parchment-bg" role="dialog" aria-modal="true" aria-label="Skill Test">
      <header className="topbar blood">
        <div className="side" />
        <div className="title"><div className="main">Skill Test</div></div>
        <div className="side right">
          <button className="icon-btn" aria-label="Skill test rules" onClick={() => ui.openRules({ document: 'grimoire', page: 30 })}><BookOpen size={20} /></button>
        </div>
      </header>
      {quick ? (
        <>
          <div className="scroll flex1">
            <div className="center-col" style={{ maxWidth: 640, padding: 20 }}><QuickPanel showsHeader={false} /></div>
          </div>
          <QuickBottomBar />
        </>
      ) : width >= 900 ? (
        <div className="body-row">
          <div className="col" style={{ width: 380, background: 'rgba(220,207,175,0.4)', borderRight: '2px solid var(--blood)' }}>
            <StepList state={state} test={test} expandCurrent={false} />
          </div>
          <div className="col flex1">
            <div className="scroll flex1">
              <div className="center-col stack gap14" style={{ maxWidth: 720, padding: 24 }}>
                <div className="row" style={{ alignItems: 'baseline' }}>
                  <span className="t-title" style={{ fontSize: 26, color: 'var(--blood)' }}>Skill Test</span>
                  <span className="spacer" />
                  <span className="t-caption soft" style={{ fontSize: 13 }}>Step {stIndex(test.step) + 1} of {SKILL_TEST_STEPS.length}</span>
                </div>
                <Ornament color="var(--blood)" />
                <StepBox step={test.step} />
              </div>
            </div>
            <BottomBar />
          </div>
        </div>
      ) : (
        <>
          <div className="col flex1"><StepList state={state} test={test} expandCurrent /></div>
          <BottomBar />
        </>
      )}
    </div>
  );
}

/** The summary and every step; the current one expands unless it has its own column. */
function StepList({ test, expandCurrent }: { state: GameState; test: SkillTestState; expandCurrent: boolean }) {
  const refs = useRef<Partial<Record<SkillTestStep, HTMLDivElement | null>>>({});
  useEffect(() => {
    const el = refs.current[test.step];
    if (test.step === 'st1') el?.parentElement?.parentElement?.scrollTo({ top: 0 }); // keep the summary in view
    else el?.scrollIntoView({ behavior: 'smooth', block: expandCurrent ? 'start' : 'center' });
  }, [test.step, expandCurrent]);
  return (
    <div className="scroll flex1">
      <div className="stack gap14 center-col" style={{ padding: 16, maxWidth: 760 }}>
        <SummaryCard />
        {SKILL_TEST_STEPS.map((s) => (
          <div key={s} ref={(el) => { refs.current[s] = el; }} style={{ scrollMarginTop: 12 }}>
            <StepBox step={s} expanded={expandCurrent} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** The test inside the tracker: header, a strip of all steps, then the current one. */
function InlineSteps() {
  const { test } = useTest();
  const ui = useUI();
  return (
    <div className="stack gap14">
      <div className="row gap8" style={{ alignItems: 'baseline' }}>
        <Dice5 size={22} color="var(--blood)" />
        <span className="t-title" style={{ fontSize: 24, color: 'var(--blood)' }}>Skill Test</span>
        <span className="spacer" />
        <span className="t-caption soft" style={{ fontSize: 13 }}>Step {stIndex(test.step) + 1} of {SKILL_TEST_STEPS.length}</span>
        <button className="link-btn" style={{ color: 'var(--blood)', marginLeft: 8 }} onClick={() => ui.openRules({ document: 'grimoire', page: 30 })}>
          <BookOpen size={14} /> Rules
        </button>
      </div>
      <Ornament color="var(--blood)" />
      <SummaryCard />
      <div className="st-strip">
        {SKILL_TEST_STEPS.map((s) => {
          const cur = s === test.step;
          const done = stIndex(s) < stIndex(test.step);
          const tint = stIsWindow(s) ? 'var(--blood)' : 'var(--teal)';
          return (
            <div key={s} className={'st-chip' + (cur ? ' cur' : '')} aria-label={ST_TITLE[s] + (cur ? ', current' : done ? ', done' : '')}
              style={cur ? { color: tint } : { background: `color-mix(in srgb, ${tint} ${done ? 50 : 85}%, transparent)` }}>
              {stIsWindow(s) ? <Diamond size={10} fill="currentColor" /> : stCode(s)}
            </div>
          );
        })}
      </div>
      <StepBox step={test.step} />
    </div>
  );
}

// ---------- Steps skipped ----------

/** The whole test in one card: the players resolve it with their cards and record the outcome. */
function QuickPanel({ showsHeader }: { showsHeader: boolean }) {
  const { store, test } = useTest();
  const finish = (success: boolean) => store.mutate((s) => quickFinishSkillTest(s, success));
  return (
    <div className="stack gap14">
      {showsHeader && (
        <>
          <div className="row gap8"><Dice5 size={22} color="var(--blood)" /><span className="t-title" style={{ fontSize: 24, color: 'var(--blood)' }}>Skill Test</span></div>
          <Ornament color="var(--blood)" />
        </>
      )}
      <SummaryCard />
      <div className="quick-card stack gap12">
        <div className="row gap8 t-heading" style={{ fontSize: 18 }}><FastForward size={18} fill="currentColor" /> Resolve it at the table</div>
        <div style={{ fontSize: 14 }}>Step-by-step guidance is off. Commit cards, reveal a chaos token and apply the result with your cards, then record how it went.</div>
        {test.origin.type === 'other' && (
          <>
            <div className="t-caption" style={{ opacity: 0.85 }}>Skill tested (optional, for the game log)</div>
            <SkillPicker />
          </>
        )}
        <div className="row gap10">
          <button className="outcome-btn" onClick={() => finish(true)}>Succeeded</button>
          <button className="outcome-btn" onClick={() => finish(false)}>Failed</button>
        </div>
        <div className="t-caption" style={{ opacity: 0.85 }}>Need the steps this time? Tap Show the Steps. To always see them, turn this off in the game menu (☰).</div>
      </div>
    </div>
  );
}

function QuickBottomBar() {
  const { store } = useTest();
  return (
    <div className="bottombar blood">
      <button className="btn-secondary blood" style={{ minWidth: 90 }} onClick={() => store.mutate(cancelSkillTest)}>Cancel</button>
      <button className="btn-primary" style={{ background: 'var(--blood)' }} onClick={() => store.setWalkThroughCurrentTest(true)}>
        <ListOrdered size={18} /> Show the Steps
      </button>
    </div>
  );
}

// ---------- Summary ----------

function originText(t: SkillTestState): string {
  return t.origin.type === 'action' ? `${ACTION_TITLE[t.origin.action]} action` : t.origin.source;
}

function SummaryCard() {
  const { state, test } = useTest();
  const tester = state.investigators[test.investigatorIndex].name;
  return (
    <div className="framed stack gap8">
      <div className="row">
        <div className="stack" style={{ gap: 2 }}>
          <span className="t-title" style={{ fontSize: 22, color: 'var(--frame)' }}>{tester}</span>
          <span className="t-caption soft" style={{ fontSize: 13 }}>{originText(test)}</span>
        </div>
        <span className="spacer" />
        {test.skill && (
          <span className="row gap6 t-heading" style={{ color: 'var(--teal)', fontSize: 15 }}>
            <SkillIcon skill={test.skill} size={22} /> {SKILL_TITLE[test.skill]}
          </span>
        )}
      </div>
      {test.peril && <div className="peril-banner"><EyeOff size={14} /> Peril: {tester} resolves this alone</div>}
      {stIndex(test.step) >= stIndex('st5') && (
        <div className="row gap8" style={{ justifyContent: 'center', alignItems: 'baseline' }}>
          <span className="t-heading" style={{ fontSize: 16 }}>Skill {modifiedSkill(test)}</span>
          <span className="t-caption">vs</span>
          <span className="t-heading" style={{ fontSize: 16 }}>Difficulty {test.difficulty}</span>
        </div>
      )}
    </div>
  );
}

// ---------- Step boxes ----------

function doneSummary(step: SkillTestStep, t: SkillTestState): string {
  switch (step) {
    case 'st1': return t.skill ? SKILL_TITLE[t.skill] : '';
    case 'st2': return `+${totalIcons(t)} icons`;
    case 'st3': return t.token != null ? tokenLabel(t.token) : 'Not recorded';
    case 'st5': return `${modifiedSkill(t)}`;
    case 'st6': return isSuccess(t) ? 'Success' : 'Fail';
    default: return '';
  }
}

function StepBox({ step, expanded = true }: { step: SkillTestStep; expanded?: boolean }) {
  const { test } = useTest();
  const current = step === test.step;
  const done = stIndex(step) < stIndex(test.step);
  const status = current ? 'current' : done ? 'done' : 'upcoming';
  return (
    <div className={`step ${stIsWindow(step) ? 'blood' : 'teal'} ${status}`}>
      <div className="row gap10">
        <span className="badge" style={{ minWidth: 40 }}>{stCode(step)}</span>
        <span className="step-title">{ST_TITLE[step]}</span>
        <span className="spacer" />
        {done && <span className="t-caption" style={{ color: 'var(--teal)' }}>{doneSummary(step, test)}</span>}
      </div>
      {current && expanded && <div className="ctx" style={{ marginTop: 10 }}><StepContent step={step} /></div>}
    </div>
  );
}

function StepContent({ step }: { step: SkillTestStep }) {
  const { state, test, update } = useTest();
  const [guide, setGuide] = useState<CardValueGuide | null>(null);
  const tester = state.investigators[test.investigatorIndex].name;
  const fromTestAction = test.origin.type === 'action' && ['investigate', 'fight', 'evade'].includes(test.origin.action);
  const cardGuide: CardValueGuide | null = test.origin.type === 'action' && ['investigate', 'fight', 'evade'].includes(test.origin.action)
    ? (test.origin.action as CardValueGuide) : null;

  switch (step) {
    case 'st1':
      return (
        <div className="stack gap10">
          <div style={{ fontSize: 14 }}>{fromTestAction
            ? 'The action sets the skill. Set the values printed on the cards.'
            : `Pick the skill the card or rule asks for. If you can choose, ${tester} decides now.`}</div>
          <SkillPicker />
          <ValueStepper title={`${tester}'s base ${test.skill ? SKILL_TITLE[test.skill].toLowerCase() : 'skill'}`} value={test.baseSkill} min={0} max={10}
            onChange={(v) => update((t) => { t.baseSkill = v; })} />
          <ValueStepper title={difficultyLabel(test)} value={test.difficulty} min={0} max={12} onChange={(v) => update((t) => { t.difficulty = v; })} />
          {cardGuide && (
            <button className="btn-ondark" onClick={() => setGuide(cardGuide)}><Eye size={16} /> Where is the {CARD_GUIDE[cardGuide].valueName} on the card?</button>
          )}
          {test.origin.type === 'other' && (
            <Toggle label="Peril encounter" checked={test.peril} onChange={(v) => update((t) => { t.peril = v; })} />
          )}
          {guide && <CardGuideSheet guide={guide} onClose={() => setGuide(null)} />}
        </div>
      );
    case 'window1':
    case 'window2':
      return <BulletList lines={skillTestWindowLines(step, tester, test.peril)} />;
    case 'st2':
      return <CommitStep />;
    case 'st3':
      return (
        <div className="stack gap10">
          <div style={{ fontSize: 14 }}>{tester} draws one chaos token at random from the bag.</div>
          <div className="t-caption" style={{ opacity: 0.85 }}>Recording it is optional: pick it to have the result worked out for you, or skip and decide the outcome yourself in ST.6. Tap a selected token again to clear it.</div>
          <TokenGrid selected={test.token} onSelect={(tok) => update((t) => {
            t.token = t.token === tok ? null : tok;
            t.tokenModifier = 0;
            t.manualSuccess = null;
          })} />
        </div>
      );
    case 'st4':
      return (
        <div className="stack gap10" style={{ fontSize: 14 }}>
          {test.token != null ? (
            <>
              <div>{tokenEffectText(test.token)}</div>
              {tokenNeedsLookup(test.token) && (
                <ValueStepper title={`${tokenLabel(test.token)} modifier`} value={test.tokenModifier} min={-10} max={5} signed
                  onChange={(v) => update((t) => { t.tokenModifier = v; })} />
              )}
            </>
          ) : (
            <div>No token recorded. Apply the revealed token's effect yourself. A symbol token uses the scenario reference card, an Elder Sign your investigator card, and an Auto-fail means the test fails.</div>
          )}
        </div>
      );
    case 'st5':
      return (
        <div className="stack gap8">
          <div style={{ fontSize: 14 }}>Start with the base skill and apply every modifier:</div>
          <BreakdownRow label={`Base ${test.skill ? SKILL_TITLE[test.skill].toLowerCase() : 'skill'}`} value={test.baseSkill} signed={false} />
          <BreakdownRow label="Committed icons" value={totalIcons(test)} signed />
          {test.token != null
            ? <BreakdownRow label={`Chaos token (${tokenLabel(test.token)})`} value={tokenValue(test)} signed />
            : <div className="row"><span style={{ fontSize: 14 }}>Chaos token</span><span className="spacer" /><span className="t-caption" style={{ opacity: 0.85 }}>not recorded</span></div>}
          <ValueStepper title="Other card modifiers" value={test.otherModifiers} min={-10} max={10} signed onChange={(v) => update((t) => { t.otherModifiers = v; })} />
          <hr className="light" />
          <div className="row">
            <span className="t-heading" style={{ fontSize: 16 }}>{test.token == null ? 'Value before the token' : 'Modified skill value'}</span>
            <span className="spacer" />
            <span className="t-title" style={{ fontSize: 24 }}>{modifiedSkill(test)}</span>
          </div>
          {isAutoFail(test) ? <div className="t-caption">Auto-fail: the skill value counts as 0.</div>
            : rawSkill(test) < 0 ? <div className="t-caption">A skill value can't go below 0.</div> : null}
        </div>
      );
    case 'st6': {
      if (test.token == null) {
        const needed = test.difficulty - modifiedSkill(test);
        const ok = isSuccess(test);
        return (
          <div className="stack gap10">
            <div style={{ fontSize: 14 }}>Without the token, {tester}'s value is {modifiedSkill(test)} against difficulty {test.difficulty}.</div>
            <div className="t-caption" style={{ opacity: 0.85 }}>{needed <= 0
              ? `Any token of ${needed === 0 ? '0' : needed} or better succeeds (Auto-fail always fails).`
              : `The token must be +${needed} or better to succeed.`}</div>
            <div className="t-heading" style={{ fontSize: 15 }}>How did the test go?</div>
            <div className="row gap8">
              <button className={'outcome-btn' + (ok ? ' on' : '')} aria-pressed={ok} onClick={() => update((t) => { t.manualSuccess = true; })}>Success</button>
              <button className={'outcome-btn' + (!ok ? ' on' : '')} aria-pressed={!ok} onClick={() => update((t) => { t.manualSuccess = false; })}>Failure</button>
            </div>
          </div>
        );
      }
      const ok = isSuccess(test);
      const ms = modifiedSkill(test);
      return (
        <div className="stack gap6" style={{ alignItems: 'center', textAlign: 'center' }}>
          <div className="t-title" style={{ fontSize: 30, letterSpacing: 3, color: ok ? 'var(--moss)' : 'var(--blood-pale)' }}>{ok ? 'SUCCESS' : 'FAILURE'}</div>
          <div className="t-heading" style={{ fontSize: 15 }}>{ms} vs difficulty {test.difficulty}</div>
          <div style={{ fontSize: 14, opacity: 0.9 }}>{ok ? `Succeeded by ${ms - test.difficulty}.` : isAutoFail(test) ? 'Automatic failure.' : `Failed by ${test.difficulty - ms}.`}</div>
        </div>
      );
    }
    case 'st7': {
      const others = state.investigators.filter((_, i) => i !== test.investigatorIndex).map((i) => i.name);
      return (
        <div className="stack gap8">
          <BulletList lines={resultLines(test, tester, others)} />
          {test.origin.type === 'action' && test.origin.action === 'evade' && isSuccess(test) && <DisengageControl />}
          <div className="t-caption" style={{ opacity: 0.85 }}>Committed cards and other effects may add results. If several apply, {tester} picks the order.</div>
        </div>
      );
    }
    case 'st8':
      return <BulletList lines={['Discard every card committed to this test.', 'Return every revealed chaos token to the chaos bag.', '"After the test" effects can trigger now.']} />;
  }
}

/** After a successful evade, lets the player clear the investigator's engaged status.
 *  It's optional because other enemies may still be engaged with them. */
function DisengageControl() {
  const { state, store, test } = useTest();
  const index = test.investigatorIndex;
  const inv = state.investigators[index];
  return (
    <button className="btn-ondark" title={`Use when no other enemy is still engaged with ${inv.name}`}
      onClick={() => store.mutate((s) => {
        const x = s.investigators[index];
        x.isEngaged = !x.isEngaged;
        record(s, x.isEngaged ? `${x.name} is engaged again.` : `${x.name} is no longer engaged.`);
      })}>
      {inv.isEngaged ? <><Wind size={16} /> Set {inv.name} to Disengaged</> : <><CheckCircle2 size={16} /> {inv.name} is Disengaged (tap to undo)</>}
    </button>
  );
}

function SkillPicker() {
  const { test, update } = useTest();
  return (
    <div className="row gap6" role="radiogroup" aria-label="Skill">
      {SKILLS.map((sk) => (
        <button key={sk} role="radio" aria-checked={test.skill === sk} className={'pick-btn' + (test.skill === sk ? ' on' : '')}
          onClick={() => update((t) => { t.skill = sk; })}>
          <SkillIcon skill={sk} size={24} />
          <span>{SKILL_TITLE[sk]}</span>
        </button>
      ))}
    </div>
  );
}

function CommitStep() {
  const { state, test, update } = useTest();
  const tester = state.investigators[test.investigatorIndex];
  const others = state.investigators.filter((i) => i.id !== tester.id);
  const skillName = test.skill ? ((test.skill === 'intellect' || test.skill === 'agility' ? 'an ' : 'a ') + SKILL_TITLE[test.skill].toLowerCase()) : 'a matching';
  return (
    <div className="stack gap12">
      <div style={{ fontSize: 14 }}>Only cards with {skillName} icon or a wild (?) icon can be committed. You don't pay their cost. Each matching icon gives +1.</div>
      <div className="dark-box stack gap8">
        <div className="row gap8 t-heading" style={{ fontSize: 15 }}><Layers size={16} /> {tester.name} (testing): any number of cards</div>
        <ValueStepper title="Cards committed" value={test.ownCardsCommitted} min={0} max={15} onChange={(v) => update((t) => { t.ownCardsCommitted = v; })} />
        <ValueStepper title="Matching icons on them" value={test.ownIcons} min={0} max={30} onChange={(v) => update((t) => { t.ownIcons = v; })} />
      </div>
      {others.map((o) => {
        const at = test.othersAtLocation[o.id] ?? false;
        return (
          <div className="dark-box stack gap8" key={o.id}>
            {test.peril ? (
              <div className="row gap8 t-heading" style={{ fontSize: 15 }}><EyeOff size={16} /> {o.name} can't commit (Peril)</div>
            ) : (
              <>
                <Toggle label={`${o.name} is at the same location`} checked={at}
                  onChange={(v) => update((t) => { t.othersAtLocation[o.id] = v; if (!v) t.otherIcons[o.id] = 0; })} />
                {at ? (
                  <>
                    <div className="t-caption" style={{ opacity: 0.9 }}>{o.name} may commit at most 1 card.</div>
                    <ValueStepper title="Matching icons on that card" value={test.otherIcons[o.id] ?? 0} min={0} max={5}
                      onChange={(v) => update((t) => { t.otherIcons[o.id] = v; })} />
                  </>
                ) : <div className="t-caption" style={{ opacity: 0.9 }}>Investigators at other locations can't commit cards.</div>}
              </>
            )}
          </div>
        );
      })}
      <div className="row">
        <span className="t-heading" style={{ fontSize: 15 }}>Total bonus</span>
        <span className="spacer" />
        <span className="t-title" style={{ fontSize: 22 }}>+{totalIcons(test)}</span>
      </div>
    </div>
  );
}

function resultLines(t: SkillTestState, tester: string, others: string[]): string[] {
  const ok = isSuccess(t);
  const a = t.origin.type === 'action' ? t.origin.action : null;
  if (a === 'investigate') return ok
    ? [`${tester} discovers 1 clue at their location (more if a card says so).`]
    : ['No clue is discovered.', `Haunted location? ${tester} resolves its "Haunted –" abilities.`];
  if (a === 'fight') {
    if (ok) return ['Deal 1 damage to the enemy (plus any extra damage from cards).', 'If its damage reaches its health, it is defeated. Doomed enemies place 1 doom on the agenda. Victory X enemies go to the victory display.'];
    const lines = ['The attack misses.', `Retaliate: a ready Retaliate enemy attacks ${tester}.`];
    if (others.length) lines.push(`If the enemy was engaged with ${others.join(' or ')}, the damage is dealt to that investigator instead.`);
    return lines;
  }
  if (a === 'evade') return ok
    ? [`Exhaust the enemy and disengage it from ${tester}. It stays at the location.`, `If no other enemy is still engaged with ${tester}, set their status to Disengaged below.`]
    : ['The enemy stays engaged.', `Alert: a ready Alert enemy attacks ${tester}.`];
  return ok
    ? ['Apply the success result written on the card or rule that started the test.']
    : [`Apply the failure result written on the card or rule that started the test. Many treacheries scale with how much you failed by (${t.difficulty - modifiedSkill(t)}).`];
}

export function TokenGrid({ selected, onSelect }: { selected: ChaosToken | null; onSelect: (t: ChaosToken) => void }) {
  const btn = (tok: ChaosToken) => {
    const on = selected === tok;
    const icon = tokenIcon(tok);
    return (
      <button key={String(tok)} className={'token-btn' + (on ? ' on' : '')} aria-pressed={on} aria-label={tokenLabel(tok)} onClick={() => onSelect(tok)}>
        <span className={'coin' + (tok === 'elderSign' ? ' elder' : '')}>{icon ? <Glyph name={icon} size={30} /> : tokenLabel(tok)}</span>
        {icon && <span className="tlabel">{tokenLabel(tok)}</span>}
      </button>
    );
  };
  return (
    <div className="stack gap14">
      <div className="token-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>{NUMBER_TOKENS.map(btn)}</div>
      <div className="token-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', rowGap: 12 }}>{SYMBOL_TOKENS.map(btn)}</div>
    </div>
  );
}

// ---------- Bottom bar ----------

function BottomBar() {
  const { store, test, update } = useTest();
  const [confirmSkip, setConfirmSkip] = useState(false);
  const next = test.step === 'st1' ? (test.skill == null ? 'Choose a skill' : 'Begin Test')
    : test.step === 'st3' ? (test.token == null ? 'Skip Token' : 'Next Step') : 'Next Step';
  return (
    <div className="bottombar blood">
      <button className="btn-secondary blood" style={{ minWidth: 90 }}
        onClick={() => (test.step === 'st1' ? store.mutate(cancelSkillTest) : update(testGoBack))}>
        {test.step === 'st1' ? 'Cancel' : 'Back'}
      </button>
      {test.step !== 'st8' && (
        <button className="btn-secondary blood" onClick={() => setConfirmSkip(true)} title="Record the result and end the test without the remaining steps">
          <FastForward size={16} /> Skip
        </button>
      )}
      <button className="btn-primary" style={{ background: 'var(--blood)' }} disabled={!testCanAdvance(test)}
        onClick={() => (test.step === 'st8' ? store.mutate(finishSkillTest) : update(testAdvance))}>
        {test.step === 'st8' ? 'Finish Test' : next}
      </button>
      {confirmSkip && (
        <Dialog title="Skip the rest of this test?" message="Resolve it at the table. The result goes in the game log and the test ends here."
          actions={[
            { label: 'It Succeeded', onSelect: () => store.mutate((s) => quickFinishSkillTest(s, true)) },
            { label: 'It Failed', onSelect: () => store.mutate((s) => quickFinishSkillTest(s, false)) },
            { label: 'Keep Going', role: 'cancel' },
          ]}
          onClose={() => setConfirmSkip(false)} />
      )}
    </div>
  );
}

// ---------- Card value guide ----------

export function CardGuideSheet({ guide, onClose }: { guide: CardValueGuide; onClose: () => void }) {
  const g = CARD_GUIDE[guide];
  return (
    <Sheet onClose={onClose} medium label={g.title}>
      <header className="topbar">
        <div className="side" />
        <div className="title"><div className="main">{g.title}</div></div>
        <div className="side right"><button className="text-btn" onClick={onClose}>Done</button></div>
      </header>
      <div className="scroll">
        <div className="stack gap16" style={{ padding: 16, color: 'var(--ink)' }}>
          <img className="card-guide-img" src={g.image} alt={`Card with the ${g.valueName} highlighted`} />
          <div style={{ fontSize: 16, lineHeight: 1.4 }}>{g.explanation}</div>
          <div className="t-caption soft">From the Rulebook, page {g.rulebookPage}.</div>
        </div>
      </div>
    </Sheet>
  );
}
