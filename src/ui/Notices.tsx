/* What others want from you, on a sheet over the page: one thing at a time, the most urgent first.
   It never comes up in the middle of a workout or while you meet somebody. */
import { useEffect, useRef } from 'react';
import { ing } from '../app/activity';
import { befriend, isNew, moveWith, sayYes, shut, useInbox, useSheet } from '../app/inbox';
import { endFriendship, startSharing, stopSharing } from '../app/live';
import { go, useNav, type PageName } from '../app/nav';
import { useStore } from '../app/store';
import { together } from '../together';
import { whenIs } from '../pages/Group';
import { nice, unlockSound } from '../workout/sound';
import { ShareSheet } from './Live';
import { Link, MainButton } from './parts';

const BUSY: PageName[] = ['landing', 'hello', 'workout', 'room', 'ready', 'onemove', 'done', 'streak', 'live'];
interface Notice {
  id: string;
  keep: boolean; // once seen, never again
  big: string;
  text: string;
  yes: string;
  onYes: () => void;
  more: { text: string; onPress?: () => void }[]; // small answers, each closes the notice
}

function useNotice(): Notice | null {
  const { asks, friends, groups, shut: seen } = useInbox();
  const { page, arg } = useNav();
  if (BUSY.includes(page)) return null;
  const list: Notice[] = [];
  for (const g of groups)
    if (g.joined && g.call && !g.admin)
      list.push({ id: 'call' + g.call.room, keep: true, big: `${g.name}, now`, text: `${g.from} calls the group. The room is open.`, yes: 'I’m coming', onYes: () => go('room', g.call!.room), more: [{ text: 'Not this time' }] });
  for (const a of asks)
    if (!a.mine && a.answer === 'open')
      list.push({
        id: a.id + a.at,
        keep: true,
        big: `${a.name}: move with me?`,
        text: `${isNew(a) ? 'You don’t know each other yet. ' : ''}${a.here ? `${a.name} is here now and waits for you.` : `${a.name} asked earlier and is not here right now.`} You both pick what to do, and nothing starts before you say yes.`,
        yes: 'Yes, let’s meet',
        onYes: () => sayYes(a),
        more: [
          { text: 'Later', onPress: () => void together.answer(a.id, 'later') },
          { text: 'Not now', onPress: () => void together.answer(a.id, 'no') },
          ...(isNew(a) ? [{ text: 'Block', onPress: () => void together.friend.block(a.phone) }] : []),
        ],
      });
  for (const a of asks)
    if (a.mine && a.answer === 'yes' && a.here)
      list.push({ id: a.id + 'yes' + a.at, keep: true, big: `${a.name} said yes`, text: `${a.name} is here now.`, yes: 'Go to the room', onYes: () => go('room', a.code), more: [{ text: 'Not now' }] });
  for (const f of friends) {
    if (f.state === 'asks')
      list.push({
        id: 'friend' + f.phone,
        keep: false,
        big: `${f.name}: friends?`,
        text: `${f.handle ? `This is ${f.handle}. ` : ''}Friends can send each other a picture of what they did and keep a streak. Your workouts stay yours: nobody watches live before you say so.`,
        yes: 'Yes, friends',
        onYes: () => befriend(f.phone),
        more: [{ text: 'No, thanks', onPress: () => void together.friend.remove(f.phone) }, { text: 'Later' }, { text: 'Block', onPress: () => void together.friend.block(f.phone) }],
      });
    if (f.state === 'yes' && f.send && !f.send.seen)
      list.push({ id: f.send.id, keep: true, big: `${f.name} sent you one`, text: f.sent ? 'So you both sent today.' : 'Look what they did today.', yes: 'See it', onYes: () => go('streak', f.send!.id), more: [{ text: 'Later' }] });
  }
  for (const g of groups) {
    if (page === 'group' && arg === g.code) continue;
    if (!g.joined)
      list.push({
        id: 'in' + g.code,
        keep: true,
        big: `Join ${g.name}?`,
        text: `${g.from} invites you to a group. ${g.from} says when, you say if you’re in.`,
        yes: 'Join the group',
        onYes: () => void together.group.join(g.code, useStore.getState().name || 'Someone').then(() => go('group', g.code)),
        more: [{ text: 'No, thanks', onPress: () => void together.group.leave(g.code) }],
      });
    else if (g.plan && g.coming === null)
      list.push({
        id: g.code + g.plan.said,
        keep: false, // comes back on the next visit until there is an answer
        big: whenIs(g.plan.at),
        text: `${g.name}, ${g.from}: ${ing(g.plan.activity)}, ${g.plan.minutes} minutes. ${g.plan.text}`,
        yes: 'I’m in',
        onYes: () => void together.group.coming(g.code, true),
        more: [{ text: 'Can’t this time', onPress: () => void together.group.coming(g.code, false) }, { text: 'Later' }],
      });
  }
  return list.find((n) => !seen.includes(n.id)) ?? null;
}

export function Notices() {
  const notice = useNotice();
  const { adult, note, who, share, sure } = useSheet();
  const pal = useInbox((s) => s.friends).find((f) => f.phone === who && f.state === 'yes');
  const id = notice?.id;
  const heard = useRef('');
  useEffect(() => {
    if (id && heard.current !== id && !useStore.getState().muted) nice();
    heard.current = id ?? '';
  }, [id]);

  if (sure) {
    const close = () => useSheet.setState({ sure: null });
    return (
      <Sheet big="Are you sure?" onClose={close}>
        <p>{sure.text}</p>
        <MainButton key={sure.yes} text={sure.yes} onPress={() => (close(), sure.onYes())} />
        <div className="row links">
          <Link onPress={close}>No, keep it</Link>
        </div>
      </Sheet>
    );
  }
  if (adult) {
    const close = () => useSheet.setState({ adult: null });
    return (
      <Sheet big="One thing first" onClose={close}>
        {adult.list ? (
          <p>This list is for 18 and over. You see who is here now, and they see you: your name and username, while you have the app open. You can switch it off in Settings.</p>
        ) : (
          <p>You don’t know each other yet. Meeting new people here is for 18 and over. They only see your name and a drawn figure, and there is no chat.</p>
        )}
        <MainButton
          text={adult.list ? '18 or over, show me too' : 'I am 18 or over'}
          onPress={() => {
            useStore.getState().set(adult.list ? { adult: true, listed: true } : { adult: true });
            close();
            adult.then();
          }}
        />
        <div className="row links">
          <Link onPress={close}>No, go back</Link>
        </div>
      </Sheet>
    );
  }
  if (note)
    return (
      <Sheet big="Not today" onClose={() => useSheet.setState({ note: '' })}>
        <p>{note}</p>
        <MainButton text="Ok" onPress={() => useSheet.setState({ note: '' })} />
      </Sheet>
    );
  if (share)
    return (
      <Sheet big="Share live with" onClose={() => useSheet.setState({ share: false })}>
        <ShareSheet />
      </Sheet>
    );
  if (pal) {
    const close = () => useSheet.setState({ who: '' });
    return (
      <Sheet big={pal.name} onClose={close}>
        <p>
          {pal.handle && `${pal.handle}. `}
          {pal.shows ? `${pal.name} can watch your workouts live.` : `${pal.name} can’t see your workouts.`} If you block {pal.name}, nothing comes through any more.
        </p>
        <MainButton text="Move with me" onPress={() => (close(), void moveWith({ phone: pal.phone }, pal.name))} />
        <div className="row links">
          <Link onPress={() => (pal.shows ? stopSharing(pal) : startSharing(pal))}>{pal.shows ? 'Stop sharing live' : 'Share live'}</Link>
          <Link onPress={() => (close(), endFriendship(pal))}>End the friendship</Link>
          <Link onPress={() => (close(), void together.friend.block(pal.phone))}>Block</Link>
        </div>
      </Sheet>
    );
  }
  if (!notice) return null;
  const close = () => shut(notice.id, notice.keep);
  return (
    <Sheet key={notice.id} big={notice.big} onClose={close}>
      <p>{notice.text}</p>
      <MainButton
        text={notice.yes}
        onPress={() => {
          unlockSound();
          close();
          notice.onYes();
        }}
      />
      <div className="row links">
        {notice.more.map((m) => (
          <Link
            key={m.text}
            onPress={() => {
              close();
              m.onPress?.();
            }}
          >
            {m.text}
          </Link>
        ))}
      </div>
    </Sheet>
  );
}

function Sheet({ big, children, onClose }: { big: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="leave notice" role="dialog" aria-label={big}>
      <button type="button" className="shade" aria-label="Close" onClick={onClose} />
      <div className="sheet">
        <p className="d">{big}</p>
        {children}
      </div>
    </div>
  );
}
