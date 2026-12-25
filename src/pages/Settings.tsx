import { useState } from 'react';
import { App } from '../stage';
import { CHOICES, type ChoiceKey } from '../app/choices';
import { hasMouse } from '../app/cursor';
import { canBeWide, reopen } from '../app/screen';
import { go } from '../app/nav';
import { useStore } from '../app/store';
import { asListed, forgetAll, sayHello } from '../app/inbox';
import { showGreat, showLoad } from '../ui/Over';
import { Big, Link, MainButton, Toggle } from '../ui/parts';

/** All switches. The names and the list come from src/app/choices.ts. */
export function Settings() {
  const { choices, choose, muted, set, listed } = useStore();
  const [sure, setSure] = useState(false);
  const [state, setState] = useState<'' | 'works' | 'failed'>('');
  const wipe = () => {
    setState('works');
    forgetAll().catch(() => setState('failed'));
  };
  return (
    <>
      <header className="head">
        <Link onPress={() => go('you')}>Back</Link>
        <Big text="Make it yours" height={64} />
      </header>

      <section className="pad part set">
        <h2 className="d">Look</h2>
        <div className="looks" role="radiogroup" aria-label="Look">
          {CHOICES.theme.map((t) => {
            const c = App.themes[t.id].colors;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={choices.theme === t.id}
                className="look"
                style={{ background: c.bg, color: c.ink, boxShadow: `inset 0 0 0 1px ${App.themes[t.id].lime ? '#4a5c2c' : c.line}`, ['--dot' as string]: c.pop }}
                onClick={() => choose('theme', t.id)}
              >
                <span className="d">{t.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="all">
        {canBeWide() && <Choice title="On a laptop" name="screen" hint="The app opens again in the other size." after={reopen} />}
        {hasMouse() && <Choice title="Mouse" name="cursor" hint="Move it and you see it. The fog lies on the big photos." />}
        <Choice title="Button press" name="click">
          <MainButton small text="Try it" onPress={() => {}} />
        </Choice>
        <Choice title="Page change" name="change" hint="You see it every time you change the page." />
        <Choice title="Workout screen" name="move" hint="You see it in the next workout." />
        <Choice title="People" name="person">
          <Link onPress={() => go('people')}>See them</Link>
        </Choice>
        <Choice title="The wall" name="wall">
          <Link onPress={() => go('wall')}>Open the wall</Link>
        </Choice>
        <Choice title="Words of the greats" name="greats">{choices.greats !== 'off' && <Link onPress={() => showGreat()}>Try it</Link>}</Choice>
        <Choice title="Loading" name="load">
          <Link onPress={() => showLoad(choices.load)}>Try it</Link>
        </Choice>

        <section className="pad part set card last">
          <h2 className="d">Sound</h2>
          <Toggle on={!muted} onPress={() => set({ muted: !muted })}>
            Voice and beat, so the phone can lie down
          </Toggle>
        </section>
        <section className="pad part set card last">
          <h2 className="d">Who sees you</h2>
          <Toggle
            on={listed}
            onPress={() => {
              if (!listed) return asListed(() => void sayHello().catch(() => {}));
              set({ listed: false });
              void sayHello().catch(() => {}); // out of the list at once
            }}
          >
            Show me in who is here now
          </Toggle>
          <p className="fine">Off: you are not in that list, and you don’t see it. Friends still find you by your whole username.</p>
        </section>
        <section className="pad part set card last">
          <h2 className="d">Start fresh</h2>
          <p className="fine">Your plan, your days and your answers are only on this phone. Online are your name, your username, your friends and groups, and what you post on the wall. A picture you send goes only to the friends you tick, and is deleted after 24 hours. “Forget everything” deletes all of it, here and online: friends and streaks are gone too, and nobody can bring them back.</p>
          {state === 'works' ? (
            <p role="status">One moment, it is being deleted.</p>
          ) : state === 'failed' ? (
            <p role="status">
              That did not work, there is no connection. Everything is still on this phone. <Link onPress={wipe}>Try again</Link>
            </p>
          ) : sure ? (
            <div className="row">
              <Link onPress={wipe}>Yes, forget it all</Link>
              <Link onPress={() => setSure(false)}>No</Link>
            </div>
          ) : (
            <Link onPress={() => setSure(true)}>Forget everything</Link>
          )}
        </section>
      </div>
      <div className="end" />
    </>
  );
}

function Choice({ title, name, hint, after, children }: { title: string; name: ChoiceKey; hint?: string; after?: () => void; children?: React.ReactNode }) {
  const { choices, choose } = useStore();
  const at = CHOICES[name].findIndex((o) => o.id === choices[name]);
  return (
    <section className={'pad part set card set-' + name}>
      <h2 className="d">{title}</h2>
      <div className="opts" role="radiogroup" aria-label={title} style={{ '--n': at, '--of': CHOICES[name].length } as React.CSSProperties}>
        {CHOICES[name].map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={choices[name] === o.id} className="opt" onClick={() => (choose(name, o.id), after?.())}>
            <i />
            {o.name}
          </button>
        ))}
        {at >= 0 && <span className="mark" aria-hidden="true" />}
      </div>
      {children ?? <p className="fine">{hint}</p>}
    </section>
  );
}
