/* The people who are always there, so nobody has to begin alone. They are invented and the app says so: "sample". */
export interface Sample {
  id: string;
  name: string;
  city: string;
  doing: string;
  earlier: string; // when they did today's workout
  photo: string;
  state: 'now' | 'moving' | 'earlier' | 'away';
}
export const SAMPLES: Sample[] = [
  { id: 'arun', name: 'Arun', city: 'Chennai', doing: 'before his bus', earlier: '7:10', photo: 'ride01', state: 'earlier' },
  { id: 'meera', name: 'Meera', city: 'Pune', doing: 'while the tea boils', earlier: '6:40', photo: 'walk04', state: 'earlier' },
  { id: 'tomas', name: 'Tomas', city: 'Lisbon', doing: 'after the night shift', earlier: '5:55', photo: 'walk02', state: 'earlier' },
  { id: 'amara', name: 'Amara', city: 'Lagos', doing: 'in the kitchen', earlier: '6:15', photo: 'wide01', state: 'earlier' },
];
