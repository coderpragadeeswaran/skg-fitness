import { useEffect, useState } from 'react';
import { App } from '../stage';
import { withPerson } from '../app/companion';
import { go } from '../app/nav';
import { useStore } from '../app/store';
import { together, type Post } from '../together';
import { Piece } from '../ui/Piece';

/** How everybody is doing today: a few posts, one at a time, then an end. "Move with me" starts the same workout. */
export function Wall() {
  const id = useStore((s) => s.choices.wall);
  const [posts, setPosts] = useState<Post[] | null>(null);

  useEffect(() => {
    // the first answer is shown. New posts wait for the next visit, so the page never jumps under your finger
    const off = together.posts((all) => setPosts((old) => old ?? all));
    const late = setTimeout(() => setPosts((old) => old ?? []), 700);
    return () => {
      off();
      clearTimeout(late);
    };
  }, []);

  App.onWall = (what: string, post: { id: string; who: string; text: string; real?: boolean }) => {
    if (what === 'move') {
      withPerson(post.who, post.real ? 'from the wall' : 'from the wall, sample');
      return go('workout');
    }
    if (what === 'post') return void together.post(post.text, App.me);
    if (!post.real) return undefined; // samples live only on this phone
    if (what === 'cheer') void together.cheer(post.id);
    if (what === 'report') void together.report(post.id);
    if (what === 'takeDown') void together.takeDown(post.id);
    return undefined;
  };
  if (!posts) return null;
  App.data.posts = [...App.lines.posts, ...posts];
  return <Piece kind="wall" id={id} />;
}
