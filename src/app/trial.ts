/* For trying things out: values in the address win over the saved choices on this visit.
   ?theme=skg&move=shadow&wall=onesky&landing=ridge&finish=floor&load=off&greats=off&scene=ridge&skip   (skip = the last 8 seconds of a workout) */
const asked = new URLSearchParams(location.search);
export const trial = (key: string): string | null => asked.get(key);
