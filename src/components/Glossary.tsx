import { useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight, ChevronUp, Search, Sparkles } from 'lucide-react';
import { GLOSSARY, type GlossaryEntry, summariesForHeading, summariesWithoutOfficialEntry } from '../model/glossary';
import { entryText, isKeyword, type OfficialEntry } from '../model/officialGlossary';
import { Rich, Sheet, useUI } from '../ui';

type Filter = 'All' | 'Keywords' | 'Terms';
/** Entries longer than this many paragraphs start collapsed. */
const PREVIEW = 4;

const has = (hay: string, q: string) => hay.toLowerCase().includes(q.toLowerCase());
function sortKey(h: string) {
  let k = h.replace(/^[“”"' ]+|[“”"' ]+$/g, '');
  if (k.startsWith('The ')) k = k.slice(4);
  return k.toLowerCase();
}

/** The Arkham Grimoire's glossary with its official wording, read from the bundled PDF,
 *  plus the app's short summaries where they exist. */
export function Glossary({ onClose }: { onClose: () => void }) {
  const [entries, setEntries] = useState<OfficialEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');

  useEffect(() => {
    let live = true;
    import('../pdf').then(({ loadOfficialGlossary }) => loadOfficialGlossary()).then((e) => { if (live) { setEntries(e); setFailed(e.length === 0); } })
      .catch(() => { if (live) { setEntries([]); setFailed(true); } });
    return () => { live = false; };
  }, []);

  const filtered = useMemo(() => (entries ?? [])
    .filter((e) => filter === 'All' || (filter === 'Keywords' ? isKeyword(e) : !isKeyword(e)))
    .filter((e) => !query || has(e.heading, query) || has(entryText(e), query)
      || summariesForHeading(e.heading).some((s) => has(s.term, query) || has(s.text, query)))
    .sort((a, b) => sortKey(a.heading).localeCompare(sortKey(b.heading))), [entries, filter, query]);

  const extra = filter === 'Keywords' ? [] : summariesWithoutOfficialEntry().filter((s) => !query || has(s.term, query) || has(s.text, query));

  return (
    <Sheet onClose={onClose} label="Glossary">
      <header className="topbar">
        <div className="side" />
        <div className="title"><div className="main">Glossary</div></div>
        <div className="side right"><button className="text-btn" onClick={onClose}>Done</button></div>
      </header>
      <div className="search-wrap">
        <Search size={16} />
        <input className="search" type="search" placeholder="Search the Grimoire glossary" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search the glossary" />
      </div>
      <div className="scroll flex1">
        <div className="stack gap12" style={{ padding: 16 }}>
          <div className="row gap8">
            {(['All', 'Keywords', 'Terms'] as Filter[]).map((f) => (
              <button key={f} className={'chip' + (filter === f ? ' on' : '')} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
            ))}
            <span className="spacer" />
            {entries && !failed && <span className="t-caption soft" style={{ fontSize: 11 }}>{filtered.length} entries</span>}
          </div>
          {entries == null ? (
            <div className="stack gap10" style={{ alignItems: 'center', paddingTop: 40 }}>
              <div className="spinner" />
              <div style={{ fontSize: 15 }}>Reading the Arkham Grimoire…</div>
            </div>
          ) : failed ? (
            <>
              <div className="t-caption" style={{ color: 'var(--blood)', fontSize: 13 }}>The Arkham Grimoire PDF couldn't be read, so only the short summaries are shown.</div>
              {GLOSSARY.map((g) => <SummaryCard key={g.term} entry={g} official={false} />)}
            </>
          ) : (
            <>
              {filtered.length === 0 && extra.length === 0 && (
                <div className="soft" style={{ textAlign: 'center', paddingTop: 30, fontSize: 15 }}>No entries match “{query}”.</div>
              )}
              {filtered.map((e) => <EntryCard key={e.heading} entry={e} searching={query !== ''} />)}
              {extra.map((g) => <SummaryCard key={g.term} entry={g} official />)}
            </>
          )}
        </div>
      </div>
    </Sheet>
  );
}

function EntryCard({ entry, searching }: { entry: OfficialEntry; searching: boolean }) {
  const ui = useUI();
  const [open, setOpen] = useState(false);
  const expanded = open || searching;
  const shown = expanded ? entry.paragraphs : entry.paragraphs.slice(0, PREVIEW);
  const summaries = summariesForHeading(entry.heading);
  return (
    <article className="framed soft-frame stack gap8">
      <div className="row" style={{ alignItems: 'baseline' }}>
        <h3 className="entry-heading" style={{ margin: 0 }}>{entry.heading}</h3>
        <span className="spacer" />
        {isKeyword(entry) && <span className="t-caption" style={{ fontSize: 9, letterSpacing: 1, color: 'var(--gold)' }}>KEYWORD</span>}
      </div>
      {shown.map((p, i) => <p className="entry-p" key={i}>{p}</p>)}
      {entry.paragraphs.length > PREVIEW && !searching && (
        <button className="link-btn" onClick={() => setOpen((o) => !o)}>
          {expanded ? <><ChevronUp size={14} /> Show less</> : <><ChevronDown size={14} /> Show full text ({entry.paragraphs.length - PREVIEW} more)</>}
        </button>
      )}
      {summaries.length > 0 && (
        <details className="disclosure">
          <summary className="t-caption" style={{ color: 'var(--frame)' }}><Sparkles size={13} /> Quick summary <ChevronRight size={14} className="chev" /></summary>
          <div className="stack gap6" style={{ paddingTop: 4 }}>
            {summaries.map((s) => <div key={s.term} style={{ fontSize: 14 }}>{summaries.length > 1 && <b><Rich text={s.term} />: </b>}<Rich text={s.text} /></div>)}
          </div>
        </details>
      )}
      <button className="link-btn frame" onClick={() => ui.openRules({ document: 'grimoire', page: entry.page })}>
        <BookOpen size={14} /> Open in the Grimoire, p. {entry.page}
      </button>
    </article>
  );
}

/** For summaries without a Grimoire glossary entry (or if the PDF can't be read). */
function SummaryCard({ entry, official }: { entry: GlossaryEntry; official: boolean }) {
  const ui = useUI();
  return (
    <article className="framed soft-frame stack gap6" style={{ borderColor: 'rgba(30,58,48,0.5)' }}>
      <h3 className="entry-heading" style={{ margin: 0 }}><Rich text={entry.term} /></h3>
      <p className="entry-p"><Rich text={entry.text} /></p>
      <div className="t-caption soft" style={{ fontSize: 11 }}>{official ? 'Summary · not a separate entry in the Grimoire glossary' : 'Summary'}</div>
      {entry.page != null && (
        <button className="link-btn frame" onClick={() => ui.openRules({ document: 'grimoire', page: entry.page! })}><BookOpen size={14} /> Grimoire p. {entry.page}</button>
      )}
    </article>
  );
}
