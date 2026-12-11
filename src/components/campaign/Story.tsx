import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play, Volume2 } from 'lucide-react';
import { Ornament, Sheet } from '../../ui';
import { campaignDef } from '../../model/campaigns';
import { conds, type StoryPassage } from '../../model/story';
import { GuideLink } from './common';

/** Story text from the campaign guide, narrated. Playing one passage continues with the next. */
export function StorySheet({ def, passages, heading, onClose, onContinue, continueLabel = 'Continue', autoPlay = false }: {
  def: string; passages: StoryPassage[]; heading: string; onClose: () => void; onContinue?: () => void; continueLabel?: string;
  /** Start narrating when the sheet opens. */
  autoPlay?: boolean;
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const [missing, setMissing] = useState<Set<number>>(new Set());
  const refs = useRef<(HTMLElement | null)[]>([]);


  const play = (i: number) => {
    audio.current?.pause();
    if (i >= passages.length) { setPlaying(null); return; }
    const a = new Audio(passages[i].audio);
    audio.current = a;
    a.onended = () => play(i + 1);
    a.onerror = () => { setMissing((m) => new Set(m).add(i)); setPlaying(null); };
    a.play().then(() => setPlaying(i)).catch(() => setPlaying(null));
    refs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const stop = () => { audio.current?.pause(); setPlaying(null); };
  useEffect(() => {
    if (autoPlay) play(0);
    return () => { audio.current?.pause(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => { stop(); onClose(); };
  const next = () => { stop(); onContinue?.(); };
  const d = campaignDef(def);

  return (
    <Sheet onClose={close} label={heading}>
      <header className="topbar">
        <div className="side"><button className="text-btn" onClick={close}>{onContinue ? 'Skip' : 'Close'}</button></div>
        <div className="title"><div className="main">{heading}</div><div className="sub">{d.title}</div></div>
        <div className="side right">
          <button className="icon-btn" aria-label={playing != null ? 'Pause narration' : 'Play narration'} onClick={() => (playing != null ? stop() : play(0))}>
            {playing != null ? <Pause size={20} fill="currentColor" /> : <Volume2 size={21} />}
          </button>
        </div>
      </header>
      <div className="scroll flex1">
        <div className="center-col stack gap22" style={{ maxWidth: 660, padding: '22px 22px 40px' }}>
          {passages.map((p, i) => (
            <article key={p.id} ref={(el) => { refs.current[i] = el; }} className={'story' + (playing === i ? ' reading' : '')}>
              <div className="row gap10" style={{ alignItems: 'center' }}>
                <div className="flex1">
                  <div className="story-title">{p.title}</div>
                  {(p.label || p.when) && <div className="t-caption soft">{[p.label, whenText(def, p)].filter(Boolean).join(' · ')}</div>}
                </div>
                {!missing.has(i) && (
                  <button className="play-btn" aria-label={playing === i ? `Pause ${p.title}` : `Narrate ${p.title}`} onClick={() => (playing === i ? stop() : play(i))}>
                    {playing === i ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                  </button>
                )}
              </div>
              {p.paragraphs.map((t, j) => <p key={j}>{t}</p>)}
              {p.instructions && p.instructions.length > 0 && (
                <ul className="story-steps">
                  {p.instructions.map((t, j) => {
                    const [main, ...subs] = t.split('\n  • ');
                    return <li key={j}>{main}{subs.length > 0 && <ul>{subs.map((x, k) => <li key={k}>{x}</li>)}</ul>}</li>;
                  })}
                </ul>
              )}
              <GuideLink def={def} page={p.page}>Campaign guide p. {p.page}</GuideLink>
              {i < passages.length - 1 && <div style={{ padding: '14px 60px 0' }}><Ornament /></div>}
            </article>
          ))}
          {onContinue && <button className="btn-primary" onClick={next}>{continueLabel} <ArrowRight size={18} /></button>}
        </div>
      </div>
    </Sheet>
  );
}

/** "Read this if: the investigators stopped the children of blood; …" from the campaign's notes. */
function whenText(def: string, p: StoryPassage) {
  const c = conds(p.when);
  if (!c.length) return '';
  const notes = campaignDef(def).notes;
  return 'Read this if: ' + c.map((x) => `${x.recorded ? '' : 'not '}“${notes.find((n) => n.id === x.note)?.text.replace(/\.$/, '') ?? x.note}”`).join(' and ');
}
