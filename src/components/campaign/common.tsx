import { BookOpen, Droplet } from 'lucide-react';
import type { ReactNode } from 'react';
import { BAG_ORDER, bagSize, campaignDef, type ChaosBag } from '../../model/campaigns';
import { Glyph, ValueStepper, useUI } from '../../ui';

const TOKEN_NAME: Record<string, string> = {
  skull: 'Skull', cultist: 'Cultist', tablet: 'Tablet', elderThing: 'Elder Thing', autoFail: 'Auto-fail', elderSign: 'Elder Sign', blood: 'Blood',
};
export const tokenName = (k: string) => TOKEN_NAME[k] ?? k;

/** One chaos token, drawn as a small coin. */
export function TokenCoin({ k, size = 30 }: { k: string; size?: number }) {
  const sym = TOKEN_NAME[k];
  return (
    <span className={'coin-sm' + (k === 'blood' ? ' blood' : '') + (k === 'elderSign' || k === 'autoFail' ? ' elder' : '')}
      style={{ width: size, height: size, fontSize: size * 0.42 }} title={sym ?? k} aria-label={sym ?? k}>
      {k === 'blood' ? <Droplet size={size * 0.55} fill="currentColor" /> : sym ? <Glyph name={`token-${k}`} size={size * 0.62} /> : k}
    </span>
  );
}

const keysOf = (b: ChaosBag) => [...BAG_ORDER.filter((k) => b[k]), ...Object.keys(b).filter((k) => b[k] && !BAG_ORDER.includes(k))];

/** Every token in the bag, in the order the guides print them. */
export function BagView({ bag, size = 30 }: { bag: ChaosBag; size?: number }) {
  return (
    <div className="bag-row" aria-label={`Chaos bag, ${bagSize(bag)} tokens`}>
      {keysOf(bag).flatMap((k) => Array.from({ length: bag[k] }, (_, i) => <TokenCoin key={`${k}${i}`} k={k} size={size} />))}
    </div>
  );
}

/** Steppers for each kind of token. */
export function BagEditor({ bag, onChange, blood }: { bag: ChaosBag; onChange: (b: ChaosBag) => void; blood?: boolean }) {
  const keys = BAG_ORDER.filter((k) => k !== 'blood' || blood || bag.blood);
  return (
    <div className="stack gap4 on-light">
      {keys.map((k) => (
        <div className="row gap8" key={k}>
          <TokenCoin k={k} size={28} />
          <div className="flex1">
            <ValueStepper title={TOKEN_NAME[k] ? tokenName(k) : `${k} token`} value={bag[k] ?? 0} min={0} max={12}
              onChange={(v) => onChange({ ...bag, [k]: v })} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** A link that opens a page of a campaign guide. */
export function GuideLink({ def, page, children }: { def: string; page: number; children?: ReactNode }) {
  const ui = useUI();
  return (
    <button className="link-btn" onClick={() => ui.openRules({ document: campaignDef(def).guide, page })}>
      <BookOpen size={14} /> {children ?? `Guide p. ${page}`}
    </button>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="row gap8">
      <div className="sidebar-heading flex1">{children}</div>
      {right}
    </div>
  );
}
