# Even

Do the same workout as a friend. Each your own way. Finish together.

Even is for people who are just starting. You exercise at home, walk or ride a bike, for 3, 6 or 10 minutes, with no equipment. A friend, anywhere in the world, starts and ends on the same second, in the version that fits them. Nobody is faster, and there is no score. If no friend is free, you go beside somebody's earlier workout, or alone.

No sign up, no install. On a laptop it shows as a phone. The whole window is a choice: **You**, **Settings**, **On a laptop**, or open the link with `?wide` at the end.

## Try it

1. Open the link and press **Go**.
2. For two people: **People**, **Invite somebody new**, send the link. Both pick what to do, both say yes, and it starts on both phones.
3. For more people: **People**, **Make a group**. For a streak: do something, then **People**, **Send a streak**.
4. Other colours and screens: **You**, **Settings**.

To see the end of a workout without doing all of it, open `?move=numeral&skip#/workout`.

## Run it

You need Node 22 or newer.

```bash
npm install
npm run dev      # the app. Without a server, rooms work between two windows of one browser
npm test         # the plan, the timing, the photo list, and the server rules
npm run build    # checks the types and builds into dist/
```

Rooms and the wall over the internet use [Convex](https://convex.dev):

```bash
npm run server   # asks you to sign in, then writes VITE_CONVEX_URL into .env.local
```

To put it online: import the repository in Vercel, set the build command to `npx convex deploy --cmd 'npm run build'`, and add `CONVEX_DEPLOY_KEY` in Vercel's settings. The key never goes into the code.

## How it works

**Meeting first.** Nobody is pulled into a workout. "Move with me" sends a request, and the other person says yes, later or not now. Then both pick: exercise, walk or ride. The same pick is a "Jinx!". Different picks: one changes, or both do their own. Then everybody is asked "Can we start?". If only some say yes, the others have five seconds, and it starts with those who did. All these rules are in one file without a database, `convex/meeting.ts`.

**Small things for two.** In a rest you can choose the next move of your friend, only from moves that fit them. One tap on "Breathe with me" stops both clocks for ten seconds, twice for each person. At the end both press for a high five. If one does not press, the finish card opens anyway.

**Cheers.** A friend who is not moving sees that you are, and taps Cheer. The voice in your ear says "Meera says: keep going!". Only the number of a line goes over the internet, so nobody can write anything else, and one friend can send one every 15 seconds.

**Walk and jog.** On a walk, "Add a jog" turns one minute in three into a slow jog. Your friend can keep walking: the parts have the same length, so you still finish together. Start slow.

**Groups.** A name, one admin, up to 20 members. The admin writes when and what, the others answer with a button. When the admin calls, the room opens and the same start rule counts.

**Streaks, only between two friends.** Friends say yes to each other first. Then they can send a picture with what they did today, taken now or one of our photos. The number goes up when both sent on the same date, each in their own time zone (`convex/streak.ts`). After a missed day it sleeps and goes on when both send again. `MISSED` in that file changes this in one word. A picture of your own is made small on the phone first, which also removes the place where it was taken. Only the two people can open it, it has no web address, and the server deletes it after 24 hours (`convex/friends.ts`).

**A wall for very many people.** A phone never gets the whole wall, only ten posts at a time, through an index. First people you know, then posts nobody answered yet, then the newest (`convex/wall.ts`). A test reads 3000 posts page by page and checks that none is missing and none comes twice.

**Staying together.** The server sends no video and counts nothing. It gives a room one start time. Each phone knows how far its own clock is from the server's clock (`src/together/live.ts`), and the workout is a fixed timeline (`src/workout/plan.ts`: 40 seconds move, 20 seconds rest). Same start and same timeline means the same second on both phones, also after a bad connection.

**Your own way.** Each kind of move has easier and harder versions (`src/workout/moves.ts`). Pressing Easier changes your figure, not the clock and not your friend.

**No guilt.** Three days a week. A day that did not happen moves on (`src/app/week.ts`). No points, no ranking, and a streak with a friend sleeps instead of ending.

**What is kept.** Your days and choices stay on your phone. The server keeps first names, rooms, friends, groups and the posts on the wall. A picture you send to a friend is deleted after 24 hours. No email, nothing about health.

## Where things are

| Folder | What |
|---|---|
| `src/pages` | One file for each page |
| `src/ui` | Buttons, the bar, how people are shown (`Crew.tsx`), loading and the words of the greats |
| `src/app` | Saved choices, the week, the addresses, facts and quotes |
| `src/workout` | Moves, timeline, clock, voice and beat |
| `src/together` | The line to the server: `live.ts` over the internet, `local.ts` runs the same server functions in the browser |
| `src/stage` | Drawing kit: themes, photos, words, the figure (WebGL) |
| `src/pieces` | Screens that can be swapped, one file for each version |
| `convex` | The server: `meeting.ts` and `streak.ts` are the rules, `rooms.ts`, `asks.ts`, `friends.ts`, `groups.ts` and `wall.ts` use them |
| `tests` | The tests |

**Small changes.** The name of the app: `src/app/name.ts`, one word for every place. Which photo is on which page: `src/stage/photoPlan.js` (a test checks that no photo is anywhere else). What the app starts with: `START` in `src/app/choices.ts`. Colours: `src/stage/themes.js`. Words: `src/stage/lines.js`. Moves: `src/workout/moves.ts`. Length of a move and a rest: the first lines of `src/workout/plan.ts`.

## Honest limits

- The four people on the People page and the first posts on the wall are samples, and the app says so.
- There are no accounts. You are known by your phone, so a new phone is a new person, and a group or a streak does not move with you.
- There are no push messages. Requests, invites and calls are seen while the app is open, or the next time it is opened.
- The screen has to stay on, also on a walk or a ride, because a web page stops when the phone locks. The app keeps it on and says so.
- Walks and rides count minutes, not distance or speed.
- The app does not see you. It cannot tell if you really move or do it right.
- The wall hides a post after two reports. There is no moderator.

Built with the help of AI tools. The AI notes that come with this project say what was asked, what was thrown away and what was fixed. Photos, fonts and other borrowed things: [CREDITS.md](CREDITS.md).
