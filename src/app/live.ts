/* Live sharing on this phone. A friend can watch your workout only when you switched it on for them (the rules are in convex/live.ts). */
import type { Session } from '../workout/session';
import { together, type Friend, type LiveNow } from '../together';
import { names } from './activity';
import { useInbox, useSheet } from './inbox';

/** The friends who may watch you. */
export const watchers = (friends: Friend[]) => friends.filter((f) => f.state === 'yes' && f.shows);
export const isLive = (f: Friend) => !!f.live && !f.live.done && f.live.until > together.now();
export const watchersText = (list: Friend[]) => names(list.map((f) => f.name));

const offline = () => useSheet.setState({ note: 'No connection. Nothing was changed. Try again in a moment.' });
export const startSharing = (f: Friend) => void together.sharing.share(f.phone, true).catch(offline);
/** Off again. It always asks once, because it often happens long after it was switched on. */
export const stopSharing = (f: Friend) =>
  useSheet.setState({
    sure: { text: `${f.name} can’t watch your workouts any more, also not the one that runs now. ${f.name} is not told, and you stay friends.`, yes: `Yes, stop for ${f.name}`, onYes: () => void together.sharing.share(f.phone, false).catch(offline) },
  });
export const stopForAll = () =>
  useSheet.setState({ sure: { text: 'Nobody can watch your workouts any more, also not the one that runs now. Nobody is told, and you all stay friends.', yes: 'Yes, stop for all', onYes: () => void together.sharing.stop().catch(offline) } });
export const endFriendship = (f: Friend) =>
  useSheet.setState({
    sure: {
      text: `You and ${f.name} are not friends any more. ${f.shows ? 'Live sharing stops at once. ' : ''}${f.days ? `Your ${f.days === 1 ? 'one day' : `${f.days} days`} together are gone. ` : ''}${f.name} is not told.`,
      yes: 'Yes, end it',
      onYes: () => void together.friend.remove(f.phone).catch(offline),
    },
  });

/** Runs beside a workout and says where it is, each time something changes. With nobody allowed to watch, nothing leaves the phone. */
export function tellWatchers(session: Session, minutes: LiveNow['minutes']): () => void {
  let last = '';
  let done = false;
  const say = () => {
    if (!watchers(useInbox.getState().friends).length) return void (last = '');
    const still = session.breath > 0 || (session.paused && !session.together);
    const now: LiveNow = { activity: session.activity, minutes, t: session.at, still, paused: session.paused, done, move: session.move.name };
    const news = JSON.stringify({ ...now, t: 0 });
    if (news === last) return;
    last = news;
    void together.sharing.say(now).catch(() => {});
  };
  const offs = [
    session.on('change', say),
    session.on('end', () => {
      done = true;
      say();
    }),
    useInbox.subscribe(say), // switched on or off in the middle
  ];
  say();
  return () => {
    offs.forEach((off) => off());
    if (!done && last) void together.sharing.say(null).catch(() => {});
  };
}
