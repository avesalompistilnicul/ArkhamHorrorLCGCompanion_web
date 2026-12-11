// A step-by-step setup checklist: the campaign setup from the campaign guide, then the universal
// game setup (Rulebook p. 20, Grimoire p. 31) filled in with this game's investigators and bag.
import { useState, type ReactNode } from 'react';
import { Check, Play } from 'lucide-react';
import { Sheet, useUI } from '../../ui';
import { bagSize, campaignDef, CORE_INVESTIGATORS, DIFFICULTY_TITLE, type CampaignDef, type CampaignStep, type ChaosBag, type Difficulty } from '../../model/campaigns';
import type { RulesDocument } from '../../model/rules';
import { BagView } from './common';

export interface SetupInfo {
  def?: CampaignDef['id'];
  step?: CampaignStep | null;
  difficulty?: Difficulty;
  investigators: { name: string; physical?: number; mental?: number }[];
  lead?: string;
  bag?: ChaosBag;
  /** Include the campaign setup (the first time a campaign is set up). */
  campaignSetup?: boolean;
  /** Later scenarios of a campaign keep the bag from the previous one. */
  campaignPlay?: boolean;
  standalone?: boolean;
}

interface Item { key: string; title: string; body?: ReactNode; link?: { doc: RulesDocument; page: number; label: string }[] }

export function setupItems(info: SetupInfo): { section: string; items: Item[] }[] {
  const def = info.def ? campaignDef(info.def) : null;
  const step = info.step ?? null;
  const core = (name: string) => CORE_INVESTIGATORS.find((c) => c.name === name);
  const sections: { section: string; items: Item[] }[] = [];

  if (info.campaignSetup && def) {
    sections.push({
      section: `Campaign setup · ${def.title}`,
      items: [
        {
          key: 'c-inv', title: 'Choose investigators',
          body: <>Each player takes a different investigator: {info.investigators.map((i) => i.name).join(', ')}.</>,
          link: [{ doc: def.guide, page: def.setupPage, label: `Campaign setup p. ${def.setupPage}` }],
        },
        {
          key: 'c-deck', title: 'Each player assembles their investigator deck',
          body: <>For a first campaign, use each investigator’s starter deck (the card list on their class page). To build your own, follow the deck customization rules, and add a random basic weakness if the investigator asks for one.</>,
          link: [
            ...info.investigators.map((i) => core(i.name)).filter(Boolean).map((c) => ({ doc: 'rulebook' as const, page: c!.classPage, label: `${c!.name.split(' ')[0]}’s deck p. ${c!.classPage}` })),
            { doc: 'rulebook', page: 30, label: 'Deck customization p. 30' },
          ],
        },
        { key: 'c-diff', title: `Choose difficulty: ${info.difficulty ? DIFFICULTY_TITLE[info.difficulty] : ''}`, body: info.difficulty ? <>“{def.difficultyHints[info.difficulty]}”</> : undefined },
        ...(def.usesBloodTokens ? [{ key: 'c-blood', title: 'Learn the blood token rules', body: <>Children of Blood adds blood tokens to the chaos bag. Keep the blood tokens near the bag.</>, link: [{ doc: def.guide, page: 3, label: 'Blood tokens p. 3' }] }] : []),
      ],
    });
  }

  const trauma = info.investigators.filter((i) => i.physical || i.mental);
  const bagNote = info.campaignPlay && !info.campaignSetup
    ? 'Use the chaos bag as it was at the end of the previous scenario:'
    : info.standalone ? 'Put in the standalone chaos bag:' : def ? 'Put in the campaign chaos bag for your difficulty:' : 'Put in the chaos tokens the campaign setup lists for your difficulty. Return the others to the box.';
  sections.push({
    section: step ? `Game setup · ${step.title}` : 'Game setup',
    items: [
      { key: 'g1', title: '1. Investigators in play', body: <>Each player places their investigator card in their play area{info.investigators.length ? `: ${info.investigators.map((i) => i.name).join(', ')}` : ''}.</> },
      {
        key: 'g2', title: '2. Take trauma damage and horror',
        body: trauma.length
          ? <>{trauma.map((i) => `${i.name}: ${i.physical ?? 0} damage, ${i.mental ?? 0} horror`).join(' · ')}.</>
          : <>In campaign play, each investigator starts with damage equal to their physical trauma and horror equal to their mental trauma.{info.campaignPlay ? ' Nobody has trauma yet.' : ''}</>,
      },
      { key: 'g3', title: `3. Lead investigator${info.lead ? `: ${info.lead}` : ''}`, body: <>The lead takes the lead investigator token. Each player takes their mini-card or investigator token for the map.</> },
      { key: 'g4', title: '4. Assemble and shuffle investigator decks' },
      { key: 'g5', title: '5. Token pool', body: <>Damage, horror, clue/doom, resource and connector tokens within reach of everyone.</> },
      {
        key: 'g6', title: `6. Chaos bag${info.bag ? ` · ${bagSize(info.bag)} tokens` : ''}`,
        body: <div className="stack gap8"><span>{bagNote}</span>{info.bag && <BagView bag={info.bag} size={26} />}</div>,
      },
      { key: 'g7', title: '7. Starting resources', body: <>Each investigator takes 5 resources.</> },
      {
        key: 'g8', title: '8. Opening hands', body: <>Each player draws 5 cards. Set aside any weakness drawn and draw a replacement. Each player may mulligan once (set aside up to 5 cards and draw that many). Then shuffle the set-aside cards back into the deck.</>,
        link: [{ doc: 'rulebook', page: 7, label: 'Rulebook p. 7' }],
      },
      {
        key: 'g9', title: '9. Read the scenario introduction',
        link: def && step ? [{ doc: def.guide, page: step.page, label: `${def.title} p. ${step.page}` }] : undefined,
      },
      {
        key: 'g10', title: '10. Scenario setup from the guide',
        body: <div className="stack gap6">
          <span>Gather the encounter sets, put the locations into play, place investigators where they begin, set aside the listed cards and shuffle the rest into the encounter deck.</span>
          {step?.reminders?.map((r) => <span key={r}>◆ {r}</span>)}
          {step?.bagChanges?.map((b) => <span key={b.label}>◆ {b.label}{info.campaignPlay ? ' (tap it on the campaign page)' : ''}.</span>)}
        </div>,
        link: def && step ? [{ doc: def.guide, page: info.standalone && step.standalonePage ? step.standalonePage : step.setupPage ?? step.page, label: `Setup p. ${info.standalone && step.standalonePage ? step.standalonePage : step.setupPage ?? step.page}` }] : undefined,
      },
      { key: 'g11', title: '11. Agenda deck', body: <>In order, art side faceup, agenda 1a on top. Read agenda 1a.</> },
      { key: 'g12', title: '12. Act deck', body: <>In order, art side faceup, act 1a on top. Read act 1a.</> },
      { key: 'g13', title: '13. Scenario reference card next to the agenda deck', body: <>Use the side for your difficulty.</> },
      { key: 'g14', title: '14. Resolve any “When the game begins” abilities', body: <>The game is afoot! There are no action windows during setup.</>, link: [{ doc: 'rulebook', page: 20, label: 'Rulebook p. 20' }, { doc: 'grimoire', page: 31, label: 'Grimoire p. 31' }] },
    ],
  });
  return sections;
}

export function SetupGuideSheet({ info, onClose, onBegin }: { info: SetupInfo; onClose: () => void; onBegin?: () => void }) {
  const ui = useUI();
  const [done, setDone] = useState<Set<string>>(new Set());
  const sections = setupItems(info);
  const total = sections.reduce((n, s) => n + s.items.length, 0);
  const toggle = (k: string) => setDone((d) => { const n = new Set(d); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  return (
    <Sheet onClose={onClose} label="Setup guide">
      <header className="topbar">
        <div className="side"><button className="text-btn" onClick={onClose}>{onBegin ? 'Cancel' : 'Close'}</button></div>
        <div className="title"><div className="main">Setup Guide</div><div className="sub">{done.size} of {total} done</div></div>
        <div className="side right">{onBegin && <button className="text-btn" onClick={onBegin}>Start</button>}</div>
      </header>
      <div className="scroll flex1">
        <div className="center-col stack gap18" style={{ maxWidth: 680, padding: '16px 16px 40px' }}>
          <div className="t-caption soft">Tick each step as you set up the table. Page links open the rules and guides.</div>
          {sections.map((s) => (
            <section key={s.section} className="stack gap8">
              <div className="sidebar-heading">{s.section}</div>
              {s.items.map((it) => {
                const on = done.has(it.key);
                return (
                  <div key={it.key} className={'log-note' + (on ? ' rec' : '')} style={{ borderStyle: 'solid', color: 'var(--ink)', fontWeight: 400 }}>
                    <button aria-pressed={on} aria-label={`${it.title}${on ? ', done' : ''}`} onClick={() => toggle(it.key)}
                      style={{ background: 'none', border: 'none', padding: 0, display: 'inline-flex' }}>
                      <span className={'checkbox' + (on ? ' on' : '')}>{on && <Check size={14} strokeWidth={3} />}</span>
                    </button>
                    <div className="flex1 stack gap4" style={{ opacity: on ? 0.6 : 1 }}>
                      <button onClick={() => toggle(it.key)} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', font: 'inherit', fontWeight: 700, fontSize: 15, color: 'inherit' }}>{it.title}</button>
                      {it.body && <div style={{ fontSize: 14, lineHeight: 1.35 }}>{it.body}</div>}
                      {it.link && (
                        <div className="row gap12" style={{ flexWrap: 'wrap' }}>
                          {it.link.map((l) => <button key={l.label} className="link-btn" onClick={() => ui.openRules({ document: l.doc, page: l.page })}>{l.label}</button>)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          ))}
          {onBegin
            ? <button className="btn-primary" onClick={onBegin}><Play size={18} fill="currentColor" /> {done.size === total ? 'Setup done, start the tracker' : 'Start the tracker'}</button>
            : <button className="btn-primary" onClick={onClose}>Close</button>}
        </div>
      </div>
    </Sheet>
  );
}
