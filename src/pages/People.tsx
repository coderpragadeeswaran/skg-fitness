import { App } from '../stage';
import { withSample } from '../app/companion';
import { go } from '../app/nav';
import { SAMPLES } from '../app/people';
import { useStore } from '../app/store';
import { Big, Link, MainButton, PersonView, useLine } from '../ui/parts';

/** Everybody you can move with: your own friends first, then people who did it earlier. */
export function People() {
  const friends = useStore((s) => s.friends);
  const title = useLine(() => App.say('people.title').replace(', ', ',\n'));
  return (
    <>
      <header className="head">
        <Big text={title} height={120} />
        <p style={{ marginBottom: 16 }}>Send a friend the link. They tap it and you start together. No sign up, no app store.</p>
        <MainButton text="Invite a friend" onPress={(from) => go('room', 'new', from)} />
      </header>
      {friends.length > 0 && (
        <section className="part pad">
          <Big as="h2" text="Your people" width={230} height={34} />
          <ul className="roomies">
            {friends.map((f) => (
              <li key={f.id}>
                <span className="d">{f.name}</span>
                <Link onPress={() => go('room', 'new')}>Again?</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="part pad">
        <Big as="h2" text="Nobody free?" width={250} height={34} />
        <p className="fine" style={{ marginTop: 4 }}>
          Go with someone who did it earlier today. These four are samples, not real people.
        </p>
        <ul className="people">
          {SAMPLES.map((p) => (
            <li key={p.id} className="card">
              <PersonView id={p.id} name={p.name} photo={p.photo} state={p.state} w={112} />
              <div>
                <p className="d">{p.name}</p>
                <p>
                  {p.city}, {p.earlier}
                </p>
                <p className="fine">{p.doing}</p>
                <Link
                  onPress={() => {
                    withSample(p.id);
                    go('workout');
                  }}
                >
                  Go with {p.name}
                </Link>
              </div>
            </li>
          ))}
        </ul>
        <p className="fine" style={{ marginTop: 14 }}>
          They see a figure that moves. Never your face, never your room.
        </p>
      </section>
      <div className="end" />
    </>
  );
}
