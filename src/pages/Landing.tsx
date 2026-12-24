import { useState } from 'react';
import { LANDINGS, turnOf } from '../app/choices';
import { Piece } from '../ui/Piece';

/** The first screen: another one on every visit. "Go" starts at once, "Look around" opens Today. */
export function Landing() {
  const [id] = useState(() => turnOf('landing', LANDINGS));
  return <Piece kind="landing" id={id} />;
}
