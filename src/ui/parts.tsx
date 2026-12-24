/* Small parts that every page uses. */
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { App } from '../stage';
import { useStore } from '../app/store';

/** Big letters, as large as the width allows. A line break in the text is a new line. */
export function Big({ text, width, height, as: Tag = 'h1' }: { text: string; width?: number; height: number; as?: 'h1' | 'h2' | 'p' }) {
  const el = useRef<HTMLHeadingElement>(null);
  const theme = useStore((s) => s.choices.theme);
  useLayoutEffect(() => {
    const node = el.current!;
    const fit = () => App.fit(node, width ?? node.parentElement!.clientWidth - 40, height);
    fit();
    return App.listen('fonts', fit);
  }, [text, width, height, theme]);
  return (
    <Tag ref={el} className="d big" style={{ whiteSpace: 'pre' }}>
      {text}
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

/** Somebody, drawn the way it is chosen in src/app/choices.ts. Never a real picture of a user. */
export function PersonView({ id, name, photo, w = 112, state = 'now' }: { id: string; name: string; photo: string; w?: number; state?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const theme = useStore((s) => s.choices.theme);
  useLayoutEffect(() => {
    const ctx = App.makeCtx(box.current, 'person');
    box.current!.append(ctx.person({ id, name, photo, state }, { size: w < 70 ? 's' : 'm', w }));
    return () => {
      ctx.end();
      box.current?.replaceChildren();
    };
  }, [id, name, photo, w, state, theme]);
  return <div ref={box} style={{ flex: 'none' }} />;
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
  const save = () => {
    const value = field.current!.value;
    if (value.trim() !== name) App.setName(value);
    onDone?.();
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
