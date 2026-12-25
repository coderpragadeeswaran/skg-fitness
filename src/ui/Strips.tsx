/* The three things to do, as three long strips. They stay the same through the whole meeting:
   you see who stands on which one, and when all agree, one strip takes the whole place. */
import { ACTIVITY, ORDER } from '../app/activity';
import type { Activity, Pick } from '../together';

export interface OnStrip {
  name: string;
  pick: Pick | null;
}
export function Strips({ on, chosen, mine, count, onPick }: { on: OnStrip[]; count?: number | null; chosen?: Activity | null; mine?: Pick | null; onPick?: (pick: Activity) => void }) {
  return (
    <div className={'strips' + (chosen ? ' one-left' : '')} role="group" aria-label="What to do">
      {ORDER.map((a, i) => {
        const here = on.filter((p) => p.pick === a).map((p) => p.name);
        return (
          <button key={a} type="button" className={'strip' + (chosen === a ? ' won' : '')} style={{ background: `var(--c${[0, 1, 2][i]})` }} aria-pressed={mine === a} disabled={!onPick || (!!chosen && chosen !== a)} onClick={() => onPick?.(a)}>
            <span className="in">
              <span className="d">{ACTIVITY[a].name}</span>
              {chosen === a && count != null && <span className="d count">{count}</span>}
              <span className="small">
                {here.length ? (
                  here.map((n, k) => (
                    <b key={n + k}>{n}</b>
                  ))
                ) : (
                  <i>{ACTIVITY[a].sub}</i>
                )}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
