import { App } from './app';
/* WHICH PHOTO IS ON WHICH PAGE. This is Praga's own list, chosen photo by photo. To move a photo, move its number here and nowhere else.
   A number is a photo with that number on the choosing page: 84 = public/photos/liked84.webp. The A photos have names. */
const A = {
  A1: 'ridge1',
  A3: 'tall03',
  A7: 'wide06',
  A9: 'det04',
  A11: 'ride03',
  A14: 'road02',
  A15: 'cut09',
  A22: 'dune1',
  A23: 'home01',
  A24: 'home02',
  A25: 'home03',
  A29: 'ride02',
  A32: 'tall06',
  A35: 'walk05',
  A37: 'wide03',
  A38: 'wide05',
  A41: 'wide02',
};
const photos = (list) => list.split(', ').map((x) => A[x] ?? 'liked' + x.padStart(2, '0'));

App.plan = {
  landing: photos('84, 85, 94, 2, 3, 10, 23, 25, 38, 49, 51, 52, A1, A3, A7, A9, A11, A14, A15, A22, A23, A25, A29, A32, A35, A37, A38'),
  home: photos('64, 75, 21, 37, 43, 50'),
  loading: photos('90, 5, 14, 22, 33, 45, 50, 53, A22'),
  exercise: photos('62, 89, 102, 119, 1, 38, 42, 45, 56, 57, 58, 60, A14, A24, A38'),
  greats: photos('63, 72, 77, 90, 94, 2, 3, 5, 14, 20, 22, 32, 33, 37, 49, 52, 60, A14, A41'),
  finish: photos('62, 64, 65, 76, 77, 82, 84, 89, 102, 119, 1, 6, 9, 11, 12, 21, 38, 42, 43, 45, 51, 53, A3, A7, A9, A11, A14, A23, A29, A35, A38'),
  wall: photos('72, 82, 10, 12, 20, 23, 25, 32, 35, A3, A7, A9, A14, A23, A24, A32, A35, A38'),
  friends: photos('35, 56, 57, A23, A29'),
};
