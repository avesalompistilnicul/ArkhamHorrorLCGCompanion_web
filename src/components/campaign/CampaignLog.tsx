import { useState } from 'react';
import { BookOpen, Check, Flag, Plus, Trash2, UserRoundPlus, X } from 'lucide-react';
import { useCampaigns } from '../../campaignStore';
import { useNav } from '../../nav';
import { Dialog, Sheet, ValueStepper, useUI } from '../../ui';
import { bagSize, campaignDef, type LogNoteDef } from '../../model/campaigns';
import {
  currentStep, investigatorLabel, recordNote, toggleCrossOut, unrecordNote, type Campaign, type CampaignInvestigator,
} from '../../model/campaign';
import { uid } from '../../model/uid';
import { BagEditor, SectionTitle } from './common';

/** The campaign log, editable, with the entries the guide asks for at this point offered as one tap. */
export function CampaignLogSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const campaigns = useCampaigns();
  const c = campaigns.get(id);
  if (!c) return null;
  return (
    <Sheet onClose={onClose} label="Campaign log">
      <LogBody c={c} onClose={onClose} />
    </Sheet>
  );
}

function LogBody({ c, onClose }: { c: Campaign; onClose: () => void }) {
  const campaigns = useCampaigns();
  const nav = useNav();
  const ui = useUI();
  const def = campaignDef(c.def);
  const update = (f: (c: Campaign) => void) => campaigns.update(c.id, f);
  const cur = currentStep(c);
  const curIndex = cur ? def.steps.indexOf(cur) : def.steps.length;
  const [newNote, setNewNote] = useState('');
  const [showLater, setShowLater] = useState(false);

  const suggestions = cur ? def.notes.filter((n) => n.step === cur.id && !c.notes.includes(n.id)) : [];
  const namedNow = cur ? (def.namedNotes ?? []).filter((n) => n.step === cur.id) : [];
  const stepsShown = def.steps.filter((s, i) => i <= curIndex || showLater || c.notes.some((id) => def.notes.find((n) => n.id === id)?.step === s.id));

  return (
    <>
      <header className="topbar">
        <div className="side">
          <button className="icon-btn" aria-label="Printed campaign log" title="Printed campaign log in the guide" onClick={() => ui.openRules({ document: def.guide, page: def.logPage })}><BookOpen size={20} /></button>
        </div>
        <div className="title"><div className="main">Campaign Log</div><div className="sub">{def.title}</div></div>
        <div className="side right"><button className="text-btn" onClick={onClose}>Done</button></div>
      </header>
      <div className="scroll flex1">
        <div className="center-col stack gap22" style={{ maxWidth: 720, padding: '16px 16px 40px' }}>

          {cur && (suggestions.length > 0 || namedNow.length > 0 || cur.resolutions) && (
            <section className="stack gap8" aria-label="To record now">
              <SectionTitle>To record · {cur.title}</SectionTitle>
              <div className="t-caption soft">Entries the guide may ask for in this {cur.kind}. Tap one when the guide or a card tells you to record it.</div>
              {suggestions.map((n) => (
                <button key={n.id} className="suggest" onClick={() => update((d) => recordNote(d, n.id))}>
                  <Plus size={17} /> <span className="flex1">{n.text}</span>
                </button>
              ))}
              {namedNow.map((nn) => <NamedNote key={nn.id} c={c} nn={nn} update={update} />)}
              {cur.resolutions && (
                <button className="btn-secondary" onClick={() => { onClose(); nav.openResolution(c.id); }}>
                  <Flag size={16} /> {cur.kind === 'scenario' ? 'Record the resolution' : 'Record the outcome'} (experience, trauma, entries)
                </button>
              )}
            </section>
          )}

          <section className="stack gap10" aria-label="Campaign notes">
            <SectionTitle>Campaign notes</SectionTitle>
            {stepsShown.map((s) => {
              const notes = def.notes.filter((n) => n.step === s.id);
              const named = (def.namedNotes ?? []).filter((n) => n.step === s.id);
              if (!notes.length && !named.length) return null;
              return (
                <div className="stack gap6" key={s.id}>
                  <div className="t-heading" style={{ fontSize: 15, color: 'var(--frame)' }}>{s.numeral ? `${s.numeral}. ` : ''}{s.title}</div>
                  {notes.map((n) => <NoteRow key={n.id} c={c} n={n} update={update} />)}
                  {named.map((nn) => <NamedNote key={nn.id} c={c} nn={nn} update={update} />)}
                </div>
              );
            })}
            {!showLater && curIndex < def.steps.length - 1 && (
              <button className="link-btn" onClick={() => setShowLater(true)}>Show entries of later scenarios</button>
            )}
          </section>

          <section className="stack gap8" aria-label="Your notes">
            <SectionTitle>Your notes</SectionTitle>
            {c.custom.map((n) => (
              <div key={n.id} className={'log-note rec' + (n.crossedOut ? ' crossed' : '')}>
                <span className="txt flex1">{n.text}</span>
                <button className="link-btn" onClick={() => update((d) => { const x = d.custom.find((y) => y.id === n.id)!; x.crossedOut = !x.crossedOut; })}>{n.crossedOut ? 'Restore' : 'Cross out'}</button>
                <button className="link-btn" style={{ color: 'var(--blood)' }} aria-label="Delete note" onClick={() => update((d) => { d.custom = d.custom.filter((y) => y.id !== n.id); })}><Trash2 size={15} /></button>
              </div>
            ))}
            <textarea className="text-area" placeholder="Write anything the guide or a card asks you to record…" value={newNote} aria-label="New note"
              onChange={(e) => setNewNote(e.target.value)} />
            <button className="btn-secondary" disabled={!newNote.trim()} onClick={() => { update((d) => { d.custom.push({ id: uid(), text: newNote.trim(), crossedOut: false }); }); setNewNote(''); }}>
              <Plus size={16} /> Add to the log
            </button>
          </section>

          <section className="stack gap10" aria-label="Investigators">
            <SectionTitle>Investigators</SectionTitle>
            {c.investigators.map((inv) => <InvestigatorEditor key={inv.id} c={c} inv={inv} update={update} />)}
          </section>

          <section className="stack gap8" aria-label="Chaos bag">
            <SectionTitle>Chaos bag · {bagSize(c.bag)} tokens</SectionTitle>
            <BagEditor bag={c.bag} blood={def.usesBloodTokens} onChange={(b) => update((d) => { d.bag = b; })} />
          </section>

          {c.history.length > 0 && (
            <section className="stack gap8" aria-label="Scenarios played">
              <SectionTitle>Played</SectionTitle>
              {c.history.map((h, i) => {
                const s = def.steps.find((x) => x.id === h.stepId);
                return (
                  <div key={i} className="inv-block">
                    <div className="t-heading" style={{ fontSize: 15 }}>{s?.title}: {h.resolution}</div>
                    <div className="t-caption soft">
                      {c.investigators.map((inv) => `${investigatorLabel(inv)} +${h.xp[inv.id] ?? 0} XP`).join(' · ')} · {new Date(h.date).toLocaleDateString()}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      </div>
    </>
  );
}

type Update = (f: (c: Campaign) => void) => void;

function NoteRow({ c, n, update }: { c: Campaign; n: LogNoteDef; update: Update }) {
  const rec = c.notes.includes(n.id);
  const crossed = c.crossedOut.includes(n.id);
  return (
    <div className={'log-note' + (rec ? ' rec' : '') + (crossed ? ' crossed' : '')}>
      <button className="row gap10 flex1" style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', alignItems: 'flex-start', font: 'inherit', color: 'inherit' }}
        aria-pressed={rec} onClick={() => update((d) => (rec ? unrecordNote(d, n.id) : recordNote(d, n.id)))}>
        <span className={'checkbox' + (rec ? ' on' : '')}>{rec && <Check size={14} strokeWidth={3} />}</span>
        <span className="txt flex1">{n.text}</span>
      </button>
      {rec && <button className="link-btn" onClick={() => update((d) => toggleCrossOut(d, n.id))}>{crossed ? 'Restore' : 'Cross out'}</button>}
    </div>
  );
}

function NamedNote({ c, nn, update }: { c: Campaign; nn: NonNullable<ReturnType<typeof campaignDef>['namedNotes']>[number]; update: Update }) {
  const v = c.named[nn.id] ?? '';
  return (
    <label className={'log-note' + (v ? ' rec' : '')} style={{ alignItems: 'center', flexWrap: 'wrap' }}>
      <select className="select-input" style={{ fontSize: 15, padding: 6 }} value={v} aria-label={nn.label}
        onChange={(e) => update((d) => { if (e.target.value) d.named[nn.id] = e.target.value; else delete d.named[nn.id]; })}>
        <option value="">[name]</option>
        {nn.options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <span className="txt">{nn.suffix}</span>
    </label>
  );
}

function InvestigatorEditor({ c, inv, update }: { c: Campaign; inv: CampaignInvestigator; update: Update }) {
  const def = campaignDef(c.def);
  const [asset, setAsset] = useState('');
  const [replace, setReplace] = useState(false);
  const set = (f: (i: CampaignInvestigator) => void) => update((d) => f(d.investigators.find((x) => x.id === inv.id)!));
  const addAsset = (a: string) => { if (a.trim()) set((i) => { if (!i.storyAssets.includes(a.trim())) i.storyAssets.push(a.trim()); }); setAsset(''); };
  return (
    <div className={'inv-block stack gap8' + (inv.status !== 'active' ? ' out' : '')}>
      <div className="row gap8">
        <input className="name-input flex1" value={inv.investigator} aria-label="Investigator" placeholder="Investigator" onChange={(e) => set((i) => { i.investigator = e.target.value; })} />
        <input className="name-input" style={{ width: '38%' }} value={inv.player} aria-label="Player" placeholder="Player" onChange={(e) => set((i) => { i.player = e.target.value; })} />
      </div>
      <div className="on-light stack gap4">
        <ValueStepper title="Unspent experience" value={inv.xp} min={0} max={99} onChange={(v) => set((i) => { i.xp = v; })} />
        <ValueStepper title="Physical trauma" value={inv.physical} min={0} max={20} onChange={(v) => set((i) => { i.physical = v; })} />
        <ValueStepper title="Mental trauma" value={inv.mental} min={0} max={20} onChange={(v) => set((i) => { i.mental = v; })} />
      </div>
      <div className="segmented" role="radiogroup" aria-label="Status">
        {(['active', 'killed', 'insane'] as const).map((s) => (
          <button key={s} role="radio" aria-checked={inv.status === s} className={inv.status === s ? 'on' : ''} onClick={() => set((i) => { i.status = s; })}>
            {s === 'active' ? 'Active' : s === 'killed' ? 'Killed' : 'Insane'}
          </button>
        ))}
      </div>
      <div className="stack gap6">
        <div className="t-caption soft">Story assets & weaknesses</div>
        <div className="row gap6" style={{ flexWrap: 'wrap' }}>
          {inv.storyAssets.map((a) => (
            <span key={a} className="tag">{a}<button aria-label={`Remove ${a}`} onClick={() => set((i) => { i.storyAssets = i.storyAssets.filter((x) => x !== a); })}><X size={13} /></button></span>
          ))}
          {!inv.storyAssets.length && <span className="t-caption soft">None</span>}
        </div>
        <div className="row gap6">
          <select className="select-input flex1" style={{ fontSize: 14, padding: 7 }} value="" aria-label="Add a story asset" onChange={(e) => addAsset(e.target.value)}>
            <option value="">Add from this campaign…</option>
            {def.storyAssets.filter((a) => !inv.storyAssets.includes(a)).map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <input className="name-input" style={{ width: '40%', fontSize: 14, padding: 8 }} placeholder="Other…" value={asset} aria-label="Other story asset"
            onChange={(e) => setAsset(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addAsset(asset); }} />
          <button className="btn-secondary" style={{ minHeight: 36 }} aria-label="Add story asset" disabled={!asset.trim()} onClick={() => addAsset(asset)}><Plus size={15} /></button>
        </div>
      </div>
      {inv.status !== 'active' && (
        <button className="btn-secondary" onClick={() => setReplace(true)}><UserRoundPlus size={16} /> Replace with a new investigator</button>
      )}
      {replace && (
        <Dialog title="Replace this investigator?" message="Their experience, trauma and story assets are cleared, and the player continues with a new investigator. Type the new investigator’s name afterwards."
          actions={[
            { label: 'Replace', role: 'destructive', onSelect: () => set((i) => { i.investigator = ''; i.xp = 0; i.physical = 0; i.mental = 0; i.storyAssets = []; i.status = 'active'; }) },
            { label: 'Cancel', role: 'cancel' },
          ]} onClose={() => setReplace(false)} />
      )}
    </div>
  );
}
