import { useEffect } from 'react';
import { ACTIVITY } from '../app/activity';
import { alone, useCompanion } from '../app/companion';
import { go } from '../app/nav';
import { useStore } from '../app/store';
import { Length } from '../ui/Minutes';
import { Strips } from '../ui/Strips';
import { Big, Link, MainButton } from '../ui/parts';

/** Beside a workout that a friend really did earlier. They are not here now, and the page says so. Only you pick, only you start. */
export function Ready() {
  const beside = useCompanion((s) => s.beside);
  const { minutes, activity, set } = useStore();
  const back = () => {
    alone();
    go('people');
  };
  useEffect(() => {
    if (!beside) go('people'); // opened from an old link: there is nobody to go beside
  }, []);
  if (!beside) return null;
  return (
    <div className="one room meet">
      <div className="row">
        <Link onPress={back}>Back</Link>
        <Length now={minutes} onPick={(m) => set({ minutes: m })} />
      </div>
      <Big text={`Beside\n${beside.name}`} height={150} />
      <p>
        {beside.name} is not here right now, but {beside.note}. You go beside that. What do you feel like?
      </p>
      <Strips on={[{ name: 'You', pick: activity }]} mine={activity} onPick={(a) => set({ activity: a })} />
      {ACTIVITY[activity].tip && <p className="fine tip">{ACTIVITY[activity].tip}</p>}
      <MainButton text="Start" onPress={(el) => go('workout', '', el)} />
    </div>
  );
}
