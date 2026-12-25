import { useState } from 'react';
import { App } from '../stage';
import { FINISHES, turnOf } from '../app/choices';
import { Piece } from '../ui/Piece';

/** The finish card: another picture and another line every time. "Two places" only when somebody was beside you, and not after a ride: its photos have no bike. */
export function Done() {
  const [id] = useState(() => {
    const next = turnOf('finish', FINISHES);
    return next === 'twoplaces' && (!App.data.done?.friend || App.data.done.kind === 'ride') ? turnOf('finish', FINISHES) : next;
  });
  return <Piece kind="finish" id={id} />;
}
