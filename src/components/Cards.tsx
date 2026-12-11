import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowRight, ChevronLeft, ExternalLink, FlaskConical, RotateCcw, Search, WifiOff, Zap } from 'lucide-react';
import {
  type Card, type Pack, type PlayerType, FACTION_COLOR, PLAYER_TYPES, fetchCard, fetchPackCards, fetchPacks, imageUrl,
  looksLikeCardCode, parseCardText,
} from '../model/arkhamdb';
import { Glyph, Sheet } from '../ui';

const PACK_KEY = 'arkham-aid-cards-pack';
type TypeFilter = 'all' | PlayerType;
const TYPE_LABEL: Record<TypeFilter, string> = { all: 'All', investigator: 'Investigators', asset: 'Assets', event: 'Events', skill: 'Skills' };

const has = (hay: string | undefined, q: string) => !!hay && hay.toLowerCase().includes(q);
const plain = (s?: string) => (s ?? '').replace(/<[^>]*>|\[\[|\]\]/g, '');

type Load<T> = { state: 'loading' } | { state: 'error' } | { state: 'ok'; value: T };

function useLoad<T>(load: (() => Promise<T>) | null, deps: unknown[]): [Load<T>, () => void] {
  const [result, setResult] = useState<Load<T>>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!load) return;
    let live = true;
    setResult({ state: 'loading' });
    load().then((value) => live && setResult({ state: 'ok', value }), () => live && setResult({ state: 'error' }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);
  return [result, () => setAttempt((a) => a + 1)];
}

/** Player cards looked up live in ArkhamDB: pick a pack, filter its cards, open one. */
export function Cards({ onClose }: { onClose: () => void }) {
  const [pack, setPack] = useState(() => localStorage.getItem(PACK_KEY) ?? 'core');
  const [query, setQuery] = useState('');
  const [type, setType] = useState<TypeFilter>('all');
  const [open, setOpen] = useState<Card | null>(null);
  const [lookup, setLookup] = useState<string | null>(null);

  const [packs, retryPacks] = useLoad<Pack[]>(fetchPacks, []);
  const [cards, retryCards] = useLoad<Card[]>(() => fetchPackCards(pack), [pack]);
  const [found, retryFound] = useLoad<Card>(lookup ? () => fetchCard(lookup) : null, [lookup]);

  const choosePack = (code: string) => { setPack(code); localStorage.setItem(PACK_KEY, code); };

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => cards.state !== 'ok' ? [] : cards.value
    .filter((c) => type === 'all' || c.type_code === type)
    .filter((c) => !q || has(c.name, q) || has(c.subname, q) || has(c.traits, q) || has(plain(c.text), q) || c.code.toLowerCase() === q),
  [cards, type, q]);

  if (open) return <Sheet onClose={onClose} label="Card"><CardDetail card={open} onBack={() => setOpen(null)} onClose={onClose} /></Sheet>;

  return (
    <Sheet onClose={onClose} label="Cards">
      <header className="topbar">
        <div className="side" />
        <div className="title"><div className="main">Player Cards</div><div className="sub">Experimental · from ArkhamDB</div></div>
        <div className="side right"><button className="text-btn" onClick={onClose}>Done</button></div>
      </header>
      <div className="search-wrap">
        <Search size={16} />
        <input className="search" type="search" placeholder="Filter this pack, or type a card number" value={query}
          onChange={(e) => { setQuery(e.target.value); setLookup(null); }} aria-label="Filter cards" />
      </div>
      <div className="scroll flex1">
        <div className="stack gap12" style={{ padding: 16 }}>
          <div className="experimental-note"><FlaskConical size={15} /> Experimental: card lookup is new and may change. It needs an internet connection.</div>
          <label className="stack gap4">
            <span className="t-caption soft" style={{ fontSize: 12 }}>Pack</span>
            {packs.state === 'ok' ? (
              <select className="pack-select" value={pack} onChange={(e) => choosePack(e.target.value)}>
                {!packs.value.some((p) => p.code === pack) && <option value={pack}>{pack}</option>}
                {packs.value.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
              </select>
            ) : packs.state === 'error' ? (
              <Problem onRetry={retryPacks}>The pack list couldn't be loaded from ArkhamDB.</Problem>
            ) : <div className="soft" style={{ fontSize: 14 }}>Loading packs…</div>}
          </label>
          <div className="row gap8 wrap">
            {(['all', ...PLAYER_TYPES] as TypeFilter[]).map((t) => (
              <button key={t} className={'chip' + (type === t ? ' on' : '')} aria-pressed={type === t} onClick={() => setType(t)}>{TYPE_LABEL[t]}</button>
            ))}
            <span className="spacer" />
            {cards.state === 'ok' && <span className="t-caption soft" style={{ fontSize: 11 }}>{shown.length} cards</span>}
          </div>

          {looksLikeCardCode(query) && !shown.some((c) => c.code.toLowerCase() === q) && (
            lookup == null ? (
              <button className="link-btn" onClick={() => setLookup(query.trim().toLowerCase())}><Search size={14} /> Look up card #{query.trim()} in ArkhamDB</button>
            ) : found.state === 'loading' ? <Loading text={`Looking up #${lookup}…`} />
              : found.state === 'error' ? <Problem onRetry={retryFound}>No card #{lookup} was found, or ArkhamDB couldn't be reached.</Problem>
                : <CardRow card={found.value} onOpen={() => setOpen(found.value)} />
          )}

          {cards.state === 'loading' ? <Loading text="Loading cards from ArkhamDB…" />
            : cards.state === 'error' ? <Problem onRetry={retryCards}>This pack's cards couldn't be loaded from ArkhamDB.</Problem>
              : shown.length === 0 ? (
                <div className="soft" style={{ textAlign: 'center', paddingTop: 30, fontSize: 15 }}>
                  {cards.value.length === 0 ? 'This pack has no player cards.' : 'No cards in this pack match.'}
                </div>
              ) : (
                <div className="card-list">{shown.map((c) => <CardRow key={c.code} card={c} onOpen={() => setOpen(c)} />)}</div>
              )}
          <div className="t-caption soft" style={{ fontSize: 11, textAlign: 'center', paddingTop: 8 }}>
            Card data and images from ArkhamDB. Card text © Fantasy Flight Games.
          </div>
        </div>
      </div>
    </Sheet>
  );
}

function Loading({ text }: { text: string }) {
  return (
    <div className="stack gap10" style={{ alignItems: 'center', paddingTop: 30 }}>
      <div className="spinner" />
      <div style={{ fontSize: 15 }}>{text}</div>
    </div>
  );
}

function Problem({ children, onRetry }: { children: ReactNode; onRetry: () => void }) {
  return (
    <div className="stack gap6" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 16, color: 'var(--blood)', fontSize: 14 }}>
      <WifiOff size={20} />
      <div>{children} Cards need an internet connection.</div>
      <button className="link-btn" onClick={onRetry}><RotateCcw size={14} /> Try again</button>
    </div>
  );
}

const Dot = ({ faction }: { faction: string }) => <span className="faction-dot" style={{ background: FACTION_COLOR[faction] ?? FACTION_COLOR.neutral }} />;

function Level({ xp }: { xp?: number | null }) {
  if (!xp) return null;
  return <span className="xp" aria-label={`Level ${xp}`}>{'•'.repeat(Math.min(xp, 5))}</span>;
}

function CardRow({ card, onOpen }: { card: Card; onOpen: () => void }) {
  return (
    <button className="card-row" onClick={onOpen}>
      <Dot faction={card.faction_code} />
      <span className="stack" style={{ minWidth: 0, flex: 1 }}>
        <span className="cr-name">{card.is_unique && '✦ '}{card.name}{card.subname && <span className="soft">: {card.subname}</span>} <Level xp={card.xp} /></span>
        <span className="t-caption soft" style={{ fontSize: 12 }}>
          {card.type_name}{card.faction2_name ? ` · ${card.faction_name}/${card.faction2_name}` : ` · ${card.faction_name}`}{card.traits ? ` · ${card.traits}` : ''}
        </span>
      </span>
      {card.cost != null && card.type_code !== 'investigator' && <span className="cr-cost" aria-label={`Cost ${card.cost}`}>{card.cost < 0 ? 'X' : card.cost}</span>}
    </button>
  );
}

function CardDetail({ card, onBack, onClose }: { card: Card; onBack: () => void; onClose: () => void }) {
  const front = imageUrl(card.imagesrc);
  const back = imageUrl(card.backimagesrc);
  const skills: [string, number | null | undefined][] = [
    ['skill-willpower', card.skill_willpower], ['skill-intellect', card.skill_intellect], ['skill-fight', card.skill_combat],
    ['skill-agility', card.skill_agility], ['wild', card.skill_wild],
  ];
  const isInvestigator = card.type_code === 'investigator';
  return (
    <>
      <header className="topbar">
        <div className="side"><button className="text-btn row gap4" onClick={onBack}><ChevronLeft size={18} /> Cards</button></div>
        <div className="title"><div className="main">{card.name}</div>{card.subname && <div className="sub">{card.subname}</div>}</div>
        <div className="side right"><button className="text-btn" onClick={onClose}>Done</button></div>
      </header>
      <div className="scroll flex1">
        <div className="card-detail">
          {(front || back) && (
            <div className="card-images">
              {front && <img src={front} alt={`${card.name} (front)`} loading="lazy" className={isInvestigator ? 'wide' : ''} />}
              {back && <img src={back} alt={`${card.name} (back)`} loading="lazy" className={isInvestigator ? 'wide' : ''} />}
            </div>
          )}
          <article className="framed soft-frame stack gap10">
            <div className="row gap8" style={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
              <Dot faction={card.faction_code} />
              <span className="t-caption" style={{ fontSize: 13 }}>
                {card.faction_name}{card.faction2_name && ` / ${card.faction2_name}`} {card.type_name}{card.slot && ` · ${card.slot}`}
              </span>
              <span className="spacer" />
              {card.xp != null && !isInvestigator && <span className="t-caption" style={{ fontSize: 13 }}>Level {card.xp}</span>}
            </div>
            <div className="row gap12 wrap" style={{ fontSize: 15 }}>
              {card.cost != null && !isInvestigator && <span>Cost <b>{card.cost < 0 ? 'X' : card.cost}</b></span>}
              {skills.filter(([, n]) => n).map(([icon, n]) => (
                <span key={icon} className="row gap4" style={{ alignItems: 'center' }}>
                  {icon === 'wild' ? <b>?</b> : <Glyph name={icon} size={17} />}{isInvestigator ? <b>{n}</b> : n! > 1 ? <b>×{n}</b> : null}
                </span>
              ))}
              {card.health != null && <span>Health <b>{card.health}</b></span>}
              {card.sanity != null && <span>Sanity <b>{card.sanity}</b></span>}
            </div>
            {card.traits && <div style={{ fontStyle: 'italic', fontWeight: 600, fontSize: 15 }}>{card.traits}</div>}
            {card.text && <p className="entry-p"><CardText text={card.text} /></p>}
            {card.flavor && <p className="entry-p soft" style={{ fontStyle: 'italic', fontSize: 14 }}><CardText text={card.flavor} /></p>}
            {card.back_text && (
              <>
                <div className="t-caption" style={{ fontSize: 12, color: 'var(--gold)', letterSpacing: 1 }}>BACK</div>
                <p className="entry-p"><CardText text={card.back_text} /></p>
              </>
            )}
            {card.back_flavor && <p className="entry-p soft" style={{ fontStyle: 'italic', fontSize: 14 }}><CardText text={card.back_flavor} /></p>}
            <div className="t-caption soft" style={{ fontSize: 12 }}>
              {card.pack_name} #{card.position}{card.illustrator && ` · Illus. ${card.illustrator}`}
            </div>
            <a className="link-btn frame" href={card.url ?? `https://arkhamdb.com/card/${card.code}`} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> Open in ArkhamDB (rulings, FAQ, reviews)
            </a>
          </article>
        </div>
      </div>
    </>
  );
}

const TOKEN_GLYPH: Record<string, string> = {
  willpower: 'skill-willpower', intellect: 'skill-intellect', combat: 'skill-fight', agility: 'skill-agility',
  skull: 'token-skull', cultist: 'token-cultist', tablet: 'token-tablet', elder_thing: 'token-elderThing',
  elder_sign: 'token-elderSign', auto_fail: 'token-autoFail',
};
const ICON_NAME: Record<string, string> = {
  wild: '?', per_investigator: 'per investigator', bless: 'Bless', curse: 'Curse', frost: 'Frost', unique: '✦',
  guardian: 'Guardian', seeker: 'Seeker', rogue: 'Rogue', mystic: 'Mystic', survivor: 'Survivor',
};

function Icon({ name }: { name: string }) {
  const wrap = (n: ReactNode) => <span className="text-icon" title={name.replace(/_/g, ' ')}>{n}</span>;
  if (name === 'action') return wrap(<ArrowRight size="1.05em" strokeWidth={3} aria-label="action" />);
  if (name === 'reaction') return wrap(<RotateCcw size="1.05em" strokeWidth={2.75} aria-label="reaction" />);
  if (name === 'fast' || name === 'free') return wrap(<Zap size="1.05em" fill="currentColor" strokeWidth={1.5} aria-label="fast" />);
  if (TOKEN_GLYPH[name]) return wrap(<Glyph name={TOKEN_GLYPH[name]} size={16} />);
  return <b className="text-icon-word">{ICON_NAME[name] ?? name.replace(/_/g, ' ')}</b>;
}

/** Card text from ArkhamDB, drawn with React elements only (no HTML from the API reaches the page). */
export function CardText({ text }: { text: string }) {
  return <>{parseCardText(text).map((p, i) => {
    switch (p.kind) {
      case 'break': return <br key={i} />;
      case 'icon': return <Icon key={i} name={p.name} />;
      case 'trait': return <b key={i}><i>{p.text}</i></b>;
      default: {
        let n: ReactNode = p.text;
        if (p.italic) n = <i>{n}</i>;
        if (p.bold) n = <b>{n}</b>;
        return <span key={i}>{n}</span>;
      }
    }
  })}</>;
}
