# Even

Do the same workout as a friend. Each your own way. Finish together.

Even is for people who are just starting. You press Go and move for 3, 6 or 10 minutes at home, with no equipment. A friend, anywhere in the world, gets the same move on the same second, in the version that fits them. Nobody is faster, and there is no score. If no friend is free, you go beside somebody's earlier workout, or alone.

No sign up, no install. On a laptop it shows as a phone. The whole window is a choice: **You**, **Settings**, **On a laptop**, or open the link with `?wide` at the end.

## Try it

1. Open the link and press **Go**.
2. For two people: **People**, **Invite a friend**, send the link, **Start together**.
3. Other colours and screens: **You**, **Settings**.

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

**Staying together.** The server sends no video and counts nothing. It gives a room one start time. Each phone knows how far its own clock is from the server's clock (`src/together/live.ts`), and the workout is a fixed timeline (`src/workout/plan.ts`: 40 seconds move, 20 seconds rest). Same start and same timeline means the same second on both phones, also after a bad connection.

**Your own way.** Each kind of move has easier and harder versions (`src/workout/moves.ts`). Pressing Easier changes your figure, not the clock and not your friend.

**No guilt.** Three days a week. A day that did not happen moves on (`src/app/week.ts`). There is no streak to lose.

**What is kept.** Your days and choices stay on your phone. The server keeps rooms with first names, and the posts on the wall. No email, no photos, nothing about health.

## Where things are

| Folder | What |
|---|---|
| `src/pages` | One file for each page |
| `src/ui` | Buttons, the bar, how people are shown (`Crew.tsx`), loading and the words of the greats |
| `src/app` | Saved choices, the week, the addresses, facts and quotes |
| `src/workout` | Moves, timeline, clock, voice and beat |
| `src/together` | Rooms and wall: `live.ts` over the internet, `local.ts` without a server |
| `src/stage` | Drawing kit: themes, photos, words, the figure (WebGL) |
| `src/pieces` | Screens that can be swapped, one file for each version |
| `convex` | The server |
| `tests` | The tests |

**Small changes.** The name of the app: `src/app/name.ts`, one word for every place. Which photo is on which page: `src/stage/photoPlan.js` (a test checks that no photo is anywhere else). What the app starts with: `START` in `src/app/choices.ts`. Colours: `src/stage/themes.js`. Words: `src/stage/lines.js`. Moves: `src/workout/moves.ts`. Length of a move and a rest: the first lines of `src/workout/plan.ts`.

## Honest limits

- The four people on the People page and the first posts on the wall are samples, and the app says so.
- The app does not see you. It cannot tell if you really move or do it right.
- The wall hides a post after two reports. There is no moderator.

Built with the help of AI tools. The AI notes that come with this project say what was asked, what was thrown away and what was fixed. Photos, fonts and other borrowed things: [CREDITS.md](CREDITS.md).
