import { App } from './app';
/* Every line the app says. Written like a friend who texts you: short, clear, by your name.
   Form:  key: { n:[lines with the name], f:[the same lines without a name] }   n[0] belongs to f[0], n[1] to f[1] ...
   Vars:  {me} your name   {friend} a friend who is really there   {city}   {time} like 18:40   ({who} {when} only in greats.by)
   \n     a wished line break. In land.ride.big every \n is the next sign on the street.
          In land.steps.big every \n is the next step: the first line is the LOWEST step.
          In land.daylight.big the first line is for the light half, the second for the dark half.
   Rules: the name only once per screen (if it is in land.big, take land.sub, which never has it).
          No full stop at the end. Never the word "missed", no counting, no praise, no "first".
          Buttons (act.*) never have the name and keep under 18 letters.
   Longer notes: findings/voice.md. All lines in one table: findings/lines-sheet.md */
(function () {
  // the same words with and without a name
  const same = (...a) => ({ n: a, f: a });

  App.lines = {

  /* ---------- today ---------- */
  'home.hello': {
    n: ["Hey {me}, 10 min. You in?", "Tiny side quest, {me}? 10 min", "{me}, what are we doing today?", "Hey {me}, how’s it going?", "Quick one today, {me}?", "{me}, shoes on?", "Oh good, you’re here, {me}", "Hi {me}. Walk, stretch, something else?"],
    f: ["Hey, 10 min. You in?", "Tiny side quest? 10 min", "What are we doing today?", "Hey, how’s it going?", "Quick one today?", "Shoes on?", "Oh good, you’re here", "Hi. Walk, stretch, something else?"] },
  // needs {friend}: only when that friend is on
  'home.invite': {
    n: ["{me}, {friend}’s on. Joining?", "Hey {me}, {friend} is on at {time}. You in?", "{friend} is going at {time}. Coming, {me}?", "{friend} is in for {time}. You too, {me}?", "{me}, go with {friend} at {time}?"],
    f: ["{friend}’s on. Joining?", "Hey, {friend} is on at {time}. You in?", "{friend} is going at {time}. Coming?", "{friend} is in for {time}. You too?", "Go with {friend} at {time}?"] },
  'home.alone': {
    n: ["Just you and your music today, {me}", "Solo today, {me}? Also good", "{me}, pick a song and start", "All yours today, {me}. Start when you like"],
    f: ["Just you and your music today", "Solo today? Also good", "Pick a song and start", "All yours today. Start when you like"] },
  'home.place': {
    n: ["Saved you a spot, {me}", "This spot’s yours, {me}", "{me}, that one’s yours", "Room for you here, {me}"],
    f: ["Saved you a spot", "This spot’s yours", "That one’s yours", "Room for you here"] },
  // above the next days (Tue, Thu, Sun)
  'home.next': {
    n: ["Up next, {me}", "Later this week, {me}", "What’s next, {me}?"],
    f: ["Up next", "Later this week", "What’s next?"] },
  // one session with its time
  'home.time': {
    n: ["Next one’s at {time}, {me}", "Free at {time}, {me}?", "{time} today. Works for you, {me}?", "{me}, see you at {time}?", "{time}, if you feel like it, {me}"],
    f: ["Next one’s at {time}", "Free at {time}?", "{time} today. Works for you?", "See you at {time}?", "{time}, if you feel like it"] },
  // small words for corners, labels and the moment after joining
  'home.solo': same("Just you", "You and a song", "Solo today"),
  'home.ask': same("You in?", "You coming?", "Free then?"),
  'home.in': {
    n: ["Gotcha, {me}", "You’re in, {me}", "See you there, {me}"],
    f: ["Gotcha", "You’re in", "See you there"] },
  // needs {friend} and the {time} of the earlier session
  'alone.earlier': {
    n: ["{friend} did this at {time}. Go with them, {me}?", "{friend} moved at {time}. Want company, {me}?", "{friend} was on at {time}. Same one, {me}?"],
    f: ["{friend} did this at {time}. Go with them?", "{friend} moved at {time}. Want company?", "{friend} was on at {time}. Same one?"] },

  /* ---------- buttons. Take the top one when a button must stay the same ---------- */
  'act.join':   same("Join {time}", "I’m in", "Count me in"),
  'act.joined': same("You’re in", "See you at {time}", "Gotcha, {time}"),
  'act.undo':   same("Can’t make it", "Not today", "Change of plan"),
  'act.start':  same("Start", "Let’s go", "I’m ready"),
  'act.leave':  same("Leave", "Got to go", "Stop here"),
  'act.try':    same("Try 10 min", "Ok, 10 min", "Fine, 10 min", "Let’s try it"),
  'act.again':  same("One more", "Same again", "Do it again"),
  // before the press, after the press. Any "before" also fits any "after"
  'click.pairs': [["Join {time}", "You’re in"], ["I’m in", "See you at {time}"], ["Count me in", "Gotcha, {time}"], ["Save my spot", "It’s yours"]],

  /* ---------- landing page, any picture ---------- */
  'land.big': {
    n: ["{me},\nyou in?", "10 min,\n{me}?", "You coming,\n{me}?", "Same time,\n{me}?", "Wait for me,\n{me}", "Side quest,\n{me}?"],
    f: ["You in?", "10 min?", "You coming?", "Same time?", "Wait for me", "Side quest?"] },
  // what the app does, in one sentence
  'land.sub': same(
    "Work out with a friend or someone new, each at your own pace, and finish together",
    "Do the same workout as your friend, at your own pace, and finish together",
    "Walk, ride or stretch at the same time as a friend, and finish together",
    "You move here, a friend moves somewhere else, and you finish together"),
  // the moment under the first screen: two figures, one beat
  'land.more.beat': same("One at the wall, one on the floor. Same 40 seconds", "Your push-up can look different. You still finish together", "You don’t have to do the same thing. Just at the same time"),
  // the photo turns into the moving figure
  'land.more.see': same("This is all they see. No face, no room", "They get a figure that moves like you. That’s it", "You can wear pyjamas. They only see this"),
  // the week that moves
  'land.more.moves': same("Exams, rain, family dinner. The plan just moves", "Busy week? The plan moves with you", "Life happens. Your plan goes to the next free day"),

  /* ---------- landing page, one set for each version ---------- */
  'land.reel.big': {
    n: ["{me},\nyou in?", "Your turn,\n{me}?", "You next,\n{me}?", "10 min,\n{me}?", "Let’s go,\n{me}"],
    f: ["You in?", "Your turn?", "You next?", "10 min?", "Let’s go"] },
  'land.reel.sub': same("Work out with a friend or someone new, each at your own pace, and finish together", "Walk, ride or stretch at the same time as a friend, and finish together", "A friend moves there, you move here, and you finish together"),
  'land.reel.more': same("A street, a bike, a bedroom floor. All the same workout", "Your friend can be anywhere in these pictures", "Pick a friend, pick a time, go"),
  'land.reel.hint': same("Swipe for the next one", "Next one", "There’s more"),

  // words in the sky, the evening can be dragged
  'land.roof.big': {
    n: ["Golden hour,\n{me}?", "Nice out,\n{me}", "Fresh air,\n{me}?", "{me},\ncome outside", "Out at {time},\n{me}?"],
    f: ["Golden hour?", "Nice out", "Fresh air?", "Come outside", "Out at {time}?"] },
  'land.roof.sub': same("Go out at the same time as a friend, each your own way, and finish together", "Pick one time with a friend, move wherever you are, and finish together", "You go out here, your friend goes out there, and you finish together"),
  'land.roof.more': same("One at the wall, one on the floor. Same 40 seconds", "Too dark out? It works at home too", "Your push-up can look different. You still finish together"),
  'land.roof.hint': same("Pull the evening", "Drag the sky", "Go on, make it later"),

  // an excuse in the carpet. Brush one word away and it is a yes: rub = that word, left = what stays, after = the answer
  'land.carpet.pairs': [
    { big: "not today",          rub: "not",   left: "today",       after: { n: "Today it is, {me}. 10 min?",      f: "Today it is. 10 min?" } },
    { big: "maybe not",          rub: "not",   left: "maybe",       after: { n: "Maybe is fine, {me}. 10 min?",    f: "Maybe is fine. 10 min?" } },
    { big: "so not ready",       rub: "not",   left: "so ready",    after: { n: "Ok {me}, 10 min then",            f: "Ok, 10 min then" } },
    { big: "don’t\nwait for me", rub: "don’t", left: "wait for me", after: { n: "Of course, {me}. You start together", f: "Of course. You start together" } },
    { big: "not my thing",       rub: "not",   left: "my thing",    after: { n: "Could be, {me}. 10 min?",         f: "Could be. 10 min?" } },
    { big: "not now",            rub: "not",   left: "now",         after: { n: "Now works, {me}. 10 min?",        f: "Now works. 10 min?" } },
    { big: "it’s not\nfor me",   rub: "not",   left: "it’s for me", after: { n: "Walk, ride, stretch. You pick, {me}", f: "Walk, ride, stretch. You pick" } }
  ],
  'land.carpet.big': same("not today", "maybe not", "so not ready", "don’t\nwait for me", "not my thing", "not now", "it’s not\nfor me"),
  'land.carpet.sub': {
    n: ["Same, {me}. But 10 min with a friend, your own way, and you finish together?", "Happens, {me}. Do 10 min with a friend, each your own way, finish together", "Fair, {me}. It’s 10 min, at your own pace, and a friend finishes with you"],
    f: ["Same, honestly. But 10 min with a friend, your own way, and you finish together?", "Happens. Do 10 min with a friend, each your own way, finish together", "Fair. It’s 10 min, at your own pace, and a friend finishes with you"] },
  'land.carpet.more': same("You can wear pyjamas. They only see this", "This is all they see. No face, no room", "No one sees the carpet, promise"),
  'land.carpet.hint': same("Rub it away", "Go on, wipe it", "One word is too much here"),

  // signs that pass behind the rider
  'land.ride.big': {
    n: ["Hey {me}\ngoing far?\n10 min\nthen home", "10 min out\n10 min back\nsnacks, {me}?", "One more street\nok, one more\n{me}, last one", "Left or right?\nyou pick, {me}\nno rush", "{me}, you in?\nbring a friend\nor don’t\nstill 10 min"],
    f: ["Hey\ngoing far?\n10 min\nthen home", "10 min out\n10 min back\nsnacks?", "One more street\nok, one more\nok, last one", "Left or right?\nyou pick\nno rush", "You in?\nbring a friend\nor don’t\nstill 10 min"] },
  'land.ride.sub': same("Ride, walk or run while a friend does it somewhere else, and finish together", "You ride here, a friend rides there, and you both stop at the same second", "Ride at the same time as a friend who lives far away, and finish together"),
  'land.ride.more': same("No bike? Walk. You still finish together", "Your friend can walk the dog. That counts too", "Different streets, same 20 min"),
  'land.ride.hint': same("Drag to go faster", "Push the street", "Let go to roll out"),

  // old paint on a wall, touch fills the cracks
  'land.cracks.big': {
    n: ["Push here,\n{me}", "{me}\nwas here", "{me},\nthat counts", "Lean on it,\n{me}"],
    f: ["Push here", "I was here", "That counts", "Lean on it"] },
  'land.cracks.sub': same("Wall push-up or floor push-up, you and your friend finish together", "One of you at the wall, one on the floor, and you finish at the same second", "Any wall works: do it at the same time as a friend, and finish together"),
  'land.cracks.more': same("Exams, rain, family dinner. The plan just moves", "Busy week? The plan moves with you", "Life happens. Your plan goes to the next free day"),
  'land.cracks.hint': same("Touch the wall", "Fill the cracks", "There’s colour in there"),

  // paint on the road under your feet
  'land.lane.big': {
    n: ["Start here,\n{me}", "{me},\nthis way", "Shoes on,\n{me}?", "To the corner,\n{me}?", "Right here,\n{me}"],
    f: ["Start here", "This way", "Shoes on?", "To the corner?", "Right here"] },
  'land.lane.sub': same("You start here, your friend starts where they are, and you both finish together", "Walk your own street while a friend walks theirs, and finish together", "Walk, run or ride at the same time as a friend, and finish together"),
  'land.lane.more': same("They see a shadow that moves like you. That’s it", "This is all they see. No face, no street", "Only your shadow goes online"),
  'land.lane.hint': same("Move the sun", "Turn your shadow", "Drag the light"),

  // written with a finger on a steamed window
  'land.fog.big': {
    n: ["Hi {me}", "{me},\noutside?", "Knock knock,\n{me}", "{me}?", "Hey {me},\n10 min?"],
    f: ["Hi", "Outside?", "Knock knock", "You there?", "10 min?"] },
  'land.fog.sub': same("Someone is out already: go at the same time, your own way, and finish together", "Go out or stay in, move at the same time as a friend, and finish together", "Move at the same time as someone out there, and finish together"),
  'land.fog.more': same("Nobody sees in. They only get a figure that moves like you", "This is all they see. No face, no room", "Raining? Stay in. You still go together"),
  'land.fog.hint': same("Wipe the glass", "Who’s out there?", "Use your finger"),

  // two people, two places, one time
  'land.ridge.big': {
    n: ["Halfway,\n{me}?", "See you there,\n{me}", "{me}\nand who?", "Same time,\n{me}?"],
    f: ["Halfway?", "See you there", "You and who?", "Same time?"] },
  'land.ridge.sub': same("You are here, your friend is there, you start together and finish together", "Do the same workout as a friend who is somewhere else, and finish together", "Pick a time with a friend who is far away, move, and finish together"),
  'land.ridge.more': same("You don’t have to do the same thing. Just at the same time", "Monday is full? The plan moves to Tuesday", "Your friend can be in a park, you can be in the kitchen"),
  'land.ridge.hint': same("Drag the evening", "Pull the sun down", "Bring them together"),

  // light half, dark half
  'land.daylight.big': {
    n: ["Morning, {me}\nnight here", "Good morning, {me}\ngood night", "Late for you,\n{me}?", "Day or night,\n{me}?"],
    f: ["Your morning\nmy night", "Good morning\ngood night", "Late for you?", "Day or night?"] },
  'land.daylight.sub': same("Work out with a friend in another time zone, and finish at the same second", "Their morning, your evening, the same 10 min, and you finish together", "Someone is awake somewhere: move at the same time, and finish together"),
  'land.daylight.more': same("Breakfast there, dinner here, same 40 seconds", "One in socks, one in the sun, same beat", "They say good morning, you say good night"),
  'land.daylight.hint': same("Turn the day", "Drag the light", "Who’s awake?"),

  // one line on each step, read from the lowest step up
  'land.steps.big': {
    n: ["{me}, 10 min?\n9 is fine\nok, 5\njust the stairs then\nthese stairs\nyou just did them",
        "{me}, call a friend\nstart walking\ntell them to walk too\nkeep talking\nthat’s it\nthat’s the app",
        "Hey {me}\nelevator is broken\nso, stairs\nok\nnot that bad\none more\noh, nice view",
        "Hey {me}\none step\nthen one more\nphone away\nlook up\nhi"],
    f: ["10 min?\n9 is fine\nok, 5\njust the stairs then\nthese stairs\nyou just did them",
        "Call a friend\nstart walking\ntell them to walk too\nkeep talking\nthat’s it\nthat’s the app",
        "Elevator is broken\nso, stairs\nok\nnot that bad\none more\noh, nice view",
        "Hey\none step\nthen one more\nphone away\nlook up\nhi"] },
  'land.steps.sub': same("Stairs, a walk, a stretch: do it at the same time as a friend, and finish together", "Move at the same time as a friend, each at your own pace, and finish together", "You take these stairs, your friend takes theirs, and you finish together"),
  'land.steps.more': same("In May: 2nd floor, then a break. Now: the 5th", "Exams, rain, family dinner. The plan just moves", "You don’t have to do the same thing. Just at the same time"),
  'land.steps.hint': same("Scroll up the stairs", "One step at a time", "Keep going up"),

  /* ---------- your name ---------- */
  'name.ask': {
    n: ["Still {me}?", "New name, {me}?", "What do we call you now, {me}?"],
    f: ["Hey, what do we call you?", "What do your friends call you?", "So, who’s this?"] },
  'name.hint': same("A nickname is fine. So is Boss", "Whatever your friends call you", "Only so we can say hi. Change it any time"),
  'name.done': {
    n: ["Gotcha, {me}", "Hey {me}. Good name", "Ok {me}, let’s go"],
    f: ["Gotcha", "No name, no problem", "Fine, stay a mystery"] },

  /* ---------- after some days away. Glad, and not a word about the days ---------- */
  'back.hello': {
    n: ["Good to see you, {me}. Quick one?", "There you are, {me}", "Oh hey {me}, good timing", "{me}! Something small today?", "Hey {me}. 5 min or 10?"],
    f: ["Good to see you. Quick one?", "There you are", "Oh hey, good timing", "Hey! Something small today?", "Hey. 5 min or 10?"] },

  /* ---------- people ---------- */
  'people.title': {
    n: ["{me}, look who’s on", "Your people, {me}", "With who today, {me}?"],
    f: ["Look who’s on", "Your people", "With who today?"] },
  'people.hidden': same("Photos open when you both say yes", "No photo until you both say yes", "You both say yes, then you see a photo"),
  'people.see': same("They see a moving figure, not you", "This is all they see. No face, no room", "Others see a figure that moves like you"),

  /* ---------- moving together ---------- */
  'session.start': {
    n: ["Ok {me}, here we go", "Phone down, {me}. We’re starting", "Here we go, {me}. No rush"],
    f: ["Ok, here we go", "Phone down. We’re starting", "Here we go. No rush"] },
  // needs {friend}
  'session.with': {
    n: ["{me}, {friend} is ready too. Here we go", "{me}, you and {friend}. Go", "{me}, same start as {friend}. Go"],
    f: ["{friend} is ready too. Here we go", "You and {friend}. Go", "Same start as {friend}. Go"] },
  'session.own': same("Same time, each your own version", "Wall, knees or floor, it’s the same workout", "Pick your version. You still finish together"),
  'session.last5': {
    n: ["Last five, {me}", "Five more, {me}", "{me}, five and done"],
    f: ["Last five", "Five more", "Five and done"] },
  'session.end': {
    n: ["Done, {me}. How was it?", "That’s it, {me}. Sit down a bit", "We’re done, {me}. Water?"],
    f: ["Done. How was it?", "That’s it. Sit down a bit", "We’re done. Water?"] },
  // needs {friend}
  'session.together': {
    n: ["You and {friend}, same second", "{me}, {friend} is done too. Say hi?", "Done, both of you"],
    f: ["You and {friend}, same second", "{friend} is done too. Say hi?", "Done, both of you"] },
  // needs {friend} and the {time} of the earlier session
  'session.earlier': same("{friend}, {time} today, right next to you", "That’s {friend} at {time} today. Go with them", "{friend} did this one at {time}"),
  // you leave before the end
  'session.bye': {
    n: ["All good, {me}. See you", "Fair. See you, {me}", "Gotcha, {me}. Later then"],
    f: ["All good. See you", "Fair. See you", "Gotcha. Later then"] },

  /* ---------- the wall ---------- */
  'wall.title': {
    n: ["{me}, see how everyone’s doing", "What kind of day was it, {me}?", "Some honest days, {me}"],
    f: ["How’s everyone doing?", "What kind of day was it?", "Some honest days"] },
  'wall.write': {
    n: ["How did it go, {me}?", "Good day or bad day, {me}?", "Write it like a text, {me}"],
    f: ["How did it go?", "Good day or bad day?", "Write it like a text"] },
  'wall.cheer': same("I’m with you", "Same here", "Felt that"),
  'wall.cheered': {
    n: ["Sent. They’ll see it", "Gotcha, {me}. It’s with them now", "They’ll see it. Thanks, {me}"],
    f: ["Sent. They’ll see it", "Gotcha. It’s with them now", "They’ll see it. Thanks"] },
  'wall.move': same("Move with me", "10 min together?", "Join me?"),
  'wall.report': same("Report"),            // one word, always the same, so everybody finds it
  'wall.report.ask': same("Report this?"),
  'wall.report.done': same("Ok, it’s hidden for you"),
  'wall.end': {
    n: ["That’s all for today, {me}", "That’s everyone, {me}. Fresh air?", "No more posts today. See you tomorrow, {me}"],
    f: ["That’s all for today", "That’s everyone. Fresh air?", "No more posts today. See you tomorrow"] },

  /* ---------- you ---------- */
  'you.title': {
    n: ["{me}, then and now", "You lately, {me}", "What you can do now, {me}"],
    f: ["Then and now", "You lately", "What you can do now"] },
  'you.then': same("In May", "Back in May", "Back then"),
  'you.now': same("Now", "These days", "Today"),
  // sample stories for the demo, show with "sample"
  'you.story': same("In May: 2nd floor, then a break. Now: the 5th", "In May: one song and done. Now: three songs", "In May: to the shop by bus. Now: on foot"),
  'you.moved': {
    n: ["Moved it for you, {me}", "Plans change, {me}. It’s moved", "All good, {me}. Same plan, new day"],
    f: ["Moved it for you", "Plans change. It’s moved", "All good. Same plan, new day"] },
  'fact.title': {
    n: ["Random but true, {me}", "Someone actually studied this", "True story, {me}"],
    f: ["Random but true", "Someone actually studied this", "True story"] },

  /* ---------- words of a great ---------- */
  'greats.intro': {
    n: ["For today, {me}", "{me}, someone said this once", "Read this one, {me}"],
    f: ["For today", "Someone said this once", "Read this one"] },
  'greats.by': same("{who}, {when}"),                               // needs who and when from ctx.great
  'greats.off': same("Words of the greats", "Lines from the greats", "Real quotes"),   // label beside on / off
  'greats.stop': same("No quotes, thanks", "Turn quotes off", "Enough quotes for me"), // the small link on a quote
  'close': same("Close"),
  'back': same("Back"),

  /* ---------- the bar ---------- */
  'bar.hold': same("Keep holding", "A bit longer", "Don’t let go"),
  'bar.soon': same("{time} soon", "Nearly {time}", "Shoes?"),
  'bar.now': same("Now", "It’s {time}", "Starting now"),

  /* ---------- small helpers ---------- */
  'sample': same("sample"),
  'invite.ask': same("Us when?", "Free at {time}?", "10 min tonight?"),   // a friend sends this
  'today.ask': {
    n: ["How’s today, {me}?", "What kind of day is it, {me}?", "{me}, how much time do we have?"],
    f: ["How’s today?", "What kind of day is it?", "How much time do we have?"] },

  /* ---------- eight sample posts for the wall. No real people. Show with the word "sample" ---------- */
  posts: [
    { id: 'p1', mood: 'funny', who: 'Bruna', city: 'Recife', when: 'this morning', photo: 'home04', sample: true,
      text: "Did my squats in the kitchen. My grandmother walked in, watched for a while, and asked if I had lost something on the floor." },
    { id: 'p2', mood: 'tired', who: 'Inês', city: 'Porto', when: 'last night', photo: 'det02', sample: true,
      text: "Got home at nine and sat on the bed with one shoe on for twenty minutes. Then I did the stretch. Only the stretch. That was my day." },
    { id: 'p3', mood: 'back after weeks', who: 'Nisha', city: 'Nagpur', when: 'yesterday', photo: 'friends1', sample: true,
      text: "Haven’t opened this in weeks. Exams, then a wedding, then no real reason. Walked around the block with my cousin. It was nice, actually." },
    { id: 'p4', mood: 'lonely', who: 'Daniel', city: 'Leeds', when: 'yesterday', photo: 'walk01', sample: true,
      text: "New city, I don’t know many people yet. I walk past the same bakery every evening, and today the man inside waved. I walked home slowly after that." },
    { id: 'p5', mood: 'night shift', who: 'Thandi', city: 'Durban', when: 'before sunrise', photo: 'walk05', sample: true,
      text: "Night shift, 4 am break. Two times around the car park with my tea. The sky was getting light on one side. Ok, back in." },
    { id: 'p6', mood: 'first ride', who: 'Tala', city: 'Cebu', when: 'this morning', photo: 'ride03', sample: true,
      text: "Took my brother’s bike to the market and back. Last time I rode one I was in school. My legs are shaking and I bought too many mangoes." },
    { id: 'p7', mood: 'knee says no', who: 'Ola', city: 'Kraków', when: 'today', photo: 'home02', sample: true,
      text: "My knee said no today. So I did the arm moves on a chair by the window, with music. The neighbour’s cat watched the whole thing." },
    { id: 'p8', mood: 'dry proud', who: 'Kwame', city: 'Accra', when: 'today', photo: 'road01', sample: true,
      text: "The lift was full, so I took the stairs. Fourth floor. Said good morning to everybody at the top like nothing happened." }
  ],

  /* ---------- ten checked lines (findings/words-of-greats.json, "demo": true). Words exactly as in the source.
     four sources give no year, we say so. by = ready line for under the words ---------- */
  greats: [
    { id: "D01", moment: "missed_days", who: "Arnold Schwarzenegger", known: "bodybuilder, actor",
      line: "You are not starting over. You are picking back up.",
      when: "2026", where: "Arnold’s Pump Club newsletter", by: "Arnold Schwarzenegger, 2026. Arnold’s Pump Club newsletter",
      url: "https://arnoldspumpclub.com/blogs/newsletter/the-what-the-hell-effect-and-how-to-bounce-back-faster-when-you-struggle-with-fitness-and-diet-plans" },
    { id: "M06", moment: "morning", who: "Bruce Lee", known: "martial artist, actor",
      line: "I am happy because I am daily growing ...",
      when: "about 1973", where: "own notes, “In My Own Process”", by: "Bruce Lee, about 1973. Own notes, “In My Own Process”",
      url: "https://www.themarginalian.org/2017/02/22/in-my-own-process-bruce-lee/" },
    { id: "B04", moment: "bad_day", who: "Roger Federer", known: "tennis champion",
      line: "It’s only a point.",
      when: "2024", where: "speech at Dartmouth College", by: "Roger Federer, 2024. Speech at Dartmouth College",
      url: "https://home.dartmouth.edu/news/2024/06/2024-commencement-address-roger-federer" },
    { id: "M18", moment: "morning", who: "Sathish Sivalingam", known: "weightlifter from Vellore",
      line: "The road ahead was long and hard, but at least the journey had begun.",
      when: "2018", where: "own story in The Bridge", by: "Sathish Sivalingam, 2018. Own story in The Bridge",
      url: "https://thebridge.in/night-before-commonwealth-games-event-held-together-tapes-sathish-sivalingam" },
    { id: "B01", moment: "bad_day", who: "Arnold Schwarzenegger", known: "bodybuilder, actor",
      line: "One bad day happens to everybody.",
      when: "no year given", where: "Arnold’s Pump Club newsletter", by: "Arnold Schwarzenegger, no year given. Arnold’s Pump Club newsletter",
      url: "https://arnoldspumpclub.com/blogs/newsletter/the-20-minute-insurance-policy-arnold-schwarzenegger-s-simple-system-to-never-miss-a-workout-again" },
    { id: "M11", moment: "morning", who: "Oleksandr Usyk", known: "heavyweight boxing champion",
      line: "Motivation is good, but discipline is better.",
      when: "2025", where: "press conference, London", by: "Oleksandr Usyk, 2025. Press conference, London",
      url: "https://www.thestar.com.my/sport/boxing/2025/07/20/boxing-motivation-overrated-discipline-the-key-for-undisputed-champion-usyk" },
    { id: "M04", moment: "morning", who: "Kathrine Switzer", known: "marathon pioneer",
      line: "Try to do something every day; you want to get your body used to moving all the time.",
      when: "no year given", where: "NBC News, tips for new runners", by: "Kathrine Switzer, no year given. NBC News, tips for new runners",
      url: "https://www.nbcnews.com/news/amp/wbna14588045" },
    { id: "B03", moment: "bad_day", who: "Saori Yoshida", known: "Olympic wrestling champion",
      line: "Your efforts never come to waste, even if you lost.",
      when: "after Rio 2016", where: "Play True 2020, page in English", by: "Saori Yoshida, after Rio 2016. Play True 2020, page in English",
      url: "https://www.playtrue2020-sp4t.jp/ptrelay/13_yoshida/" },
    { id: "D02", moment: "missed_days", who: "Kathrine Switzer", known: "marathon pioneer",
      line: "If you miss a workout, don’t beat yourself up over it, just start in again.",
      when: "no year given", where: "NBC News, tips for new runners", by: "Kathrine Switzer, no year given. NBC News, tips for new runners",
      url: "https://www.nbcnews.com/news/amp/wbna14588045" },
    { id: "D11", moment: "missed_days", who: "Mary Kom", known: "world boxing champion",
      line: "It was tough to pull myself up but then I could tell myself that I can pull myself up.",
      when: "2014", where: "Morung Express (PTI)", by: "Mary Kom, 2014. Morung Express (PTI)",
      url: "https://morungexpress.com/i-do-think-quitting-says-mary-kom" }
  ],

  /* ---------- one small true fact a week (findings/weekly-facts.json, week 6 left out) ---------- */
  facts: [
    { week: 1, text: "A gym habit takes about four to seven months. So this is just week one. Relax.",
      source: "PNAS 2023, 30,110 gym members; the months are for those whose data fit", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10151500" },
    { week: 2, text: "Missed a day? In one study a single miss made no real difference to the habit.",
      source: "London, 2010, 96 people", url: "https://core.ac.uk/download/70653523.pdf" },
    { week: 3, text: "The first minutes fool you. Gym people in a study enjoyed it more than they had guessed.",
      source: "2011, two tests, 40 and 32 gym members", url: "https://scispace.com/pdf/the-invisible-benefits-of-exercise-2ip4xgqaxc.pdf" },
    { week: 4, text: "Stuck on an idea? Take it for a walk. Students had more ideas walking than sitting.",
      source: "Stanford, 2014, 176 people. Not for tasks with one right answer", url: "https://news.stanford.edu/stories/2014/04/walking-vs-sitting-042414" },
    { week: 5, text: "Put a song on. Over 139 studies, moving felt nicer with music.",
      source: "Review, 3,599 people", url: "https://research.usq.edu.au/item/q57x6/effects-of-music-in-exercise-and-sport-a-meta-analytic-review" },
    { week: 7, text: "Hard part first, easy part last. People liked it more, and still remembered it so a week later.",
      source: "2016, 46 adults, 15 minutes", url: "https://scholars.duke.edu/publication/1150338" },
    { week: 8, text: "People go to the gym more when a new week starts. Today can be your Monday.",
      source: "2014, university gym: new week 33% more", url: "https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf" },
    { week: 9, text: "Same moves, same second. In a study strangers felt closer after dancing like that.",
      source: "Oxford, 2016, 94 people", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4985033" },
    { week: 10, text: "You think texting them is awkward. People like it more than you’d guess.",
      source: "Reaching out, several experiments", url: "https://pubmed.ncbi.nlm.nih.gov/35816566/" },
    { week: 11, text: "Gym friends who had to come together came about 35% more often.",
      source: "2025, 774 members, 4 weeks. They got a small reward for coming together", url: "https://pubsonline.informs.org/doi/fpi/10.1287/mnsc.2022.01401" },
    { week: 12, text: "On one activity app, more than 75 of 100 people came back after a long break.",
      source: "2018, over a million users", url: "https://doi.org/10.48550/arXiv.1802.08972" }
  ]
  };
})();
