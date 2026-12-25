import { useState } from 'react';
import { App } from '../stage';
import { chosen } from '../app/activity';
import { useStore } from '../app/store';
import { LANDINGS, turnOf } from '../app/choices';
import { Piece } from '../ui/Piece';

/** The first screen: another one on every visit. The big button says what comes and leads to "Ready?", "Look around" opens Today. */
export function Landing() {
  const { activity, minutes } = useStore.getState();
  App.data.goWords = `Start ${chosen(activity, minutes)}`;
  const [id] = useState(() => turnOf('landing', LANDINGS));
  return <Piece kind="landing" id={id} />;
}
