import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Minus, Plus, Sparkle } from 'lucide-react';
import { SKILL_ICON, type Skill } from './model/types';
import type { RulesTarget } from './model/rules';
import { ART } from './art';

// ---------- App-wide overlays ----------

export interface UI {
  openRules: (t?: RulesTarget) => void;
  openGlossary: () => void;
}
export const UIContext = createContext<UI>({ openRules: () => {}, openGlossary: () => {} });
export const useUI = () => useContext(UIContext);

/** Set on the landscape tablet's current-step column, which has room for larger controls. */
export const RoomyContext = createContext(false);
export const useRoomy = () => useContext(RoomyContext);

export function useWidth(): number {
  const [w, setW] = useState(() => window.innerWidth);
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return w;
}

export type TrackerLayout = 'compact' | 'split' | 'wide';
export const layoutFor = (w: number): TrackerLayout => (w >= 1050 ? 'wide' : w >= 700 ? 'split' : 'compact');

// ---------- Small pieces ----------

const SYMBOLS: Record<string, { glyph: string; label: string }> = {
  '⚡': { glyph: 'fast', label: 'free' },
  '➡': { glyph: 'action', label: 'action' },
  '⟲': { glyph: 'reaction', label: 'reaction' },
};

/** Text with the game's ⚡ / ➡ / ⟲ symbols drawn with the game's own icons (from the Arkham
 *  Horror font embedded in the bundled PDFs), in the text colour. */
export function Rich({ text, size = '1.1em' }: { text: string; size?: number | string }) {
  const parts = text.split(/([⚡➡⟲])\uFE0F?/u);
  if (parts.length === 1) return <>{text}</>;
  return <>{parts.map((p, i) => (i % 2
    ? <span key={i} role="img" aria-label={SYMBOLS[p].label} style={{ display: 'inline-flex', verticalAlign: '-0.15em', margin: '0 1px' }}><Glyph name={SYMBOLS[p].glyph} size={size} /></span>
    : p))}</>;
}

/** One of the game's symbols (SVG from the icon font in the PDFs), tinted with the current text colour. */
export function Glyph({ name, size = 18, style }: { name: string; size?: number | string; style?: CSSProperties }) {
  const url = `url(img/glyphs/${name}.svg)`;
  return <span className="glyph" aria-hidden style={{ width: size, height: size, WebkitMaskImage: url, maskImage: url, ...style }} />;
}
export const SkillIcon = ({ skill, size = 18 }: { skill: Skill; size?: number }) => <Glyph name={SKILL_ICON[skill]} size={size} />;

/** Small ornament divider: ─── ✦ ─── */
/** The game's title over the Rulebook's view of Arkham, as on the main menu and quick game. */
export function TitleBanner({ subtitle }: { subtitle: string }) {
  return (
    <div className="title-banner">
      <img src={ART.arkham} alt="" width={960} height={606} />
      <div className="tb-text">
        <div className="t-title" style={{ fontSize: 'clamp(25px, 7.5vw, 32px)', letterSpacing: 2 }}>ARKHAM HORROR</div>
        <div className="t-heading italic" style={{ fontSize: 17, marginTop: 4 }}>{subtitle}</div>
        <div style={{ padding: '8px 40px 0' }}><Ornament /></div>
      </div>
    </div>
  );
}

export function Ornament({ color }: { color?: string }) {
  return (
    <div className="ornament" style={color ? { color } : undefined}>
      <Sparkle size={11} fill="currentColor" />
    </div>
  );
}

export function BulletList({ lines }: { lines: string[] }) {
  return (
    <div className="bullets">
      {lines.map((l, i) => (
        <div className="li" key={i}><span className="mark">◆</span><span><Rich text={l} /></span></div>
      ))}
    </div>
  );
}

export function NumberedList({ lines }: { lines: string[] }) {
  return (
    <div className="bullets">
      {lines.map((l, i) => (
        <div className="li" key={i}><span className="num">{i + 1}.</span><span><Rich text={l} /></span></div>
      ))}
    </div>
  );
}

export function ActionPips({ remaining, light = false, size = 9 }: { remaining: number; light?: boolean; size?: number }) {
  // Three by default; more appear when extra actions are gained.
  const n = Math.max(3, remaining);
  return (
    <span className={'pips' + (light ? ' light' : '')} aria-label={`${remaining} actions remaining`} role="img">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={'pip' + (i < remaining ? ' on' : '')} style={{ width: size, height: size }} />
      ))}
    </span>
  );
}

const fmt = (v: number, signed: boolean) => (signed && v > 0 ? `+${v}` : `${v}`);

export function ValueStepper({ title, value, min, max, signed = false, onChange }: {
  title: string; value: number; min: number; max: number; signed?: boolean; onChange: (v: number) => void;
}) {
  return (
    <div className="stepper" role="group" aria-label={title}>
      <span className="label">{title}</span>
      <button type="button" disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} aria-label={`Decrease ${title}`}>
        <span><Minus size={16} strokeWidth={3} /></span>
      </button>
      <span className="val" aria-live="polite">{fmt(value, signed)}</span>
      <button type="button" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} aria-label={`Increase ${title}`}>
        <span><Plus size={16} strokeWidth={3} /></span>
      </button>
    </div>
  );
}

export function BreakdownRow({ label, value, signed }: { label: string; value: number; signed: boolean }) {
  return (
    <div className="row">
      <span style={{ fontSize: 14 }}>{label}</span>
      <span className="spacer" />
      <span className="t-heading" style={{ fontSize: 16, fontVariantNumeric: 'tabular-nums' }}>{signed && value >= 0 ? `+${value}` : `${value}`}</span>
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <span className="label">{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

// ---------- Sheets, dialogs, menus ----------

function useEscape(onClose: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onClose]);
}

export function Sheet({ children, onClose, medium = false, label }: { children: ReactNode; onClose: () => void; medium?: boolean; label: string }) {
  useEscape(onClose);
  return (
    <div className="sheet-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={'sheet parchment-bg' + (medium ? ' medium' : '')} role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

export interface DialogAction { label: string; role?: 'destructive' | 'cancel'; onSelect?: () => void }

export function Dialog({ title, message, actions, onClose }: { title?: string; message?: string; actions: DialogAction[]; onClose: () => void }) {
  useEscape(onClose);
  // Cancel goes last, like an iOS alert.
  const ordered = [...actions.filter((a) => a.role !== 'cancel'), ...actions.filter((a) => a.role === 'cancel')];
  return (
    <div className="dialog-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-label={title ?? message}>
        {(title || message) && (
          <div className="d-body">
            {title && <div className="d-title">{title}</div>}
            {message && <div className="d-msg">{message}</div>}
          </div>
        )}
        <div className="d-actions">
          {ordered.map((a) => (
            <button key={a.label} className={a.role ?? ''} onClick={() => { onClose(); a.onSelect?.(); }}>{a.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface MenuItem { label: string; icon?: ReactNode; destructive?: boolean; checked?: boolean; section?: string; onSelect: () => void }

/** A button that opens a small popover menu below it. */
export function MenuButton({ items, children, label, align = 'left' }: { items: MenuItem[]; children: ReactNode; label: string; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<CSSProperties>({});
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [open]);
  const toggle = () => {
    const r = ref.current!.getBoundingClientRect();
    setPos(align === 'left' ? { top: r.bottom + 6, left: Math.max(8, r.left) } : { top: r.bottom + 6, right: Math.max(8, window.innerWidth - r.right) });
    setOpen((o) => !o);
  };
  let lastSection: string | undefined;
  return (
    <>
      <button ref={ref} className="icon-btn" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={toggle}>{children}</button>
      {open && (
        <>
          <div className="menu-backdrop" onClick={() => setOpen(false)} />
          <div className="menu" role="menu" style={pos}>
            {items.map((it, i) => {
              const header = it.section && it.section !== lastSection ? it.section : null;
              lastSection = it.section;
              return (
                <div key={i}>
                  {header && <div className="m-section">{header}</div>}
                  <button role="menuitem" className={it.destructive ? 'destructive' : ''} onClick={() => { setOpen(false); it.onSelect(); }}>
                    {it.icon}<span>{it.label}</span>{it.checked !== undefined && <span className="mi-check">{it.checked ? '✓' : ''}</span>}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
