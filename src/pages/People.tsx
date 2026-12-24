import { App } from '../stage';
import { withSample } from '../app/companion';
import { go } from '../app/nav';
import { SAMPLES } from '../app/people';
import { today, useStore } from '../app/store';
import { dayName, dayOf, daysBetween } from '../app/week';
import { Crew } from '../ui/Crew';
import { Hero } from '../ui/Hero';
import { Big, MainButton, useLine } from '../ui/parts';

const ago = (at: number) => {
  const day = dayOf(new Date(at));
  const n = daysBetween(day, today());
  return n < 1 ? 'today' : n === 1 ? 'yesterday' : n < 7 ? `on ${dayName(day, today())}` : `${n} days ago`;
};
const goWith = (id: string) => {
  withSample(id);
  go('workout');
};

/** Everybody you can move with: your own friends first, then people who did it earlier. */
export function People() {
  const friends = useStore((s) => s.friends);
  const title = useLine(() => App.say('people.title').replace(', ', ',\n'));
  return (
    <>
      <Hero scene="liked35" words={title} high={0.52} line={0.4} />
      <header className="head">
        <h1 className="sr">{title}</h1>
        <p style={{ marginBottom: 16 }}>Send a friend the link. They tap it and you start together. No sign up, no app store.</p>
        <MainButton text="Invite a friend" onPress={(from) => go('room', 'new', from)} />
      </header>
      {friends.length > 0 && (
        <section className="part">
          <div className="pad">
            <Big as="h2" text="Your people" width={230} height={34} />
          </div>
          <Crew
            people={friends.map((f) => ({ id: f.id, name: f.name, at: f.at, line: `together ${ago(f.at)}`, call: 'Again?', onGo: () => go('room', 'new') }))}
          />
        </section>
      )}
      <section className="part">
        <div className="pad">
          <Big as="h2" text="Nobody free?" width={250} height={34} />
          <p className="fine" style={{ marginTop: 4 }}>
            Go with someone who did it earlier today. These four are samples, not real people.
          </p>
        </div>
        <Crew people={SAMPLES.map((p) => ({ id: p.id, name: p.name, sample: p, line: `${p.earlier}, ${p.doing}`, call: `Go with ${p.name}`, onGo: () => goWith(p.id) }))} />
        <p className="fine pad" style={{ marginTop: 14 }}>
          When you move together, friends see a drawn figure. Nobody sees you or your room.
        </p>
      </section>
      <div className="end" />
    </>
  );
}
