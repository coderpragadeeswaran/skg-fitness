import { ACTIVITY } from '../app/activity';
import { useCompanion, withSample } from '../app/companion';
import { go } from '../app/nav';
import { SAMPLES } from '../app/people';
import { useStore } from '../app/store';
import { Length, Strips } from '../ui/Strips';
import { Big, Link, MainButton } from '../ui/parts';

/** Beside somebody who did it earlier. They are not here now, and the page says so. Only you pick, only you start. */
export function Ready() {
  const beside = useCompanion((s) => s.beside);
  const { minutes, activity, set } = useStore();
  const sample = beside?.note.includes('sample') ?? false;
  const name = beside?.name ?? '';
  const from = SAMPLES.find((s) => s.name === name && beside?.note.startsWith(s.earlier));
  const back = () => {
    withSample();
    go('people');
  };
  return (
    <div className="one room meet">
      <div className="row">
        <Link onPress={back}>Back</Link>
        <Length now={minutes} onPick={(m) => set({ minutes: m })} />
      </div>
      <Big text={`Beside\n${name}`} height={150} />
      <p>
        {sample
          ? `${name} is a sample, not a person who is here. ${from ? `You go beside the workout from ${from.earlier}.` : 'You go beside a workout made for trying.'}`
          : `${name} is not here right now, but ${beside?.note ?? 'was before'}. You go beside that.`}{' '}
        What do you feel like?
      </p>
      <Strips on={[{ name: 'You', pick: activity }]} mine={activity} onPick={(a) => set({ activity: a })} />
      {ACTIVITY[activity].tip && <p className="fine tip">{ACTIVITY[activity].tip}</p>}
      <MainButton text="Start" onPress={(el) => go('workout', '', el)} />
    </div>
  );
}
