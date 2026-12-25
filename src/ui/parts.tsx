/* Small parts that every page uses. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { App } from '../stage';
import { useSize } from '../app/screen';
import { useStore } from '../app/store';

const WIDER = 1.5; // big letters on a wide window
/** Big letters, as large as the width allows. A line break in the text is a new line. */
export function Big({ text, width, height, as: Tag = 'h1' }: { text: string; width?: number; height: number; as?: 'h1' | 'h2' | 'p' }) {
  const [, first, last] = /^([\s\S]*\s)(\S+)$/.exec(text) ?? ['', text, '']; // the last word is lime in the black and lime looks
  const el = useRef<HTMLHeadingElement>(null);
  const theme = useStore((s) => s.choices.theme);
  const size = useSize((s) => s.size);
  useLayoutEffect(() => {
    const node = el.current!;
    const k = App.device === 'laptop' ? WIDER : 1;
    // on a wide window something else may stand next to them: then they stay inside their own column
    const all = k > 1 ? Math.min(node.parentElement!.clientWidth * 0.56, node.offsetWidth) : node.parentElement!.clientWidth - 40;
    const fit = () => App.fit(node, width ? width * k : all, height * k);
    fit();
    return App.listen('fonts', fit);
  }, [text, width, height, theme, size]);
  return (
    <Tag ref={el} className="d big" style={{ whiteSpace: 'pre' }}>
      <span>{first}</span>
      <em>{last}</em>
    </Tag>
  );
}

/** The main button. What a press looks like is a choice in Settings (src/pieces/click). */
export function MainButton({ text, onPress, small, carry }: { text: string; onPress: (from: HTMLElement) => void; small?: boolean; carry?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const press = useRef(onPress);
  press.current = onPress;
  useLayoutEffect(() => {
    const ctx = App.makeCtx(box.current, 'button');
    const b = ctx.btn({ text, wide: !small, small, act: (from: HTMLElement) => press.current(from) });
    if (carry) b.dataset.main = '';
    box.current!.append(b);
    return () => {
      ctx.end();
      b.remove();
    };
  }, [text, small, carry]);
  return <div ref={box} className={small ? '' : 'main-btn'} />;
}

/** Underlined words that do something. */
export const Link = ({ children, onPress }: { children: ReactNode; onPress: () => void }) => (
  <button type="button" className="lnk" onClick={onPress}>
    {children}
  </button>
);

/** A small switch with a round mark. */
export const Toggle = ({ on, onPress, children }: { on: boolean; onPress: () => void; children: ReactNode }) => (
  <button type="button" className="tog" aria-pressed={on} onClick={onPress}>
    <i />
    {children}
  </button>
);

/** Asks the name in one line. Nobody has to answer. */
export function NameField({ label, onDone }: { label: string; onDone?: () => void }) {
  const name = useStore((s) => s.name);
  const field = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');
  const save = () => {
    const value = field.current!.value;
    const fine = value.trim() === name || App.setName(value);
    setNote(fine ? '' : 'Others can read this, so better just a name, no number or link.');
    if (fine) onDone?.();
  };
  return (
    <form
      className="name"
      onSubmit={(e) => {
        e.preventDefault();
        field.current!.blur();
      }}
    >
      <label htmlFor="my-name">{label}</label>
      <input id="my-name" ref={field} defaultValue={name} onBlur={save} maxLength={14} autoComplete="given-name" autoCapitalize="words" enterKeyHint="done" />
      {note && <span className="fine" role="status">{note}</span>}
    </form>
  );
}

/** The voice of the app is the same on one visit: the line does not change while you look at it. */
export function useLine(make: () => string, deps: unknown[] = []) {
  const line = useRef<{ key: string; text: string } | null>(null);
  const key = JSON.stringify([useStore((s) => s.name), ...deps]);
  if (line.current?.key !== key) line.current = { key, text: make() };
  return line.current.text;
}

/** Keeps the screen on while you move. */
export function useAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const ask = async () => {
      try {
        if (document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen');
        if (gone) void lock?.release();
      } catch {
        /* not every phone can do this */
      }
    };
    void ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', ask);
      void lock?.release().catch(() => {});
    };
  }, []);
}
