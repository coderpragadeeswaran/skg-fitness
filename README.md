# Even

Do the same workout as a friend. Each your own way. Finish together.

Even is for people who are just starting. You exercise at home, walk or ride a bike, for 3 to 30 minutes, with no equipment. A friend, anywhere in the world, starts and ends on the same second, in the version that fits them. Nobody is faster, and there is no score. If no friend is free, you go alone, or beside a workout they really did earlier.

No sign up, no install. On a laptop it shows as a phone. The button **Full laptop view** beside it fills the window, **Phone view** in the bar goes back. A link with `?wide` at the end opens the full view directly.

## Try it

1. Open the link. The first time it starts with five quick questions, then up to five more that you can skip. From the second visit on it opens with a big button that says what comes, like **Start 10 min walk**. Then **Ready?** says in three lines what happens, and nothing runs before **I’m ready**.
2. Nobody around? **Today**, **Try it with Arun**. A practice friend goes through all of it with you: the request, the yes, both picking, the start, the workout and the high five. **People** has four of them, each does something else.
3. For two people: **People**, **Invite somebody new**, send the link. Both pick what to do, both say yes, and it starts on both phones. After that they stand on **Today** next to **Just me**.
4. For more people: **People**, **Make a group**. For a streak: do something, then **People**, **Send a streak**.
5. To let a friend watch you live: **People**, **Find somebody**, type their username, **Add friend**. When they said yes, press **Share live** under their name. To stop: **Stop**, and yes to "Are you sure?".
6. The questions again: **You**, **Change your answers**, or **Settings**, **Forget everything**.
7. Other colours and screens: **You**, **Settings**. There are eleven looks. The app opens in **Black and lime V**, the look of the design guide of the task. **Black and lime** has the same colours in our own design.

To see the end of a workout without doing all of it, open `?move=numeral&skip#/workout`.

## Run it

You need Node 22 or newer.

```bash
npm install
npm run dev      # the app. Without a server, rooms work between two windows of one browser
npm test         # the plan, the timing, the photo list, the practice friends and the server rules
npm run build    # checks the types and builds into dist/
```

Rooms and the wall over the internet use [Convex](https://convex.dev):

```bash
npm run server   # asks you to sign in, then writes VITE_CONVEX_URL into .env.local
```

To put it online: import the repository in Vercel, set the build command to `npx convex deploy --cmd 'npm run build'`, and add `CONVEX_DEPLOY_KEY` in Vercel's settings. The key never goes into the code.

## How it works

**Five questions, once.** Everybody answers them, also a phone that knew the app before (its days and friends stay). A username, the level, what you do most, how long, and one question that is different for a beginner, somebody in between and an expert. Then up to five more, each with a Skip. No question is asked without a use: `apply` in `src/app/questions.ts` says what each answer changes (the version of every move, activity, minutes, the days of the plan, quiet or loud), and a test checks that every answer changes something. The answers stay on the phone. Somebody who comes with an invite answers only the five and lands in that room. Nothing about weight, body, illness or age is asked.

**A username, but no login.** A name and a number, like maya45. The server gives each one to one phone only, also when two people press at the same moment. There is no password: it is how friends find you, not a key.

**Finding people.** By the whole username, or in the list of who has the app open now. In that list are only people who said they are 18 or over and said yes to being seen there, and only they can open it. One switch in **Settings**, **Who sees you**, takes you out at once. Saying 18 or over for another reason does not put anybody in the list. Nothing starts and nobody is added before the other person says yes.

**Live sharing, for each friend alone.** Being friends shows nobody your workout. You switch it on for one friend, and only that friend gets it from the server: which move, how far, paused or done. No video. The other phone knows the timeline, so it moves the same figure on the same second. While somebody can watch, your screen says who. Off again counts at once, also in the middle of a workout, and nobody is told. All of it is one file, `convex/live.ts`, and every look at a workout goes through one line, `shows` in `convex/pairs.ts`.

**Meeting first.** Nobody is pulled into a workout. "Move with me" sends a request, and the other person says yes, later or not now. Then both pick: exercise, walk or ride. The same pick is a "Jinx!". Different picks: one changes, or both do their own. Then everybody is asked "Can we start?". If only some say yes, the others have five seconds, and it starts with those who did. All these rules are in one file without a database, `convex/meeting.ts`.

**Practice friends.** Arun, Meera, Tomas and Amara are not real people, and the app says so wherever they are. They follow fixed steps: Arun picks the same as you (Jinx), Meera changes for you when you stay, Tomas changes in the same moment as you (swapped), Amara is late for the start and hops in. Everything else is real: the same pages and the same server functions, run in the memory of this window (`src/together/practice.ts`). So nothing of it reaches the server, and it works without internet. Groups, the wall, friends and streaks are for real people only: the practice line refuses every function that is not about a room, and the server knows no such phone. Tests check both.

**Small things for two.** In a rest you can choose the next move of your friend, only from moves that fit them. One tap on "Breathe with me" stops both clocks for ten seconds, twice for each person. At the end both press for a high five. If one does not press, the finish card opens anyway.

**Cheers.** A friend who watches you live taps Cheer. The voice in your ear says "Meera says: keep going!". Only the number of a line goes over the internet, so nobody can write anything else, and one friend can send one every 15 seconds.

**Walk and jog.** On a walk, "Add a jog" turns one minute in three into a slow jog. Your friend can keep walking: the parts have the same length, so you still finish together. Start slow.

**Groups.** A name, one admin, up to 20 members. The admin writes when and what, the others answer with a button. When the admin calls, the room opens and the same start rule counts.

**Streaks, only between two friends.** Friends say yes to each other first. Then they can send a picture with what they did today, taken now or one of our photos. The number goes up when both sent on the same date, each in their own time zone (`convex/streak.ts`). After a missed day it sleeps and goes on when both send again. `MISSED` in that file changes this in one word. A picture of your own is made small on the phone first, which also removes the place where it was taken. Only the two people can open it, it has no web address, and the server deletes it after 24 hours (`convex/friends.ts`).

**A wall for very many people.** A phone never gets the whole wall, only ten posts at a time, through an index. First people you know, then posts nobody answered yet, then the newest (`convex/wall.ts`). A test reads 3000 posts page by page and checks that none is missing and none comes twice.

**Staying together.** The server sends no video and counts nothing. It gives a room one start time. Each phone knows how far its own clock is from the server's clock (`src/together/live.ts`), and the workout is a fixed timeline (`src/workout/plan.ts`: 40 seconds move, 20 seconds rest). Same start and same timeline means the same second on both phones, also after a bad connection.

**Your own way.** Each kind of move has easier and harder versions (`src/workout/moves.ts`). Pressing Easier changes your figure, not the clock and not your friend.

**No guilt.** Three days a week, or the days you tap in the week on Today. A day that did not happen moves on (`src/app/week.ts`). No points, no ranking, and a streak with a friend sleeps instead of ending.

**What is kept.** Your days, answers and choices stay on your phone. The server keeps names, usernames, rooms, friends, groups and the posts on the wall. A picture you send to a friend is deleted after 24 hours. No email, nothing about health, no tracking. **Settings**, **Forget everything** deletes all of it, on the phone and on the server (`convex/forget.ts`): posts, pictures, friendships, requests, groups, rooms and the username. A group goes to the next member. A test looks through every table afterwards. Names, usernames and posts with a link, a mail address or a phone number are not taken.

## Where things are

| Folder | What |
|---|---|
| `src/pages` | One file for each page |
| `src/ui` | Buttons, the bar, how people are shown (`Crew.tsx`), loading and the words of the greats |
| `src/app` | Saved choices, the week, the addresses, facts and quotes |
| `src/workout` | Moves, timeline, clock, voice and beat |
| `src/together` | The line to the server: `live.ts` over the internet, `local.ts` runs the same server functions in the browser, `practice.ts` plays the practice friends |
| `src/stage` | Drawing kit: themes, photos, words, the figure (WebGL) |
| `src/pieces` | Screens that can be swapped, one file for each version |
| `convex` | The server: `meeting.ts` and `streak.ts` are the rules, `rooms.ts`, `asks.ts`, `friends.ts`, `live.ts`, `groups.ts` and `wall.ts` use them |
| `tests` | The tests |

**Small changes.** The name of the app: `src/app/name.ts`, one word for every place. Which photo is on which page: `src/stage/photoPlan.js` (a test checks that no photo is anywhere else). What the app starts with: `START` in `src/app/choices.ts`. Colours: `src/stage/themes.js`. Words: `src/stage/lines.js`. The first questions: `src/app/questions.ts`. Moves: `src/workout/moves.ts`. Length of a move and a rest: the first lines of `src/workout/plan.ts`.

## Honest limits

- The four practice friends are not real people, and the app says so. They follow fixed steps and know nothing about you.
- A new wall is empty until somebody writes. There are no made-up posts.
- There are no accounts. You are known by your phone, so a new phone is a new person, and a username, a group or a streak does not move with you.
- "18 or over" is what somebody says about themselves. The app cannot check it.
- There are no push messages. Requests, invites and calls are seen while the app is open, or the next time it is opened.
- The screen has to stay on, also on a walk or a ride, because a web page stops when the phone locks. The app keeps it on and says so.
- Walks and rides count minutes, not distance or speed.
- The app does not see you. It cannot tell if you really move or do it right.
- The wall hides a post after two reports. There is no moderator.
- Somebody who was blocked can come back as a new person, with a new browser or with "Forget everything". Without accounts the app cannot stop that.

Built with the help of AI tools. The AI notes that come with this project say what was asked, what was thrown away and what was fixed. Photos, fonts and other borrowed things: [CREDITS.md](CREDITS.md).
