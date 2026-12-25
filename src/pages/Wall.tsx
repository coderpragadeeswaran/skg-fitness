import { useEffect, useState } from 'react';
import { App } from '../stage';
import { withEarlier } from '../app/companion';
import { asAdult, moveWith } from '../app/inbox';
import { go } from '../app/nav';
import { useStore } from '../app/store';
import { together, type FeedPage } from '../together';
import { Piece } from '../ui/Piece';

/** Ten posts at a time, however many people write. The pages that were loaded stay while the app is open. */
let pages: FeedPage[] = [];
async function next() {
  const friends = useStore.getState().friends.map((f) => f.id);
  const page = await together.feed(friends.slice(0, 40), pages.at(-1));
  pages.push(page);
  const seen = new Set<string>();
  const posts = pages.flatMap((p) => p.posts).filter((p) => !seen.has(p.id) && seen.add(p.id)); // a friend's post can come again further down
  const real = posts.map((p) => ({ ...p, when: ago(p.at) }));
  App.data.posts = real.length ? real : App.lines.posts; // the samples are only there while nobody has written
  App.data.morePosts = !page.end;
}
function ago(at: number): string {
  const min = Math.max(0, (together.now() - at) / 60_000);
  if (min < 2) return 'just now';
  if (min < 60) return `${Math.floor(min)} min ago`;
  if (min < 48 * 60) return min < 120 ? '1 hour ago' : `${Math.floor(min / 60)} hours ago`;
  return `${Math.floor(min / 1440)} days ago`;
}

/** What everybody wrote: one person at a time in one big picture, swipe for the next. "Move with me" asks that person first. */
export function Wall() {
  const id = useStore((s) => s.choices.wall);
  const [there, setThere] = useState(false);

  useEffect(() => {
    let on = true;
    pages = []; // every visit begins with the newest
    const show = () => on && setThere(true);
    next().catch(() => {
      App.data.posts = App.lines.posts;
      App.data.morePosts = false;
    }).then(show);
    return () => void (on = false);
  }, []);

  App.onWall = (what: string, post: { id: string; who: string; text: string; real?: boolean; photo?: string }) => {
    if (what === 'move') {
      if (post.real) return asAdult(() => void moveWith({ post: post.id }, post.who));
      withEarlier(post.who, 'from the wall, sample');
      return go('ready', 'wall');
    }
    if (what === 'more') return next();
    if (what === 'post') return together.post(post.text, App.me, post.photo ?? '');
    if (!post.real) return undefined; // samples live only on this phone
    if (what === 'cheer') void together.cheer(post.id);
    if (what === 'report') void together.report(post.id);
    if (what === 'takeDown') void together.takeDown(post.id);
    return undefined;
  };
  if (!there) return null;
  return <Piece kind="wall" id={id} />;
}
