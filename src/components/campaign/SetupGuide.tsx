// Setup, step by step, in two phases:
//  1. Player setup: the investigators' part of the game setup (Rulebook p. 20, Grimoire p. 31),
//     filled in with this game's investigators, trauma and lead.
//  2. Scenario setup: chaos bag and token pool (difficulty comes from the game's start), then the scenario's own setup exactly as the
//     campaign guide prints it (with the guide's encounter-set icons), then agenda, act and the
//     scenario reference card.
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, Play } from 'lucide-react';
import { Glyph, Sheet, useUI, useWidth } from '../../ui';
import { bagSize, campaignDef, CORE_INVESTIGATORS, DIFFICULTY_TITLE, type CampaignDef, type CampaignStep, type ChaosBag, type Difficulty } from '../../model/campaigns';
import { applies, guideSetup, guideSteps, SETUP_VARIANTS, type SetupBlock } from '../../model/setup';
import type { RulesDocument } from '../../model/rules';
import { BagView } from './common';

export interface SetupInfo {
  def?: CampaignDef['id'];
  step?: CampaignStep | null;
  difficulty?: Difficulty;
  investigators: { name: string; physical?: number; mental?: number }[];
  lead?: string;
  bag?: ChaosBag;
  /** Recorded campaign log notes (ids), to point out which "Check your campaign log" lines apply. */
  notes?: string[];
  /** Include the campaign setup (the first time a campaign is set up). */
  campaignSetup?: boolean;
  /** Later scenarios of a campaign keep the bag from the previous one. */
  campaignPlay?: boolean;
  standalone?: boolean;
}

type Link = { doc: RulesDocument; page: number; label: string };
interface Step { key: string; title: ReactNode; body?: ReactNode; link?: Link[]; choice?: boolean; /** a line of the guide's setup, word for word */ guide?: boolean }
interface Phase { id: 'players' | 'scenario'; title: string; steps: Step[] }

/** Text with the guide's inline symbols ({g:name}) drawn with the game's icons. */
export function GuideText({ text }: { text: string }) {
  const parts = text.split(/\{g:([\w-]+)\}/);
  return <>{parts.map((p, i) => (i % 2
    ? <span key={i} role="img" aria-label={p === 'per-investigator' ? 'per investigator' : p.replace('token-', '') + ' token'} style={{ display: 'inline-flex', verticalAlign: '-0.15em', margin: '0 2px' }}><Glyph name={p} size="1.05em" /></span>
    : <Fragment key={i}>{p}</Fragment>))}</>;
}

/** An encounter set's icon, drawn from the campaign guide. */
export function SetIcon({ icon, size = 30 }: { icon: string; size?: number | string }) {
  const url = `url(img/sets/${icon}.svg)`;
  return <span className="glyph" aria-hidden style={{ width: size, height: size, WebkitMaskImage: url, maskImage: url }} />;
}

function SetGrid({ sets }: { sets: Extract<SetupBlock, { kind: 'sets' }>['sets'] }) {
  return (
    <div className="set-grid">
      {sets.map((s) => (
        <div key={s.name} className="set-cell">
          {s.icon ? <SetIcon icon={s.icon} size="var(--su-set-icon)" /> : <span style={{ width: 'var(--su-set-icon)', flexShrink: 0 }} />}
          <span>{s.name}{s.core && <sup title="Found in the core set">*</sup>}</span>
        </div>
      ))}
    </div>
  );
}

function Applies({ on }: { on: boolean | undefined }) {
  if (on === undefined) return null;
  return on ? <span className="tag applies">Applies to you</span> : null;
}

export function setupPhases(info: SetupInfo, variant: string | null, setVariant: (v: string) => void, roomy = false): Phase[] {
  const def = info.def ? campaignDef(info.def) : null;
  const step = info.step ?? null;
  const core = (name: string) => CORE_INVESTIGATORS.find((c) => c.name === name);
  const names = info.investigators.map((i) => i.name);
  const noteTexts = def && info.notes ? info.notes.map((id) => def.notes.find((n) => n.id === id)?.text).filter((t): t is string => !!t) : undefined;
  const ctx = { difficulty: info.difficulty, players: info.investigators.length || undefined, notes: noteTexts };

  // ---------- Phase 1: players ----------
  const trauma = info.investigators.filter((i) => i.physical || i.mental);
  const players: Step[] = [];
  if (info.campaignSetup && def) {
    players.push({
      key: 'p-choose', title: 'Choose investigators',
      body: <>Each player takes a different investigator: <b>{names.join(', ')}</b>.</>,
      link: [{ doc: def.guide, page: def.setupPage, label: `Campaign setup p. ${def.setupPage}` }],
    });
    players.push({
      key: 'p-build', title: 'Build investigator decks',
      body: <>For a first campaign, use each investigator’s starter deck (the card list on their class page). To build your own, follow the deck customization rules, and add a random basic weakness if the investigator asks for one.</>,
      link: [
        ...info.investigators.map((i) => core(i.name)).filter(Boolean).map((c) => ({ doc: 'rulebook' as const, page: c!.classPage, label: `${c!.name.split(' ')[0]}’s deck p. ${c!.classPage}` })),
        { doc: 'rulebook', page: 30, label: 'Deck customization p. 30' },
      ],
    });
  }
  players.push(
    { key: 'p1', title: 'Put investigators in play', body: <>Each player places their investigator card in their play area{names.length ? <>: <b>{names.join(', ')}</b></> : null}.</>, link: [{ doc: 'rulebook', page: 20, label: 'Rulebook p. 20' }] },
    {
      key: 'p2', title: 'Take trauma damage and horror',
      body: trauma.length
        ? <>{trauma.map((i) => <div key={i.name}><b>{i.name}</b>: {i.physical ?? 0} damage, {i.mental ?? 0} horror</div>)}</>
        : <>In campaign play, each investigator starts with damage equal to their physical trauma and horror equal to their mental trauma.{info.campaignPlay ? ' Nobody has trauma yet.' : ''}</>,
    },
    { key: 'p3', title: <>Lead investigator{info.lead ? <>: {info.lead}</> : null}</>, body: <>The lead takes the lead investigator token. Each player takes their mini-card or investigator token for the map.</> },
    { key: 'p4', title: 'Shuffle investigator decks', body: <>Each player shuffles their deck. Cards that begin play (permanents, signature setup cards) are put into play now, as their text says.</> },
    { key: 'p5', title: 'Take starting resources', body: <>Each investigator takes 5 resources from the token pool.</> },
    {
      key: 'p6', title: 'Draw opening hands', body: <>Each player draws 5 cards. Set aside any weakness drawn and draw a replacement. Each player may mulligan once: set aside any cards and draw that many. Then shuffle the set-aside cards back into the deck.</>,
      link: [{ doc: 'rulebook', page: 7, label: 'Rulebook p. 7' }],
    },
  );

  // ---------- Phase 2: scenario ----------
  const scenario: Step[] = [];
  // Difficulty is chosen when the campaign or standalone game starts, so it is not asked again here.
  if (info.campaignSetup && def) {
    if (def.usesBloodTokens) scenario.push({ key: 's-blood', title: 'Blood tokens', body: <>Children of Blood adds blood tokens to the chaos bag. Keep the blood tokens near the bag.</>, link: [{ doc: def.guide, page: 3, label: 'Blood tokens p. 3' }] });
  }
  const bagNote = info.campaignPlay && !info.campaignSetup
    ? 'Use the chaos bag as it was at the end of the previous scenario:'
    : info.standalone ? 'Put in the standalone chaos bag:' : def ? `Put in the campaign chaos bag for ${info.difficulty ? `${DIFFICULTY_TITLE[info.difficulty]} difficulty` : 'your difficulty'}:` : 'Put in the chaos tokens the campaign setup lists for your difficulty. Return the others to the box.';
  scenario.push(
    { key: 's-pool', title: 'Make the token pool', body: <>Damage, horror, clue/doom, resource and connector tokens within reach of everyone.</> },
    { key: 's-bag', title: <>Fill the chaos bag{info.bag ? ` · ${bagSize(info.bag)} tokens` : ''}</>, body: <div className="stack gap8"><span>{bagNote}</span>{info.bag && <BagView bag={info.bag} size={roomy ? 32 : 26} />}</div> },
  );
  if (info.standalone && def && step?.standalonePage) {
    scenario.push({ key: 's-standalone', title: 'Standalone mode', body: <>Set up the campaign log as the guide’s standalone section says, before the scenario setup.</>, link: [{ doc: def.guide, page: step.standalonePage, label: `Standalone mode p. ${step.standalonePage}` }] });
  }

  const variants = step ? SETUP_VARIANTS[step.id] : undefined;
  if (def && step && variants) {
    scenario.push({
      key: 's-variant', choice: true, title: 'Choose how you go in',
      body: <div className="stack gap8">
        <span>The guide gives two setups for {step.title}. Choose as a group:</span>
        {variants.map((v) => (
          <button key={v.key} className={'choice-btn' + (variant === v.key ? ' on' : '')} onClick={() => setVariant(v.key)}>
            <span className={'radio' + (variant === v.key ? ' on' : '')} />
            <span className="stack" style={{ textAlign: 'left' }}><b>{v.label}</b><span className="t-caption soft">{v.detail}</span></span>
          </button>
        ))}
      </div>,
    });
  }
  const key = variants ? variant : step?.id;
  const setup = def && key ? guideSetup(def.id, key) : undefined;
  if (def && step && setup) {
    const steps = guideSteps(setup);
    // the guide's last line, "You are now ready to begin", is the closing step below
    if (steps.length && /^You are now ready to begin/.test(steps[steps.length - 1].text)) steps.pop();
    steps.forEach((g, n) => {
      scenario.push({
        key: `g-${key}-${n}`, guide: true,
        title: <><span className="guide-bullet">✦</span> <GuideText text={g.text} /> <Applies on={applies(g.text, ctx)} /></>,
        body: g.children.length ? <div className="stack gap8">{g.children.map((c, i) => {
          if (c.kind === 'sets') return <SetGrid key={i} sets={c.sets} />;
          const on = applies(c.text, ctx);
          if (c.kind === 'sub') return <div key={i} className={'guide-sub' + (on === false ? ' dim' : '')}><span className="mark">◆</span><span><GuideText text={c.text} /> <Applies on={on} /></span></div>;
          return <div key={i} className={'guide-note' + (on === false ? ' dim' : '')}><GuideText text={c.text} /> <Applies on={on} /></div>;
        })}</div> : undefined,
        link: n === 0 ? [{ doc: def.guide, page: setup.page, label: `${step.title} setup p. ${setup.page}` }] : undefined,
      });
    });
  } else if (!variants || variant) {
    scenario.push({
      key: 's-generic', title: 'Scenario setup from the guide',
      body: <div className="stack gap6">
        <span>Gather the encounter sets, put the locations into play, place investigators where they begin, set aside the listed cards and shuffle the rest into the encounter deck.</span>
        {step?.reminders?.map((r) => <span key={r}>◆ {r}</span>)}
      </div>,
      link: def && step ? [{ doc: def.guide, page: step.setupPage ?? step.page, label: `Setup p. ${step.setupPage ?? step.page}` }] : undefined,
    });
  }
  if (step?.bagChanges?.length) {
    scenario.push({ key: 's-bagchanges', title: 'Chaos bag changes', body: <div className="stack gap6">{step.bagChanges.map((b) => <span key={b.label}>◆ {b.label}{info.campaignPlay ? ' (tap it on the campaign page)' : ''}.</span>)}</div> });
  }
  scenario.push(
    { key: 's-agenda', title: 'Agenda deck', body: <>In order, art side faceup, agenda 1a on top{setup ? ', built as the setup says' : ''}. Read agenda 1a.</> },
    { key: 's-act', title: 'Act deck', body: <>In order, art side faceup, act 1a on top. Read act 1a.</> },
    { key: 's-ref', title: 'Scenario reference card', body: <>Next to the agenda deck, with the side for your difficulty{info.difficulty ? <> (<b>{DIFFICULTY_TITLE[info.difficulty]}</b>)</> : null} faceup.</> },
    { key: 's-begin', title: 'You are now ready to begin', body: <>Resolve any “when the game begins” abilities. There are no player windows during setup.</>, link: [{ doc: 'rulebook', page: 20, label: 'Rulebook p. 20' }, { doc: 'grimoire', page: 31, label: 'Grimoire p. 31' }] },
  );

  return [
    { id: 'players', title: 'Player setup', steps: players },
    { id: 'scenario', title: def ? 'Scenario setup' : 'Game setup', steps: scenario },
  ];
}

export function SetupGuideSheet({ info, onClose, onBegin }: { info: SetupInfo; onClose: () => void; onBegin?: () => void }) {
  const ui = useUI();
  const [variant, setVariant] = useState<string | null>(null);
  const roomy = useWidth() >= 700;
  const phases = useMemo(() => setupPhases(info, variant, setVariant, roomy), [info, variant, roomy]);
  const [phase, setPhase] = useState(0);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState<Set<string>>(new Set());
  const ph = phases[phase];
  const st = ph.steps[Math.min(index, ph.steps.length - 1)];
  const lastPhase = phase === phases.length - 1;
  const last = index >= ph.steps.length - 1;
  const blocked = !!st.choice && !variant;

  const markDone = () => setDone((d) => new Set(d).add(st.key));
  const next = () => {
    markDone();
    if (!last) setIndex(index + 1);
    else if (!lastPhase) { setPhase(phase + 1); setIndex(0); }
    else if (onBegin) onBegin(); else onClose();
  };
  const back = () => {
    if (index > 0) setIndex(index - 1);
    else if (phase > 0) { setPhase(phase - 1); setIndex(phases[phase - 1].steps.length - 1); }
  };
  const goPhase = (p: number) => { setPhase(p); setIndex(0); };
  const nextLabel = !last ? 'Next' : !lastPhase ? `Next: ${phases[phase + 1].title}` : onBegin ? 'Start the tracker' : 'Done';

  return (
    <Sheet onClose={onClose} label="Setup guide">
      <header className="topbar">
        <div className="side"><button className="text-btn" onClick={onClose}>{onBegin ? 'Cancel' : 'Close'}</button></div>
        <div className="title"><div className="main">Setup</div><div className="sub">{ph.title} · step {index + 1} of {ph.steps.length}</div></div>
        <div className="side right">{onBegin && <button className="text-btn" onClick={onBegin}>Skip to start</button>}</div>
      </header>
      <div className="scroll flex1">
        <div className="setup-guide center-col stack gap14" style={{ maxWidth: 760, padding: '14px 16px 40px' }}>
          <div className="phase-tabs" role="tablist">
            {phases.map((p, i) => {
              const n = p.steps.filter((s) => done.has(s.key)).length;
              return (
                <button key={p.id} role="tab" aria-selected={i === phase} className={'phase-tab' + (i === phase ? ' on' : '')} onClick={() => goPhase(i)}>
                  <span className="phase-num">{n === p.steps.length ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                  <span className="stack" style={{ alignItems: 'flex-start' }}><b>{p.title}</b><span className="t-caption">{n} of {p.steps.length} done</span></span>
                </button>
              );
            })}
          </div>
          <div className="step-dots" aria-hidden>
            {ph.steps.map((s, i) => <button key={s.key} tabIndex={-1} className={'dot' + (i === index ? ' on' : '') + (done.has(s.key) ? ' done' : '')} onClick={() => setIndex(i)} />)}
          </div>

          <article className="setup-step" aria-live="polite">
            <div className="t-caption soft">{ph.title} · {index + 1} of {ph.steps.length}</div>
            <h2 className={'setup-step-title' + (st.guide ? ' guide-line' : '')}>{st.title}</h2>
            {st.body && <div className="setup-step-body">{st.body}</div>}
            {st.link && (
              <div className="row gap12" style={{ flexWrap: 'wrap' }}>
                {st.link.map((l) => <button key={l.label} className="link-btn" onClick={() => ui.openRules({ document: l.doc, page: l.page })}>{l.label}</button>)}
              </div>
            )}
          </article>

          <div className="row gap10">
            <button className="btn-secondary flex1" disabled={phase === 0 && index === 0} onClick={back}><ArrowLeft size={17} /> Back</button>
            <button className="btn-primary flex2" disabled={blocked} onClick={next}>
              {lastPhase && last && onBegin ? <Play size={17} fill="currentColor" /> : null} {nextLabel} {!(lastPhase && last) && <ArrowRight size={17} />}
            </button>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
