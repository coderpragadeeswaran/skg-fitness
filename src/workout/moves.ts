/* The moves. Every family has versions from softer to stronger. They all go down and up on the same beat,
   so a wall push-up and a floor push-up start together and stop together. */

export type Motion = 'squat' | 'lunge' | 'wallpush' | 'kneepush' | 'pushup' | 'bridge' | 'plank' | 'climb' | 'run' | 'walk' | 'stretch' | 'stand';

export interface Version {
  name: string;
  motion: Motion;
  /** What the voice says before the move: the name and one plain help. */
  help: string;
  /** Seconds for one loop, when it is not the shared 3.2. */
  pace?: number;
  floor?: boolean; // hands, knees or back on the floor
  loud?: boolean; // the neighbours below can hear it
  wide?: boolean; // hard to do in jeans
}

export type Family = 'reach' | 'legs' | 'push' | 'step' | 'core' | 'stroll' | 'pace' | 'roll' | 'pedal';

export const FAMILIES: Record<Family, Version[]> = {
  reach: [{ name: 'Big stretch', motion: 'stretch', help: 'Arms up, slowly. Then let them fall.' }],
  legs: [
    { name: 'Squat', motion: 'squat', help: 'Sit back like there is a chair. Only as low as it feels good.' },
    { name: 'Lunge', motion: 'lunge', help: 'One long step back, then the other leg.', wide: true },
  ],
  push: [
    { name: 'Wall push-up', motion: 'wallpush', help: 'Hands on the wall. Lean in, push away.' },
    { name: 'Knee push-up', motion: 'kneepush', help: 'Hands and knees on the floor. Go down, push up.', floor: true },
    { name: 'Push-up', motion: 'pushup', help: 'Hands and feet on the floor. One straight line.', floor: true },
  ],
  step: [
    { name: 'March', motion: 'run', pace: 1.6, help: 'Walk on the spot, knees up. Quiet feet.' },
    { name: 'Run on the spot', motion: 'run', pace: 0.8, help: 'Light and quick, on the spot.', loud: true },
  ],
  core: [
    { name: 'Bridge', motion: 'bridge', help: 'Lie on your back, feet on the floor. Lift your hips.', floor: true, wide: true },
    { name: 'Plank', motion: 'plank', help: 'On your elbows and toes. Just hold.', floor: true },
    { name: 'Slow climb', motion: 'climb', help: 'Hands on the floor. One knee forward, then the other.', floor: true, wide: true },
  ],
  // on the way: the voice does the work, the screen is only for a short look
  // a walk is two minutes easy, one minute `pace`. That minute is quicker steps, or a slow jog
  stroll: [{ name: 'Easy walk', motion: 'walk', pace: 1.2, help: 'No hurry. You can talk and breathe.' }],
  pace: [
    { name: 'A bit quicker', motion: 'walk', pace: 1, help: 'Longer steps, arms along.' },
    { name: 'Slow jog', motion: 'run', pace: 0.9, help: 'Start slow. If you can still talk, it is right.' },
  ],
  roll: [
    { name: 'Roll along', motion: 'stand', help: 'Light gear, easy legs.' },
    { name: 'Easy ride', motion: 'stand', help: 'Steady, you can still talk.' },
  ],
  pedal: [
    { name: 'A bit more', motion: 'stand', help: 'Legs a little quicker, if the road is free.' },
    { name: 'Push a bit', motion: 'stand', help: 'One gear up, if the road is free.' },
  ],
};

/** The move with this name, or undefined. */
export const moveNamed = (name: string): Version | undefined => Object.values(FAMILIES).flat().find((v) => v.name === name);

/** The version a new person starts with: the softest one. */
export const START_LEVEL = 0;

export interface Room {
  quiet: boolean; // somebody sleeps next door
  standing: boolean; // nothing on the floor
  clothes: boolean; // jeans are fine
}
export const NO_LIMITS: Room = { quiet: false, standing: false, clothes: false };

export function allowed(v: Version, room: Room): boolean {
  return !(room.quiet && v.loud) && !(room.standing && v.floor) && !(room.clothes && (v.wide || v.floor));
}

/** The versions that fit the room today. When a family has none, a stretch takes its place. */
export function versionsFor(family: Family, room: Room): Version[] {
  const fit = FAMILIES[family].filter((v) => allowed(v, room));
  return fit.length ? fit : FAMILIES.reach;
}
