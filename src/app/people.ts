/* The people who are always there, so nobody has to begin alone. They are invented and the app says so: "sample". */
export interface Sample {
  id: string; // also the name of the printed portrait, public/people/<id>.webp
  name: string;
  city: string;
  zone: string; // for the time and the sky over that city
  doing: string;
  earlier: string; // when they did today's workout
  photo: { id: string; x: number; y: number; zoom: number }; // x, y = the point of the photo (0 to 1) that stays in the middle
}
export const SAMPLES: Sample[] = [
  { id: 'arun', name: 'Arun', city: 'Chennai', zone: 'Asia/Kolkata', doing: 'before his bus', earlier: '7:10', photo: { id: 'ride02', x: 0.52, y: 0.42, zoom: 1.25 } },
  { id: 'meera', name: 'Meera', city: 'Pune', zone: 'Asia/Kolkata', doing: 'while the tea boils', earlier: '6:40', photo: { id: 'liked57', x: 0.42, y: 0.42, zoom: 1.2 } },
  { id: 'tomas', name: 'Tomas', city: 'Lisbon', zone: 'Europe/Lisbon', doing: 'after the night shift', earlier: '5:55', photo: { id: 'home01', x: 0.55, y: 0.55, zoom: 1.15 } },
  { id: 'amara', name: 'Amara', city: 'Lagos', zone: 'Africa/Lagos', doing: 'in the kitchen', earlier: '6:15', photo: { id: 'liked56', x: 0.55, y: 0.55, zoom: 1.05 } },
];

/** Somebody on the People page: a sample, or a real friend. Real friends have no photo here, only their name. */
export interface Face {
  id: string;
  name: string;
  sample?: Sample;
  line: string; // what stands under the name
  call: string; // what a tap does, "Go with Arun"
  at?: number; // a friend: when you last moved together
  onGo: () => void;
}
