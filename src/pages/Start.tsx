import { useState } from 'react';
import { App } from '../stage';
import { ACTIVITY, chosen } from '../app/activity';
import { backFromStart } from '../app/companion';
import { go } from '../app/nav';
import { useStore } from '../app/store';
import { Hero, sceneNow } from '../ui/Hero';
import { Link, MainButton } from '../ui/parts';

const FREE = { phone: 236, laptop: 190 }; // px above the place of the bar: what stands below the photo

/** Before every start alone: what comes, and one question. Nothing runs here and nothing starts by itself. */
export function Start() {
  const [scene] = useState(sceneNow);
  const { activity, minutes } = useStore();
  const free = App.device === 'laptop' ? FREE.laptop : FREE.phone;
  return (
    <div className="today start" style={{ '--free': free + 'px' } as React.CSSProperties}>
      <Hero scene={scene} words={App.me && App.me.length < 11 ? `Ready,\n${App.me}?` : 'You\nready?'} free={free} />
      <div className="pad under">
        <div className="comes">
          <h2 className="d">{chosen(activity, minutes)}</h2>
          <ul>
            {ACTIVITY[activity].first.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <div className="yes">
          <MainButton text="I’m ready" carry onPress={(from) => go('workout', '', from)} />
          <div className="row">
            <Link onPress={() => go('today')}>Change it</Link>
            <Link onPress={backFromStart}>Back</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
