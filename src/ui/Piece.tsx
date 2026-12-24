import { useLayoutEffect, useRef } from 'react';
import { App } from '../stage';
import { useSize } from '../app/screen';
import { useStore } from '../app/store';

/** Puts a photo screen (src/pieces/<kind>/<id>.js) on the page and takes it away again. `extra` = things only this screen needs. */
export function Piece({ kind, id, extra }: { kind: string; id: string; extra?: Record<string, unknown> }) {
  const box = useRef<HTMLDivElement>(null);
  const theme = useStore((s) => s.choices.theme);
  const size = useSize((s) => s.size);
  const given = useRef(extra);
  given.current = extra;
  useLayoutEffect(() => {
    const el = box.current!;
    App.useCss(kind, id);
    const ctx = Object.assign(App.makeCtx(el, `${kind}/${id}`), given.current);
    const end = App.version(kind, id).mount(ctx);
    return () => {
      if (typeof end === 'function') end();
      ctx.end();
      el.replaceChildren();
      el.removeAttribute('style');
    };
  }, [kind, id, theme, size]);
  return <div ref={box} className={`piece v-${kind}-${id}`} />;
}
