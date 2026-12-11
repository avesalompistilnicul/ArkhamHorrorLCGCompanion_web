import { useState } from 'react';
import { BookMarked, BookOpenText, ChevronLeft, ClipboardList, Crown, Flame, Info, LibraryBig } from 'lucide-react';
import { SetupGuideSheet } from './campaign/SetupGuide';
import { useNav } from '../nav';
import { useStore } from '../store';
import { Ornament, useUI } from '../ui';

/** Only two-player games are supported for now. */
const SUPPORTED = new Set([2]);

export function Setup() {
  const store = useStore();
  const ui = useUI();
  const nav = useNav();
  const [count, setCount] = useState(2);
  const [names, setNames] = useState(['', '', '', '']);
  const [lead, setLead] = useState(0);
  const [guide, setGuide] = useState(false);

  const begin = () => {
    const chosen = names.slice(0, count).map((n, i) => n.trim() || `Investigator ${i + 1}`);
    store.start(chosen, lead);
  };

  return (
    <div className="screen parchment-bg">
      <header className="topbar" style={{ background: 'transparent', color: 'var(--frame)' }}>
        <button className="icon-btn" style={{ color: 'var(--teal)' }} onClick={() => nav.go({ name: 'menu' })}><ChevronLeft size={22} /> Menu</button>
        <div className="spacer" />
        <button className="icon-btn" style={{ color: 'var(--teal)' }} aria-label="Rules" onClick={() => ui.openRules()}><LibraryBig size={22} /></button>
        <button className="icon-btn" style={{ color: 'var(--teal)' }} aria-label="Glossary" onClick={ui.openGlossary}><BookOpenText size={22} /></button>
      </header>
      <main className="scroll flex1">
        <div className="center-col stack gap22" style={{ maxWidth: 640, padding: '20px 20px 40px' }}>
          <div className="setup-header">
            <div className="t-title" style={{ fontSize: 32, letterSpacing: 2, color: 'var(--teal)' }}>ARKHAM HORROR</div>
            <div className="t-heading italic" style={{ fontSize: 17, color: 'var(--frame)', marginTop: 6 }}>Quick Game · Round Tracker</div>
            <div style={{ padding: '8px 40px 0' }}><Ornament /></div>
          </div>

          {store.hasSavedGame && (
            <button className="btn-primary" style={{ background: 'var(--teal)' }} onClick={store.loadSavedGame}>
              <BookMarked size={18} fill="currentColor" /> Continue Saved Game
            </button>
          )}

          <section className="framed stack gap14">
            <div className="t-heading" style={{ fontSize: 19 }}>How many investigators?</div>
            <div className="row gap10">
              {[1, 2, 3, 4].map((n) => {
                const ok = SUPPORTED.has(n);
                return (
                  <button key={n} className={'count-btn' + (count === n ? ' on' : '')} disabled={!ok} aria-pressed={count === n}
                    onClick={() => { setCount(n); if (lead >= n) setLead(0); }}>
                    <span className="t-title" style={{ fontSize: 24 }}>{n}</span>
                    <span className="t-caption" style={{ fontSize: 11 }}>{ok ? (n === 1 ? 'player' : 'players') : 'soon'}</span>
                  </button>
                );
              })}
            </div>
            <div className="t-caption soft">Two-player games are supported for now.</div>
          </section>

          <section className="framed stack gap12">
            <div className="t-heading" style={{ fontSize: 19 }}>Investigators</div>
            {Array.from({ length: count }, (_, i) => (
              <div className="row gap10" key={i}>
                <button className="crown-btn" onClick={() => setLead(i)} aria-label={lead === i ? 'Lead investigator' : 'Make lead investigator'} aria-pressed={lead === i}>
                  <Crown size={22} color={lead === i ? 'var(--gold)' : 'rgba(42,33,24,0.36)'} fill={lead === i ? 'var(--gold)' : 'none'} />
                </button>
                <input className="name-input" placeholder={`Investigator ${i + 1}`} value={names[i]} autoCapitalize="words"
                  aria-label={`Investigator ${i + 1} name`}
                  onChange={(e) => setNames((ns) => ns.map((x, j) => (j === i ? e.target.value : x)))}
                  onKeyDown={(e) => { if (e.key === 'Enter' && SUPPORTED.has(count)) begin(); }} />
              </div>
            ))}
            <div className="row gap6 t-caption soft"><Info size={14} /> Tap the crown to choose the lead investigator. Player order starts with them.</div>
          </section>

          <button className="btn-secondary" onClick={() => setGuide(true)}><ClipboardList size={17} /> Setup guide</button>
          <button className="btn-primary" disabled={!SUPPORTED.has(count)} onClick={begin}>
            <Flame size={18} /> Begin the Investigation
          </button>
        </div>
      </main>
      {guide && (
        <SetupGuideSheet onClose={() => setGuide(false)} onBegin={SUPPORTED.has(count) ? () => { setGuide(false); begin(); } : undefined}
          info={{ investigators: names.slice(0, count).map((n, i) => ({ name: n.trim() || `Investigator ${i + 1}` })), lead: names[lead]?.trim() || `Investigator ${lead + 1}` }} />
      )}
    </div>
  );
}
