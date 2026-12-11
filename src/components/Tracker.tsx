import { useEffect, useRef, useState } from 'react';
import {
  BookOpen, BookOpenText, ChevronRight, ChevronsRight, CircleEllipsis, Crown, DoorOpen, Flag, Flame, Link2, Menu, RotateCcw,
  Save, ScrollText, SealCheck, Undo2, Unlink2, FastForward, Book, BookA,
} from './icons';
import { useGame, useStore } from '../store';
import { PHASES, PHASE_CHART, PHASE_NUMERAL, PHASE_TITLE, type GameState, type StepID } from '../model/types';
import { STEP_INFO } from '../model/stepInfo';
import { advance, canAdvance, currentPhase, isOver, playerOrder, startSkillTest } from '../model/engine';
import { ActionPips, Dialog, MenuButton, NumberedList, Ornament, RoomyContext, layoutFor, useUI, useWidth } from '../ui';
import { StepRow, type StepStatus } from './StepRow';
import { SkillTestView } from './SkillTest';
import { ScenarioBanner, gameScenario } from './campaign/InGame';
import { SetupGuideSheet, type SetupInfo } from './campaign/SetupGuide';
import { StorySheet } from './campaign/Story';
import { storyFor } from '../model/story';
import { useCampaigns } from '../campaignStore';
import { useNav } from '../nav';
import { House, Trash2, BookOpenCheck, ClipboardList, ScrollText as LogIcon, ShoppingBag, Volume2 } from 'lucide-react';

export function Tracker() {
  const store = useStore();
  const state = useGame();
  const ui = useUI();
  const layout = layoutFor(useWidth());
  const [toast, setToast] = useState(false);
  const [resetDialog, setResetDialog] = useState(false);
  const [restartDialog, setRestartDialog] = useState(false);
  const [abandonDialog, setAbandonDialog] = useState(false);
  const nav = useNav();
  const phase = currentPhase(state);
  const scenario = gameScenario(state);
  const ctx = state.context;
  const campaigns = useCampaigns();
  const [sheet, setSheet] = useState<null | 'setup' | 'story'>(null);
  const campaign = ctx?.kind === 'campaign' ? campaigns.get(ctx.campaignId) : undefined;
  const intro = scenario?.step ? storyFor(scenario.def.id, scenario.step.id, 'intro', campaign?.notes) : [];
  const setupInfo: SetupInfo = {
    def: scenario?.def.id, step: scenario?.step, difficulty: ctx?.kind === 'standalone' ? ctx.difficulty : campaign?.difficulty,
    notes: campaign?.notes, bag: ctx?.kind === 'standalone' ? ctx.bag : campaign?.bag, campaignPlay: ctx?.kind === 'campaign', standalone: ctx?.kind === 'standalone',
    investigators: state.investigators.map((i) => {
      const ci = campaign?.investigators.find((x) => (x.investigator || x.player) === i.name);
      return { name: i.name, physical: ci?.physical, mental: ci?.mental };
    }),
    lead: state.investigators[state.leadIndex]?.name,
  };
  const openGuide = () => scenario && ui.openRules({ document: scenario.def.guide, page: scenario.step?.setupPage ?? scenario.step?.page ?? 1 });

  const saveGame = () => {
    if (store.save()) {
      setToast(true);
      setTimeout(() => setToast(false), 1600);
    }
  };

  // Keyboard shortcuts on a computer: ⌘/Ctrl+Z undo, ⌘/Ctrl+S save.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.key === 'z' && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); store.undo(); }
      if (e.key === 's') { e.preventDefault(); saveGame(); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  const testFullScreen = state.skillTest != null && layout !== 'wide';

  return (
    <div className="screen parchment-bg">
      <header className="topbar">
        <div className="side">
          <MenuButton label="Game menu" items={ctx?.kind === 'campaign' ? [
            { section: scenario?.def.title, label: 'Campaign Log', icon: <LogIcon size={17} />, onSelect: () => nav.openCampaignLog(ctx.campaignId) },
            { section: scenario?.def.title, label: 'Campaign Guide', icon: <BookOpen size={17} />, onSelect: openGuide },
            { section: scenario?.def.title, label: 'Record Resolution…', icon: <Flag size={17} />, onSelect: () => nav.openResolution(ctx.campaignId) },
            { section: 'Game', label: 'Skip Skill Test Steps', icon: <FastForward size={17} />, checked: store.skipSkillTestSteps, onSelect: () => store.setSkipSkillTestSteps(!store.skipSkillTestSteps) },
            { section: 'Game', label: 'Back to Campaign', icon: <House size={17} />, onSelect: () => store.reset(false) },
            { section: 'Game', label: 'Restart Scenario…', icon: <RotateCcw size={17} />, destructive: true, onSelect: () => setRestartDialog(true) },
            { section: 'Game', label: 'Abandon Campaign…', icon: <Trash2 size={17} />, destructive: true, onSelect: () => setAbandonDialog(true) },
          ] : [
            ...(ctx?.kind === 'standalone' ? [
              { section: scenario?.step?.title, label: 'Chaos Bag', icon: <ShoppingBag size={17} />, onSelect: nav.openStandaloneBag },
              { section: scenario?.step?.title, label: 'Scenario Guide', icon: <BookOpen size={17} />, onSelect: openGuide },
              ...(scenario?.step?.resolutions ? [{ section: scenario?.step?.title, label: 'Read a Resolution…', icon: <Flag size={17} />, onSelect: nav.openStandaloneResolutions }] : []),
            ] : []),
            { section: ctx ? 'Game' : undefined, label: 'Save Game', icon: <Save size={17} />, onSelect: saveGame },
            { section: ctx ? 'Game' : undefined, label: 'Skip Skill Test Steps', icon: <FastForward size={17} />, checked: store.skipSkillTestSteps, onSelect: () => store.setSkipSkillTestSteps(!store.skipSkillTestSteps) },
            { section: ctx ? 'Game' : undefined, label: 'Main Menu (keep saved game)', icon: <House size={17} />, onSelect: () => store.reset(false) },
            { section: ctx ? 'Game' : undefined, label: 'Reset…', icon: <RotateCcw size={17} />, destructive: true, onSelect: () => setResetDialog(true) },
          ]}><Menu size={22} /></MenuButton>
        </div>
        <div className="title">
          <div className="main">Round {state.round}</div>
          <div className="sub">{PHASE_TITLE[phase]} Phase</div>
        </div>
        <div className="side right">
          {scenario
            ? <button className="icon-btn" aria-label="Campaign guide" title="Campaign guide (PDF)" onClick={openGuide}><BookOpenCheck size={20} /></button>
            : <button className="icon-btn" aria-label="Save game" title="Save game" onClick={saveGame}><Save size={20} /></button>}
          <MenuButton label="More" align="right" items={[
            ...playerOrder(state).map((i) => ({
              section: 'Start a skill test for…', label: state.investigators[i].name,
              onSelect: () => store.mutate((s) => startSkillTest(s, i, 'Card effect')),
            })),
            { section: 'Rules', label: 'Rulebook', icon: <Book size={17} />, onSelect: () => ui.openRules({ document: 'rulebook', page: 1 }) },
            { section: 'Rules', label: 'Arkham Grimoire', icon: <BookA size={17} />, onSelect: () => ui.openRules({ document: 'grimoire', page: 1 }) },
            ...(scenario ? [{ section: 'Rules', label: `${scenario.def.title} Guide`, icon: <BookOpen size={17} />, onSelect: openGuide }] : []),
            ...(intro.length ? [{ section: 'Rules', label: 'Scenario Intro (narrated)', icon: <Volume2 size={17} />, onSelect: () => setSheet('story') }] : []),
            { section: 'Rules', label: 'Setup Guide', icon: <ClipboardList size={17} />, onSelect: () => setSheet('setup') },
          ]}><CircleEllipsis size={21} /></MenuButton>
          <button className="icon-btn" aria-label="Glossary" title="Glossary" onClick={ui.openGlossary}><BookOpenText size={21} /></button>
        </div>
      </header>

      {layout === 'compact' && <CompactLayout state={state} />}
      {layout === 'split' && <SplitLayout state={state} />}
      {layout === 'wide' && <WideLayout state={state} />}

      {testFullScreen && <SkillTestView mode="fullScreen" />}
      {toast && <div className="toast" role="status"><SealCheck size={17} /> Game saved</div>}
      {resetDialog && (
        <Dialog message="Unsaved progress in this game will be lost."
          actions={[
            { label: 'New Game (keep saved game)', onSelect: () => store.reset(false) },
            { label: 'Reset Everything (delete save)', role: 'destructive', onSelect: () => store.reset(true) },
            { label: 'Cancel', role: 'cancel' },
          ]}
          onClose={() => setResetDialog(false)} />
      )}
      {sheet === 'setup' && <SetupGuideSheet info={setupInfo} onClose={() => setSheet(null)} />}
      {sheet === 'story' && scenario && <StorySheet def={scenario.def.id} passages={intro} heading="Scenario Intro" onClose={() => setSheet(null)} />}
      {abandonDialog && ctx?.kind === 'campaign' && (
        <Dialog title="Abandon this campaign?" message="The campaign log and the scenario in progress will be deleted. This can’t be undone."
          actions={[
            { label: 'Abandon Campaign', role: 'destructive', onSelect: () => { const id = ctx.campaignId; nav.go({ name: 'menu' }); store.reset(false); campaigns.remove(id); } },
            { label: 'Cancel', role: 'cancel' },
          ]}
          onClose={() => setAbandonDialog(false)} />
      )}
      {restartDialog && ctx?.kind === 'campaign' && (
        <Dialog title="Restart the scenario?" message="This game is discarded and a new one starts. The campaign log is kept."
          actions={[
            { label: 'Restart Scenario', role: 'destructive', onSelect: () => store.start(state.investigators.map((i) => i.name), state.leadIndex, ctx) },
            { label: 'Cancel', role: 'cancel' },
          ]}
          onClose={() => setRestartDialog(false)} />
      )}
    </div>
  );
}

// ---------- Layouts ----------

/** Single column: the phone layout, also used in narrow windows. */
function CompactLayout({ state }: { state: GameState }) {
  return (
    <>
      <div className="scroll flex1">
        <div className="stack gap16" style={{ padding: '12px 16px' }}>
          <ScenarioBanner state={state} />
          {isOver(state) ? <GameOverPanel state={state} /> : (
            <>
              <PhaseStrip state={state} />
              <InvestigatorStrip state={state} />
              <PhaseChart state={state} />
            </>
          )}
          <LogSection state={state} />
        </div>
      </div>
      {!isOver(state) && <BottomBar state={state} />}
    </>
  );
}

/** Portrait tablet: status sidebar beside the chart, controls inline in the chart. */
function SplitLayout({ state }: { state: GameState }) {
  return (
    <div className="body-row">
      <Sidebar state={state} width={270} />
      <div className="col flex1">
        <div className="scroll flex1">
          <div style={{ padding: 20 }}>{isOver(state) ? <GameOverPanel state={state} /> : <PhaseChart state={state} />}</div>
        </div>
        {!isOver(state) && <BottomBar state={state} />}
      </div>
    </div>
  );
}

/** Landscape tablet / desktop: sidebar | timing chart | the current step with its controls. */
function WideLayout({ state }: { state: GameState }) {
  const testRef = useRef<HTMLDivElement>(null);
  const testing = state.skillTest != null;
  useEffect(() => {
    if (testing) testRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [testing]);
  return (
    <div className="body-row">
      <Sidebar state={state} width={290} />
      {isOver(state) ? (
        <div className="scroll flex1"><div className="center-col" style={{ maxWidth: 640, padding: 28 }}><GameOverPanel state={state} /></div></div>
      ) : (
        <>
          <div className="scroll" style={{ width: 340, flexShrink: 0, borderRight: '1px solid rgba(30,58,48,0.35)' }}>
            <div style={{ padding: 18 }}><PhaseChart state={state} inlineContext={false} /></div>
          </div>
          <div className="col flex1">
            <div className="scroll flex1">
              <div className="center-col stack gap28" style={{ maxWidth: 760, padding: 24 }}>
                <CurrentStepPanel state={state} />
                {testing && <div ref={testRef} style={{ scrollMarginTop: 12 }}><SkillTestView mode="inlineSteps" /></div>}
              </div>
            </div>
            {testing ? <SkillTestView mode="inlineControls" /> : <BottomBar state={state} />}
          </div>
        </>
      )}
    </div>
  );
}

function Sidebar({ state, width }: { state: GameState; width: number }) {
  return (
    <aside className="sidebar scroll" style={{ width }}>
      <div className="stack gap18">
        <ScenarioBanner state={state} />
        <div className="sidebar-heading">Round {state.round}</div>
        <PhaseStrip state={state} vertical />
        <div className="sidebar-heading">Investigators</div>
        <InvestigatorStrip state={state} vertical />
        <LogSection state={state} startExpanded limit={60} />
      </div>
    </aside>
  );
}

/** The expanded box for the step the game is on, shown in its own column. */
function CurrentStepPanel({ state }: { state: GameState }) {
  const chart = PHASE_CHART[currentPhase(state)];
  const position = chart.indexOf(state.step) + 1;
  return (
    <div className="stack gap14 roomy">
      <div className="row" style={{ alignItems: 'baseline' }}>
        <span className="t-title" style={{ fontSize: 26, color: 'var(--frame)' }}>Current Step</span>
        <span className="spacer" />
        <span className="t-caption soft" style={{ fontSize: 13 }}>{PHASE_TITLE[currentPhase(state)]} · step {position} of {chart.length}</span>
      </div>
      <Ornament />
      <RoomyContext.Provider value>
        {/* While a skill test runs below, the step shrinks to its title. */}
        <StepRow step={state.step} status="current" showsContext={state.skillTest == null} />
      </RoomyContext.Provider>
    </div>
  );
}

// ---------- Chart ----------

function PhaseChart({ state, inlineContext = true }: { state: GameState; inlineContext?: boolean }) {
  const ui = useUI();
  const phase = currentPhase(state);
  const chart = PHASE_CHART[phase];
  const currentIndex = Math.max(0, chart.indexOf(state.step));
  const refs = useRef<Partial<Record<StepID, HTMLDivElement | null>>>({});
  useEffect(() => {
    const el = refs.current[state.step];
    if (!el) return;
    // A tall current step (with its controls) scrolls to its top; a short one to the middle.
    const tall = el.offsetHeight > window.innerHeight * 0.55;
    el.scrollIntoView({ behavior: 'smooth', block: tall ? 'start' : 'center' });
  }, [state.step]);
  return (
    <div className="stack gap8">
      <div className="row" style={{ alignItems: 'baseline' }}>
        <span className="t-title" style={{ fontSize: 22, color: 'var(--frame)' }}>{PHASE_NUMERAL[phase]}. {PHASE_TITLE[phase]} Phase</span>
        <span className="spacer" />
        <button className="link-btn" onClick={() => ui.openRules({ document: 'grimoire', page: STEP_INFO[state.step].grimoirePage })}>
          <BookOpen size={14} /> Chart
        </button>
      </div>
      {chart.map((step, i) => {
        const status: StepStatus = i < currentIndex ? 'done' : i === currentIndex ? 'current' : 'upcoming';
        return (
          <div key={step} ref={(el) => { refs.current[step] = el; }} style={{ scrollMarginTop: 12 }}>
            <StepRow step={step} status={status} showsContext={inlineContext} />
          </div>
        );
      })}
    </div>
  );
}

// ---------- Bottom bar ----------

function nextLabel(s: GameState): string {
  const n = s.investigators.length;
  switch (s.step) {
    case 'i2': return 'Choose who takes a turn';
    case 'i21': return 'End Turn';
    case 'm4': return s.cursor + 1 < n ? 'Next Investigator Draws' : 'Continue';
    case 'e3': return s.cursor + 1 < n ? 'Next Investigator' : 'Continue';
    case 'u6': return `Begin Round ${s.round + 1}`;
    case 'm5': case 'i3': case 'e4': return 'Next Phase';
    default: return 'Next Step';
  }
}

function BottomBar({ state }: { state: GameState }) {
  const store = useStore();
  const endTurn = state.step === 'i21';
  return (
    <div className="bottombar">
      <button className="btn-secondary" style={{ width: 52, height: 48 }} aria-label="Undo" title="Undo" disabled={!store.canUndo} onClick={store.undo}>
        <Undo2 size={19} strokeWidth={2.4} />
      </button>
      <button className="btn-primary" style={endTurn ? { background: 'var(--blood)' } : undefined} disabled={!canAdvance(state)}
        onClick={() => store.mutate(advance)}>
        {endTurn ? <Flag size={18} /> : <ChevronsRight size={18} />} {nextLabel(state)}
      </button>
    </div>
  );
}

// ---------- Game over ----------

/** Shown after an investigator resigns. */
function GameOverPanel({ state }: { state: GameState }) {
  const store = useStore();
  const nav = useNav();
  const ctx = state.context;
  return (
    <div className="framed stack gap14">
      <div className="stack gap6" style={{ alignItems: 'center', textAlign: 'center' }}>
        <DoorOpen size={34} color="var(--gold)" />
        <div className="t-title" style={{ fontSize: 26, color: 'var(--frame)' }}>The Game Has Ended</div>
        <div className="italic soft" style={{ fontSize: 15 }}>{state.resignedBy ?? 'An investigator'} resigned in round {state.round}.</div>
        <div style={{ width: '100%', padding: '4px 30px 0' }}><Ornament /></div>
      </div>
      <div className="t-heading" style={{ fontSize: 18 }}>Check the scenario's resign conditions</div>
      <NumberedList lines={[
        ctx?.kind === 'campaign' ? "Tap Record the Resolution, then open the guide at this scenario's resolutions." : "Open the campaign guide at this scenario's resolutions.",
        "Find the outcome for resigning. It's usually the resolution for when no resolution was reached because the investigators resigned or were defeated.",
        'Read it and follow its instructions: experience, trauma, story choices.',
        'Record the results in the Campaign Log.',
      ]} />
      {ctx?.kind === 'campaign' ? (
        <>
          <button className="btn-primary" onClick={() => nav.openResolution(ctx.campaignId)}><Flag size={18} /> Record the Resolution</button>
          <button className="btn-secondary" style={{ width: '100%' }} onClick={() => store.reset(false)}><ScrollText size={17} /> Back to the Campaign</button>
        </>
      ) : (
        <>
          {ctx?.kind === 'standalone' && <button className="btn-primary" onClick={nav.openStandaloneResolutions}><Flag size={18} /> Read the Resolution</button>}
          <button className={ctx ? 'btn-secondary' : 'btn-primary'} style={{ width: '100%' }} onClick={() => store.reset(false)}><Flame size={18} /> {ctx ? 'Main Menu' : 'Start a New Game'}</button>
        </>
      )}
      <button className="btn-secondary" style={{ width: '100%' }} disabled={!store.canUndo} onClick={store.undo}><Undo2 size={17} /> Undo Resign</button>
    </div>
  );
}

// ---------- Phase strip ----------

function PhaseStrip({ state, vertical = false }: { state: GameState; vertical?: boolean }) {
  const phase = currentPhase(state);
  return (
    <div className={vertical ? 'stack gap6' : 'row gap6'} aria-label={`Round ${state.round}, ${PHASE_TITLE[phase]} phase`} role="img">
      {PHASES.map((p) => {
        const now = p === phase;
        const skipped = state.round === 1 && p === 'mythos';
        const cls = 'phase-cell' + (now ? ' now' : '') + (skipped ? ' skipped' : '');
        return vertical ? (
          <div key={p} className={cls + ' row gap10'} style={{ minHeight: 40, padding: '0 10px' }}>
            <span className="t-heading" style={{ width: 28, fontSize: 14 }}>{PHASE_NUMERAL[p]}</span>
            <span className="t-heading ptitle" style={{ fontSize: 15 }}>{PHASE_TITLE[p]}</span>
            <span className="spacer" />
            {now ? <span className="t-caption" style={{ fontSize: 10, letterSpacing: 1, color: 'var(--gold)' }}>NOW</span>
              : skipped ? <span className="t-caption italic" style={{ fontSize: 10 }}>skipped</span> : null}
          </div>
        ) : (
          <div key={p} className={cls + ' stack flex1'} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 2, minWidth: 0 }}>
            <span className="t-heading" style={{ fontSize: 13 }}>{PHASE_NUMERAL[p]}</span>
            <span className="t-caption ptitle" style={{ fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{PHASE_TITLE[p]}</span>
          </div>
        );
      })}
    </div>
  );
}

// ---------- Investigators ----------

function InvestigatorStrip({ state, vertical = false }: { state: GameState; vertical?: boolean }) {
  const store = useStore();
  const phase = currentPhase(state);
  return (
    <div className={vertical ? 'stack gap10' : 'row gap10'} style={vertical ? undefined : { alignItems: 'stretch' }}>
      {playerOrder(state).map((i) => {
        const inv = state.investigators[i];
        const active = state.activeIndex === i;
        const status = active ? 'Active' : inv.hasTakenTurn ? 'Turn done' : phase === 'investigation' ? 'Waiting' : ' ';
        return (
          <div key={inv.id} className={'inv-card flex1' + (active ? ' active' : '') + (inv.hasTakenTurn && phase === 'investigation' ? ' dim' : '')}>
            <div className="row gap4" style={{ minWidth: 0 }}>
              {i === state.leadIndex && <Crown size={12} color="var(--gold)" fill="var(--gold)" style={{ flexShrink: 0 }} aria-label="Lead investigator" />}
              <span className="t-heading" style={{ fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{inv.name}</span>
            </div>
            <div className="row">
              <span className="t-caption" style={{ fontSize: 11, color: active ? 'var(--gold)' : 'var(--ink-soft)' }}>{status}</span>
              <span className="spacer" />
              {active && <ActionPips remaining={state.actionsRemaining} light />}
            </div>
            <button className={'engaged-pill' + (inv.isEngaged ? ' on' : '')} aria-pressed={inv.isEngaged}
              title="Toggles whether enemies are engaged with this investigator"
              onClick={() => store.mutate((s) => { s.investigators[i].isEngaged = !s.investigators[i].isEngaged; })}>
              {inv.isEngaged ? <Link2 size={12} /> : <Unlink2 size={12} />} {inv.isEngaged ? 'Engaged' : 'Not engaged'}
            </button>
          </div>
        );
      })}
    </div>
  );
}

// ---------- Log ----------

function LogSection({ state, startExpanded = false, limit = 25 }: { state: GameState; startExpanded?: boolean; limit?: number }) {
  return (
    <details className="disclosure framed soft-frame" open={startExpanded}>
      <summary className="t-heading" style={{ color: 'var(--frame)', fontSize: 15 }}>
        <ScrollText size={17} /> Game Log <ChevronRight size={16} className="chev" />
      </summary>
      <div className="stack gap6" style={{ paddingTop: 6 }}>
        {state.log.slice(-limit).reverse().map((e) => (
          <div className="log-row" key={e.id}>
            <span className="tag">R{e.round} {PHASE_NUMERAL[e.phase]}</span>
            <span className="txt">{e.text}</span>
          </div>
        ))}
      </div>
    </details>
  );
}
