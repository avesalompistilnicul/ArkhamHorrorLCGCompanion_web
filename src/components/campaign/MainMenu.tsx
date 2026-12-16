import { BookMarked, BookOpenText, Flame, LibraryBig, Map as MapIcon, Search, Swords, Timer, Trophy, Skull } from 'lucide-react';
import { readSave, useStore } from '../../store';
import { useCampaigns } from '../../campaignStore';
import { useNav } from '../../nav';
import { Ornament, useUI } from '../../ui';
import { CAMPAIGNS, campaignDef, DIFFICULTY_TITLE } from '../../model/campaigns';
import { BackupSection } from './Backup';
import { currentStep, investigatorLabel, isFinished, type Campaign } from '../../model/campaign';

export function MainMenu() {
  const store = useStore();
  const ui = useUI();
  const nav = useNav();
  const { campaigns } = useCampaigns();
  const saved = store.hasSavedGame ? readSave() : null;
  const active = campaigns.filter((c) => !isFinished(c));
  const finished = campaigns.filter(isFinished);
  const savedTitle = saved?.context?.kind === 'standalone'
    ? campaignDef(saved.context.def).steps.find((s) => s.id === (saved.context as { stepId: string }).stepId)?.title ?? 'Standalone scenario'
    : 'Quick game';

  return (
    <div className="screen parchment-bg">
      <header className="topbar" style={{ background: 'transparent', color: 'var(--frame)' }}>
        <div className="spacer" />
        <button className="icon-btn" style={{ color: 'var(--teal)' }} aria-label="Rules" onClick={() => ui.openRules()}><LibraryBig size={22} /></button>
        <button className="icon-btn" style={{ color: 'var(--teal)' }} aria-label="Glossary" onClick={ui.openGlossary}><BookOpenText size={22} /></button>
      </header>
      <main className="scroll flex1">
        <div className="center-col stack gap18" style={{ maxWidth: 640, padding: '8px 20px 40px' }}>
          <div className="setup-header">
            <div className="t-title" style={{ fontSize: 32, letterSpacing: 2, color: 'var(--teal)' }}>ARKHAM HORROR</div>
            <div className="t-heading italic" style={{ fontSize: 17, color: 'var(--frame)', marginTop: 6 }}>The Card Game · Gameplay Aid</div>
            <div style={{ padding: '8px 40px 0' }}><Ornament /></div>
          </div>

          <section className="stack gap10" aria-label="Campaigns">
            {active.length > 0 && <div className="sidebar-heading">Continue campaign</div>}
            {active.map((c) => <CampaignTile key={c.id} c={c} onOpen={() => nav.go({ name: 'hub', id: c.id })} />)}
            <button className="menu-tile" onClick={() => nav.go({ name: 'newCampaign' })}>
              <span className="mt-icon"><MapIcon size={22} /></span>
              <span className="flex1"><div className="mt-title">New campaign</div><div className="mt-sub">Brethren of Ash or Children of Blood, with the campaign log and chaos bag kept for you.</div></span>
            </button>
            <button className="menu-tile blood" onClick={() => nav.go({ name: 'standalone' })}>
              <span className="mt-icon"><Swords size={22} /></span>
              <span className="flex1"><div className="mt-title">New standalone campaign scenario</div><div className="mt-sub">Play one scenario from a campaign on its own, with its standalone chaos bag.</div></span>
            </button>
            <button className="menu-tile" onClick={() => nav.go({ name: 'oneShot' })}>
              <span className="mt-icon" style={{ background: 'var(--gold)' }}><Search size={22} /></span>
              <span className="flex1"><div className="mt-title">New one-shot scenario</div><div className="mt-sub">Scenarios made to be played on their own: {CAMPAIGNS.filter((c) => c.oneShot).map((c) => c.title).join(', ')}.</div></span>
            </button>
            <button className="menu-tile" onClick={() => nav.go({ name: 'quick' })}>
              <span className="mt-icon" style={{ background: 'var(--frame-light)' }}><Timer size={22} /></span>
              <span className="flex1"><div className="mt-title">Quick game</div><div className="mt-sub">Just the round tracker and skill tests.</div></span>
            </button>
          </section>

          {saved && (
            <button className="menu-tile" onClick={store.loadSavedGame}>
              <span className="mt-icon" style={{ background: 'var(--teal)' }}><BookMarked size={22} /></span>
              <span className="flex1"><div className="mt-title">Continue saved game</div><div className="mt-sub">{savedTitle} · Round {saved.round} · {saved.investigators.map((i) => i.name).join(', ')}</div></span>
            </button>
          )}

          {finished.length > 0 && (
            <section className="stack gap10" aria-label="Finished campaigns">
              <div className="sidebar-heading">Finished campaigns</div>
              {finished.map((c) => <CampaignTile key={c.id} c={c} onOpen={() => nav.go({ name: 'hub', id: c.id })} />)}
            </section>
          )}

          <BackupSection />
        </div>
      </main>
    </div>
  );
}

function CampaignTile({ c, onOpen }: { c: Campaign; onOpen: () => void }) {
  const def = campaignDef(c.def);
  const step = currentStep(c);
  const done = isFinished(c);
  return (
    <button className="menu-tile" onClick={onOpen}>
      <span className="mt-icon" style={c.def === 'children' ? { background: 'var(--blood)' } : undefined}>
        {done ? (c.outcome === 'lose' ? <Skull size={22} /> : <Trophy size={22} />) : <Flame size={22} />}
      </span>
      <span className="flex1">
        <div className="mt-title">{def.title}</div>
        <div className="mt-sub">
          {done ? (c.outcome === 'lose' ? 'Campaign lost' : 'Campaign complete') : `${step?.numeral ? `${step.numeral}. ` : ''}${step?.title}${c.currentGame ? ` · in play, round ${c.currentGame.round}` : ''}`}
        </div>
        <div className="mt-sub">{c.investigators.map(investigatorLabel).join(', ')} · {DIFFICULTY_TITLE[c.difficulty]}</div>
      </span>
    </button>
  );
}
