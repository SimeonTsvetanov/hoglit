# LEARNINGS — Hoglit

Corrections and wishes from Moni, written down when they happen. A learning that should change the forge's rules
goes to the forge through `/learn`, with his approval.

## L-2026-12-22-01 · applied here, open for the forge
- Trigger: Moni set the bar for the code
- Where: the build loop (forge `flow` → build), every task of this repository
- What happened: "Действай каквото можеш направи сам без да ме питаш … проверявай си всяка стъпка … искам като по
  учебник документация коментари дължина всичко все едно че е от университет после ще се учи по този код …
  Преизползваем модулярен да ми е да се надгражда елементарно и при баране да не може да се чупи"
- Expected: work without asking for small things; every task is built, checked by running the checks, reviewed
  by an independent reader, corrected, and only then committed; the code reads like a textbook: documented,
  commented with reasons, short, reusable, modular, easy to extend, hard to break
- Evidence: T-02 — the independent review found 17 points in a workspace whose checks were all green
- Scope guess: this project; the review after every task (not only at milestones) may be general

## L-2026-12-22-02 · applied here, open for the forge
- Trigger: Moni asked what he has to pay, after reading "anything that costs money is asked first"
- Where: forge `flow` → intake and plan (no place asks for a cost overview of a paid app)
- What happened: "Какво имаш напред? Какво трябва да плащам? Колко струва?" — the costs had been mentioned one at a
  time in the conversation and written nowhere
- Expected: a paid app has one page of costs (paid, ahead, optional), each figure with its date and source, from
  the plan on; a new cost is told before the work that causes it
- Evidence: `docs/COSTS.md`, written 2026-12-22
- Scope guess: general for paid apps; the forge was made for free ones

## L-2026-12-23-01 · applied here, open for the forge
- Trigger: Moni stopped before activating a free plan that asked for his card
- Where: every step that asks Moni to turn on a service (forge `flow` → plan, release)
- What happened: "преди да активирам каквото и да е било обясни ми пак какво е това и как може да се прецакам не искам да
  ми тегли пари" — he was led to Cloudflare Zero Trust, whose free plan wants a card and the right to charge it beyond
  the free limit, although a password in our own code does the same for two test pages without either
- Expected: look first for a way that needs no card and no right to charge. If there is none, say before the first click
  what the service is, how it could cost money, how much, and how to leave it
- Evidence: the prototypes of W1-02 and W1-03
- Scope guess: general

## L-2026-12-24-01 · applied here, open for the forge
- Trigger: Moni said that more than 24 hours on one spot is not what he wants
- Where: the build loop (forge `flow` → build), and the check before publishing
- What happened: "повече от 24 часа да въртиш на едно място нещо не ми харесва … да правиш всичко поне 20 пъти по-бързо. Ако
  трябва след това ще пускаме проверки, ще ги оправяме". Every task was reviewed from three sides, repaired and looked at again;
  nothing was published for 9 hours because of faults that only Firefox and Safari have
- Expected: something to open on the phone within the first hours, then in short steps; checks that nobody waits for run at
  night; the depth of review is a choice that is told with its price, and it is asked again when hours pass without a result
- Evidence: `docs/DECISIONS.md`, 2026-12-24, "Speed before completeness", with the hours measured
- Scope guess: general

## L-2026-12-24-02 · A new screen is held against the forge's own rules before it is published
- Said by the owner on his phone: the movement of sheets does strange things; no X, no tap beside, no blur behind; the menu is
  plain; a square cover has another size; "do not forget everything from the forge that we have, as in Quizmage"
- What went wrong: the rules were there (design: ui-patterns §4, §5, moni-taste), and no builder read them. The movement was only
  tested for its end ("the sheet is gone"), never looked at: a closed sheet rose again, and an open one jumped
- Expected: a brief for a builder names the forge chapters; what moves is filmed frame by frame and looked at before publishing;
  each control is held against ui-patterns
- Evidence: `docs/DECISIONS.md`, 2026-12-24, "What lies over a screen"; `tests/e2e/pages/reader/movement.spec.ts`
- Scope guess: general

## L-2026-12-24-03 · What the app is for stands first, and large
- Said by the owner on his phone: the hedgehog is the goal of the app and what keeps its users. "Not as a button": it looks out
  over the top of the menu, with its level and its health
- What went wrong: the screens were built one by one, so the one thing that sets the app apart was a row among the other rows
- Expected: before the first screen, write down what the app is remembered for, and give it the first and largest place on the
  home screen and in the menu; every later screen is held against that sentence
- Evidence: `docs/DECISIONS.md`, 2026-12-24, "The hedgehog is the accent of the app"
- Scope guess: general

## L-2026-12-25-01 · A home screen is quiet: three dots at the top right, and "add" is a thing among things
- Said by the owner: the menu goes to the top right "as in most apps", three dots only, "minimal and simple"; adding a book is an empty
  book with a large plus on the shelf, and a row in the menu right below the shelf
- What went wrong: a bar with a wide button and a round one stood at the lower edge of every phone, the loudest thing on the screen
- Expected: no bar of buttons on a home screen; the menu is three dots at the end of the title; what adds a thing has the form of that
  thing and stands first among them
- Evidence: `docs/DECISIONS.md`, 2026-12-25, "The home screen has no bar of buttons any more"
- Scope guess: general

## L-2026-12-25-02 · A large screen is one screen, and it is looked at on a real one
- Said by the owner, with pictures of a Samsung Fold: a grey line through the middle of the book, a narrow column, and a home screen in two
  halves whose "colours and design do not match, better one screen"
- What went wrong: the Fold was only played with a hinge that a real one does not report while it lies flat; browsers started for tests hide
  every scroll bar; and nobody asked whether two halves look like one app
- Expected: a window without a real hinge shows one screen, whole; a text fills it, and two pages are a choice; a test browser draws
  scroll bars where screens lie over each other; an open Fold without a hinge (about 823 × 700) is one of the windows to look at
- Evidence: `docs/DECISIONS.md`, 2026-12-25, "One home screen in every window" and "One page of text fills an open Fold"
- Scope guess: general

## L-2026-12-25-03 · Finished means the owner can see it on the phone
- Said by the owner: closed and opened the app again and again, the new version did not come; and then: "I do not understand you, how did
  the other apps never have this problem?"
- What went wrong: the work was reported as done while it waited for the free minutes of GitHub, which my long test runs had used up in
  four days; and the reason was told in words of the trade
- Expected: say first and plainly whether it is on the site; watch the free minutes of a private repository from the first day; have a
  second way to publish ready; explain with a picture from daily life, not with names of services
- Evidence: `docs/STACK.md`, "Without GitHub"
- Scope guess: general

## L-2026-12-25-04 · The home screen is about the companion, and everything that answers a tap says so
- Said by the owner: a title "Shelf" looks as if the app were called that; the bare plus is ugly; one must see that the hedgehog can be
  tapped; in its room the pointed floor is wrong, and a light pulse should hint at what can be tapped
- What went wrong: the head of the screen named a place of the program and not what the reader comes for; a button among pictures was no
  picture; eleven things in the room answered and none of them showed it
- Expected: the companion's name is the title; every tile has a drawing as good as its neighbours; a picture fills its page to the edges;
  what can be tapped in a picture has a quiet sign that moves a few times and rests
- Evidence: `docs/DECISIONS.md`, 2026-12-25, "The hedgehog's name is the title" and "The room fills the page"
- Scope guess: general

## L-2026-12-25-05 · Nothing is paid or registered before the plan needs it
- Said by the owner: why open a Play account now, when Free and Pro, sign-in and storage are neither built nor tried?
- What went wrong: asked about the next step, the answer began with the paid developer account, although our own plan puts the store after
  the last wave (A5), and the trial file from GitHub lets every phone try the app without a store
- Expected: before proposing a cost or an account, name the first task that cannot be done without it and when that task comes; until then
  use what is free
- Evidence: `docs/ARCHITECTURE.md` §11, "Launch on Google Play comes after wave 7"
- Scope guess: general

## L-2026-12-25-06 · The companion is the product, so its growth must be plain at a glance
- Said by the owner: the plant on the floor does not look like a plant, and nobody sees how it grows; growth by minutes is not logical, it
  should come from each day with more than 20 minutes; besides medals there must be gifts for the walls and the shelf; study how other pets
  keep people, because this is what the app is for
- What went wrong: growth followed a curve of units that nobody can explain in a sentence; the gifts of the levels stayed a list of names
  for a later wave; a drawing that changes too little to be noticed was taken for a sign of progress
- Expected: one rule that fits in a sentence ("a day with 20 minutes is a step"), a thing to keep at every level, a room that the reader
  arranges, something small that comes between two levels, and one big thing in which the month can be read from afar; never a punishment
- Evidence: `docs/DECISIONS.md`, 2026-12-25, "The companion, built anew"
- Scope guess: general

## L-2026-12-25-07 · Rules of a game come from games that work, not from invention
- Said by the owner: how the hero grows, which levels and rewards it gets, how it does not die, when it begins anew and when it sleeps have to
  come from research; imitate something finished and change it into our style, so that it is known to work and is not redone a thousand times
- What went wrong: the first rules of the companion (a curve of units, a health that fell, a plant) were our own, and each was redone after
  the owner had tried it
- Expected: before a rule that shall keep people, name the product that has it, what is known of its effect, and what we change; say
  honestly where nobody has numbers
- Evidence: `docs/DECISIONS.md`, 2026-12-25, "The rules of the companion follow pets that work"
- Scope guess: general

## L-2026-12-25-08 · A movement is tested where a reader spends the time, not only at the beginning
- Said by the owner: pages that are turned to the side come up from below; it has to be smooth and light
- What went wrong: the direction was read from the text of the first piece of the book, and every test of the movement stayed inside that piece
- Expected: whatever happens on every page is also tested after the content behind it was replaced: next chapter, next book, back again
- Evidence: `tests/e2e/pages/reader/movement.spec.ts`, "every page comes in from its side"; `packages/engines/src/pages/page-slide.ts`
- Scope guess: general

## L-2026-12-25-09 · A tap on a thing that the reader has placed tells about it, and never moves it
- Said by the owner: a reward on the wall has to stay there when it is tapped and show what it is; moving, changing and putting away are choices below
- What went wrong: a tap took the thing into the hand at once and turned the room into arranging, so there was no way only to look at it
- Expected: the first tap on something that belongs to the reader shows it; whatever changes it is a named button, and putting away can be undone at the same place
- Evidence: `tests/e2e/pages/prepared-app/feature.companion.gifts.spec.ts`, "a reward on the wall says what it was given for"
- Scope guess: general

## L-2026-12-25-10 · A gesture that every phone has must behave as it does there, from the first touch
- Said by the owner: marking more than one word is hard to find out; a held word has to show the two handles at once, as everywhere on Android
- What went wrong: the selection was left to the browser, and tested only with two clicks of a mouse; in the locked frame of a book the handles came after a second gesture
- Expected: every gesture is tested with a finger on a phone screen, and what is seen after the first touch is compared with the same gesture in a known app
- Evidence: `tests/e2e/pages/book-pages/holding.spec.ts`; `packages/engines/src/pages/held-words.ts`
- Scope guess: general

## L-2026-12-26-01 · While somebody waits, say a word or two with a smile, and let the picture tell the rest
- Said by the owner: the text under the loading picture was a little too descriptive; something short and catchy instead, and all three proposed sets, by chance
- What went wrong: the text told what the picture shows already, with the name of the book and the per cent in one sentence
- Expected: at most four words in a moment of waiting; several sets that change, so that it stays fresh; proposals in a small table, one line for each moment
- Evidence: `app/src/features/companion/bringing/words/`
- Scope guess: general

## L-2026-12-26-02 · Waiting is a place for the character of the app, and progress in it is real
- Said by the owner: a plain pill with "Adding…" stood there for a long time with an audiobook; the hedgehog should pull the book in, step by step with the file, over a blurred app
- What went wrong: a wait of many seconds had only a line that went to and fro, without any number
- Expected: a wait that can last more than a few seconds shows how much is done, measured and not played, and never keeps the reader from going on
- Evidence: `app/src/shell/import/watch-reading.ts`; `tests/e2e/pages/shelf/bringing.spec.ts`
- Scope guess: general

## L-2026-12-26-03 · What the reader has made of the character shows wherever the character is seen
- Said by the owner: does the hedgehog in the animation have the clothes and the age that it has got by then, always, and is that too heavy
- What went wrong: nothing in the code, which did so; but the prototype was shown only with the little one in its first clothes, so nobody could know
- Expected: whatever shows the character is shown to the owner with several ages and clothes at once, and says what it weighs
- Evidence: `app/src/features/companion/bringing/figure.tsx`
- Scope guess: general

## L-2026-12-26-04 · A plain effect in a place of joy looks ugly: opening a book belongs to the character as well
- Said by the owner: the cover that swings open by itself looks rather ugly; the hedgehog should come out and open the first page
- What went wrong: the opening was built as a movement of a surface, without anybody who does it
- Expected: at the moments that a reader sees every day (adding, opening, finishing) the character does what happens, in about a second, and a tap goes past it
- Evidence: `app/src/features/companion/opening/`; `tests/e2e/pages/prepared-app/feature.companion.opening.spec.ts`
- Scope guess: general

## L-2026-12-26-05 · Absence has a gentle picture that belongs to the animal
- Said by the owner: when a book is closed the hedgehog should roll itself into a ball; and so it should wait when somebody has not read for some days, instead of having died
- What went wrong: absence was only a sleeping face, and closing a book had no ending at all
- Expected: what an animal really does (a hedgehog rolls up) tells of absence without blame, and every beginning that is shown has its ending
- Evidence: `app/src/features/companion/pictures/hedgehog-curled.svg`; `app/src/features/companion/opening/play-closing.ts`
- Scope guess: general

## L-2026-12-26-06 · What the system shows is tested where the system shows it
- Said by the owner: on the web everything is fine, but the Android app does not let me load an audiobook
- What went wrong: a hint that was right for a browser went into the web view of the app too, and the phone greyed out every recording. The test of the installed app chose its recording with a helper that goes past the file window, so it was green
- Expected: each way in that ends in a window of the system (files, folder, share, open with) has one test that opens that window and taps in it, for every kind of file that the app promises
- Evidence: `packages/platform/src/files/android.ts`; `tests/e2e/android/installed-app.spec.ts`
- Scope guess: general

## L-2026-12-26-07 · A wait is a scene, not a word
- Said by the owner: when the room of the hedgehog opens, it says "Opening…" and there is a small delay; it should be seen going into the room and sitting down in the middle
- What went wrong: the general stand-in of a screen was kept for the one place that the app is about, and nobody had looked at the opening on a slow phone
- Expected: every wait that a reader can see on a slow phone is looked at with the files held back, and the places of the companion get a movement that ends where the next screen begins
- Evidence: `app/src/features/companion/entering/play-entering.ts`; `tests/e2e/pages/prepared-app/feature.companion.entering.spec.ts`
- Scope guess: general

## L-2026-12-26-09 · A scene begins when all of it is drawn
- Said by the owner: (with a film) the hedgehog knocks on the door, but only the outline of its arm and body is seen knocking in the air, and nothing else
- What went wrong: the scene began with the tap, while half of its drawings were still being fetched. Every look at it was on a fast computer with the files at hand, or with the room held back and not the pictures of the scene itself
- Expected: whatever moves on the screen first asks whether every picture of it is there, and has a plain way without it. A test holds back one picture of each scene
- Evidence: `app/src/features/companion/wings/when-drawn.ts`; `tests/e2e/pages/prepared-app/feature.companion.entering.spec.ts`
- Scope guess: general

## L-2026-12-26-10 · An animation never switches anything
- Said by the owner: they do not like that the audiobook starts by itself, only the loading should be animated, and leaving should not stop it by itself; the person controls it with play and pause, and otherwise it is confusing
- What went wrong: "it plays it, and then it stops" was said about the hedgehog in the picture, and the sound was tied to the picture without asking
- Expected: sound begins and ends with the button for it. An animation shows a wait or a way, and draws no press of a button that nobody has pressed
- Evidence: `app/src/features/companion/listening/play-putting-on.ts`; `app/src/features/player/use-cover-on-its-way.ts`
## L-2026-12-26-08 · What we do with words of a book is said so that nobody hears "censorship"
- Said by the owner: I do not want forbidden words to be taken out, what is this; and why only one user???
- What went wrong: a report said that the server "takes the words of a book out" and "admits one reader", without the purpose. The first sounded as if books were changed, the second as if the product were for one person
- Expected: say first what stays as it is (the book, the app), then what is not sent and why; a lock for a trial is named as temporary, with what opens it
- Evidence: `docs/DECISIONS.md` (2026-12-26, one rule for each kind; sign-in opens to one reader first); `packages/core/src/sync/join-rules.ts`
- Scope guess: general

## L-2026-12-26-11 · The icon is as good as the best drawing in the app
- Said by the owner: they do not like the logo at all, it looks far too basic; the baby hedgehog from the beginning is much more detailed and beautiful and should be the official icon everywhere. When the app is opened they want the same movement as when a book is closed: the hedgehog comes out, rolls sweetly and takes its place
- What went wrong: the icon was marked as a placeholder on the first day, the character was drawn anew several times since, and nothing asked for the icon again. The app had an ending for a book, and no beginning of its own
- Expected: a placeholder has a task that replaces it before anybody outside sees the app; the icon is made from the drawing of the character, and changes with it. The first seconds of the app belong to the character
- Evidence: `app/public/icon.svg`; `app/src/features/companion/greeting/`
- Scope guess: general

## L-2026-12-26-12 · An icon is filled by its figure
- Said by the owner: whether the icons are round or square, the spines should come as close to the frame as they can, without so much empty room around the hedgehog; most of the icon should be the hedgehog, and the body and the paws need not be seen whole. A transparent ground would be fine too, and is not needed
- What went wrong: the figure was drawn whole, inside the area that no phone cuts, and so became small on every phone
- Expected: what must not be cut is the face; everything else goes up to the edge. An icon is looked at in a circle and in a square at 48 pixels before it is shown
- Evidence: `app/public/icon.svg`; `scripts/icons/icons.ts`
- Scope guess: general

## L-2026-12-26-13 · "When the app opens" means the first picture
- Said by the owner: with a film of their phone: first the big logo of the app comes, then the shelf, and only then the new movement. That is not what they wanted: exactly this movement should be the beginning itself
- What went wrong: the greeting was built where the code of the app begins, not where the reader begins. What the phone shows before that, a large icon on a colour for more than a second, was taken as given and not mentioned. Only the page was looked at, never a film from the tap on the icon on
- Expected: a wish about the opening is about everything from the tap on the icon to the first screen, also what the system draws. Such a change is judged on a film of a cold start on a phone or an emulator
- Evidence: `app/index.html`; `app/src/shell/motion/start-scene.ts`; `android/app/src/main/res/values-v31/start.xml`
- Scope guess: general

## L-2026-12-27-01 · Guide through a dashboard one step at a time

- **Said by the owner:** "step by step, you began to hurry again and I cannot follow, there are many things there."
- **What went wrong:** One message held two tasks in two places of Cloudflare, nine steps in all. The one before it led to the wrong list.
- **Expected:** One small step in a message, with its direct link and what will be seen there. The next one only after a screenshot or "done".
- **Evidence:** The rights of two API tokens, 2026-12-27.
- **Scope guess:** Every step that the owner does by hand in a service: forge `flow`.

## L-2026-12-27-02 · A new thing needs a way to it that is seen
- **Said by the owner:** "it gives me nowhere to log in", with the home screen of the live app.
- **What went wrong:** Signing in could be reached only from a section far down in Settings. The direct address opened in a tab that still ran the version before, which did not know the screen and went home.
- **Expected:** What a release is about is one tap from the menu or the first screen. A link to a new screen is given together with the way by hand, and with a word about loading twice after an update.
- **Evidence:** `app/src/features/profile/module.ts` had no `menu`, 2026-12-27.
- **Scope guess:** general

## L-2026-12-27-03 · Ask a reader for as little as the rule needs
- **Said by the owner:** writing the year of birth is not liked, a plain "over 16, yes or no" is wanted; and children read books too.
- **What went wrong:** The strictest form of the question was built without showing the choice between the two.
- **Expected:** The shortest question that the rule allows, answered with one tap, and a friendly way on for whoever says no.
- **Evidence:** `app/src/features/profile/ui/sign-in-form.tsx`, 2026-12-27.
- **Scope guess:** general

## L-2026-12-27-04 · A new domain that asks for a sign-in can be called dangerous
- **Said by the owner:** "look what screen I get while I log in", with Chrome's red page "Dangerous site" for our own address.
- **What went wrong:** The address was five days old and unknown to Google's Safe Browsing when it began to offer signing in with Google. Nobody had made it known in Search Console, so there was no warning and no report.
- **Expected:** Before a release with a sign-in the domain stands in Search Console and its page "Security issues" is looked at, and the sign-in is tried in Chrome with its protection on.
- **Evidence:** screenshot of 2026-12-27, 12:41; the reason itself is not known yet.
- **Scope guess:** general: every app of the forge that gets a sign-in

## L-2026-12-27-05 · Look at every screen in the window of a computer too, before a release
- **Said by the owner:** on a computer everything looks ugly, nothing is centred alike, and there is an empty field at the lower edge.
- **What went wrong:** The pictures that were looked at were of phones and tablets. A note with two conditions inside was drawn while neither held, and no test looked for a note that should not be there.
- **Expected:** The tour of all screens is made at 1536 × 730 as well, and what stands on a screen only at times has a test for its absence.
- **Evidence:** screenshot of 2026-12-27, 12:44; `app/src/shell/look/ui/news-note.tsx`, `app/src/features/library/ui/book-grid.css`.
- **Scope guess:** general

## L-2026-12-27-06 · A large window is composed by the rules of layout, without boxes, and shown before it is released
- **Said by the owner:** the new home screen for a computer is disproportionate; it shall be symmetrical, logical and beautiful. Then, about the next try: no little windows around the books to make sections, no change of the style on one's own; read the science of layout first, then show, and release only after a yes.
- **What went wrong:** The answer to "it is not centred" was to move the covers into the free half, and it was released without a picture. The next try put a plate around each group, which is a new style that nobody had asked for.
- **Expected:** Groups are made by distance, not by boxes; one axis, one large thing, edges in line. The look that is approved stays. A change of the look is shown as a picture and released only after the owner's yes, also when other changes are approved in advance.
- **Evidence:** screenshots of 2026-12-27.
- **Scope guess:** general: forge-standards `design`, forge `flow`
- **L-2026-12-27-07** · messages to the owner · Reports of background work and a half-finished step in a dashboard came in one message, long and full of
  names. "I have no time to read this, and I understand nothing." → One short message: what is ready, then at most one thing to do, with the window
  named by where it is. Nothing about checks, versions under way or repairs that need no answer. A step that can wait is not asked for.
- **L-2026-12-27-08** · speed · "One change takes 24 hours." → Each check runs once and side by side, and starts while the owner looks at the pictures.
- **L-2026-12-27-09** · what a profile carries · The tablet showed the books of the phone, and none of them opened. "This should have been thought
  through already." → Books stay on the device where they are; the profile carries the hedgehog and the reading. What a feature leaves on a
  second device is tried on two devices before it is released, not only its switch.
- **L-2026-12-27-10** · speed · "Cut the tests down a lot, so that the build is there almost at once; test fully when the product is fuller."
  → While an app has no readers but its owner, a change is released after the quick checks and the long ones run beside it. The gate
  comes back before the app is opened.
- **L-2026-12-27-11** · stop means stop · A tester added a PDF of 500 MB; the X said "stops after this one" and did nothing for minutes.
  "If the X is pressed, the operation is stopped." → A button that stops a long step stops the step itself, at once, and says "Stopped".
  Every long step gets a way to be cut short when it is built, and is tried with a file of hundreds of megabytes.
- **L-2026-12-27-12** · the simplest thing first · I built a question and a folder with copies; Moni asked why the app does not just read
  the picked file where it is. → Before a flow with a question is built, the flow without one is offered first, with what it costs.
- **L-2026-12-27-13** · tests follow the screen · After 0.46 the checks on main were red, because they still pressed the old button. "Make
  no more mistakes." → A change of a screen changes its tests in the same commit, found by searching the tests for its old words.
- **L-2026-12-27-14** · one way in is not enough · A tester held a finger on highlighted words, got the bar for new words, laid a
  second colour on top and found no "Remove": that was only behind a short tap. → What can be done with a thing is offered on every way
  that leads to it, and an action on something that exists changes it and never stacks a second one on top.
- **L-2026-12-27-15** · the first screen is the shop window · Moni on the first run of 0.48: "различни големини скролване ... не е
  яко така". A heading of five lines, buttons of three widths and a page that scrolled, on the one screen that every new reader sees. →
  A screen of one question fits one page on every device: measure it in a matrix of sizes (320 to 1440 wide, standing and lying, both
  languages) before it is shown, let the picture take what is left, and give all buttons of a screen one width.
- **L-2026-12-28-01** · a button of another company looks as that company draws it · A yellow "Sign in with Google" looked "малко
  странен". → The white button with the sign of Google before the words, in the middle, as every other app has it.
- **L-2026-12-28-02** · a reading aid that changes the text is off until asked for · Hyphenation was on for every Bulgarian book
  because the plan said so; Moni found divided words harder to read and wants it off by default. → What changes how the words of a book
  look (dividing, justifying, replacing letters) starts off and gets a switch; say in the proposal what other readers do.
- **L-2026-12-28-03** · a note that lies over the content leaves by itself · "Removed" with "Undo" lay over the first lines of the
  page until the reader did something else; a tap in the middle of the page did not take it away. → What lies over the thing that the
  reader came for stays a few seconds (six here) and leaves with a tap beside it. A line that stands in a list, and hides nothing, may stay.
- **L-2026-12-28-04** · the same pages can move worse in the Android app than in the browser · Moni saw more stutter in the app
  than in the web app on the Poco. Nothing in the pages differs; an app that does not ask gets 60 Hz on some phones. → An Android
  shell asks for the fastest display mode from its first version, and movement is compared on a real phone in both, app and browser.
- **L-2026-12-28-05** · a companion is a world with one theme, and it fills the screen · Moni wanted the boat and its cabins "супер
  сладък", with small details everywhere, full screen on every device, gentle ways between the cabins, and a hint at the first visit that
  much more is to come. → Draw the whole world first and the parts out of it; scale the drawing and not the layout; show the far goal
  once at the beginning, as an outline of what will be there; every way between two places is one movement of the same camera.
- **L-2026-12-28-06** · every scene of a world belongs to it · The room had become the cabin of a ship, but the way in still led through
  the door of a burrow: "сега влиза в къща и изведнъж е в кораб". → When the theme of a world changes, go through every scene that
  leads into it, out of it and past it, and look at them one after the other as a reader sees them.
- **L-2026-12-28-07** · a round thing looks round to the eye · A porthole that is a circle on its wall was a narrow ellipse on the page,
  because the wall is seen from the side. → What everybody knows as round is drawn round on the page; judge a shape in the finished picture.
- **L-2026-12-28-08** · a closed room is closed, and a ship has its emblem · The sky was seen over the walls of the cabins, and the flag was
  small and plain. → Nothing of the outside is seen in a room but through its window; a world gets one large sign of its own.
- **L-2026-12-28-09** · what hangs on a wall follows the wall · To make the portholes round, they were drawn as true circles on a wall that is
  seen from the side, so they looked as if seen from the front, beside everything else on that wall. → "Round" means round in its own plane: the
  ring is slanted as its wall, and its thickness is seen. Compare a thing with the lines beside it before showing it.
- **L-2026-12-28-10** · one perspective for everything in a picture · The sea behind the slanted portholes was drawn level, as in a photograph,
  in a room where every line runs along the floor. → A room seen from above has no level line: the sea, its waves and the light on the floor
  follow the same directions as the boards. Only a ball, the sun or the moon, stays round. After such a fault, look for its likes in the room.
- **L-2026-12-28-11** · one round cut, never two · In a porthole a clip path lay within another. The browser here drew it well, a phone cut
  the inner one as a rectangle, so the sea ran over the ring. → Never nest clip paths in a drawing: cut once, and paint what lies before
  over what lies behind. A picture from this browser alone does not prove what a phone shows.
- **L-2026-12-28-12** · a way in has no stop · Before its cabin the hedgehog knocked and the door opened after that: "да е само как влиза
  вътре без да чука". → A scene that the reader sees every day does one thing. The door opens while the hedgehog comes, and it goes in
  without a stop.
- **L-2026-12-28-13** · nothing is behind an open door · A door opened onto a plain light colour, "все едно че вътре в кораба няма нищо". →
  What opens shows what is inside from the first moment: the thing itself, or a small drawing of it while it loads.
- **L-2026-12-28-14** · dry words · "Подарък те чака" was correct and dull. → Texts around the companion are spoken by it: short, playful,
  a little surprise, and still clear about what happens and what to do. No template phrases.
- **L-2026-12-28-15** · weight follows importance · The way to the whole ship was the largest button in the middle. → The centre belongs to
  the companion and to what is new; ways that are used now and then are small and stand at the edge.
- **L-2026-12-28-16** · the Bulgarian voice of the phone sounds odd · Reading aloud uses the voice that the device has, and in Bulgarian there
  is little choice. → Judge a voice by a whole page in Bulgarian before it is offered, and name where a better one comes from and what it costs.
- **L-2026-12-28-17** · a test pressed a bar that was still sliding in · Playwright let go where the button had been. → A helper that waits for
  something that moves waits until it lies still, and a test that loads the page again first waits for the storage.
- **L-2026-12-28-18** · The search stood before the book that is being read · With eight books the field came in above the card "Now reading" and took its place as the accent. → What is added to a screen later never goes before its accent; look at a screen also with much in it, not only with little.
- **L-2026-12-28-19** · A waiting scene that did not say that one waits · The hedgehog fished without a number and without a word about the book on its way. → Every scene that covers a wait says so in small words and shows how far it is, in each of its variants.
- **L-2026-12-28-20** · The way into the ship stuttered on a real phone · Walls that go on to the edge of the widest monitor made one moving picture of more than 50 phone pages, and nobody counted that: the test computer draws it without a gap. → Whoever changes a scene that moves counts the size of its layers and what is drawn in each picture (Chromium `LayerTree` and `RasterTask`, at the pixel ratio of a phone), not only the gaps between pictures; nothing that moves is larger than a few pages.
- **L-2026-12-28-21** · The repair of the stutter did not repair it on the phone · 0.58 was measured in a browser that only pretends to have the sharp screen of a phone (an emulated device scale factor). There Chromium still runs every animation on its fast path. On a real sharp screen it refuses to move SVG drawings that way, and refuses two animations of one kind on one element, so the scenes ran on the busy main thread. → A scene is measured in a browser that is started with a real device scale factor (`--force-device-scale-factor`), and the list of animations that Chromium refuses to run on the compositor (`blink.animations`, `compositeFailed`) has to be empty for it. What moves is an HTML box around a drawing, never the drawing; one element gets one animation for each property; a large picture is moved by the box around it.
- **L-2026-12-28-22** · A note with "Undo" that never left · Its seconds were a CSS animation that pauses on hover and focus. On the phone it stayed "super long": a style can be held for ever by a phone that reports a pointer, or by a button that a script focused. → The time of a passing note is counted by the script, never by a style. Every such note in the app goes by itself after a few seconds, fades, and goes at once with a touch anywhere else; only a reader who uses the keys and stands in it holds it. A new kind of note uses `usePassingNote`.
- **L-2026-12-28-23** · Back from a book the shelf stood where it was left · The reader closed a book and saw the middle of the shelf, not the book that was just read nor the hedgehog. → After a book is closed the shelf glides to its top (`glideToTop`). A screen that the reader comes back to shows its accent first.
- **L-2026-12-28-24** · A review found what the first version of the passing notes took away · A second quick tap ended "Undo" and the book was gone; a line that had passed still counted as "removed", so lists stood empty without their empty text; "Undo" that was pressed did not stop the note. → Whatever passes by itself gets a review of its edges before it ships: the double tap, the reader without a pointer, the press that is still under way, and what the owner of the note still believes after it is gone.
- **L-2026-12-28-25** · The warm-light filter is for reading only · Moni asked for a blue-light filter with a strength, and added at once: only while a book is read, not for the whole app. → A setting that changes how the page looks belongs to the reader screen; the shelf, the hedgehog and the menus keep their own colours.
- **L-2026-12-28-26** · Full test runs before a release, against "few tests" · For 0.59 every group of browser tests ran here before the push (pages, matrix, shipped, the scenes three times), about an hour in which Moni waited and asked what was going on. The short way was agreed on 2026-12-27: few tests, build almost at once. → Before a push run only the quick check, the unit tests and the specs of what was changed; GitHub runs the rest after the push. A full local run needs a reason that is said to Moni first.
- **L-2026-12-28-27** · The Android app stuttered where the web app was smooth · The question for a fast screen was asked once, and left out when the screen was fast at that moment, which it is right after a tap on the icon; and nobody could measure on the phone. → A wish to the phone is said always and again on every return, never depending on the state of the moment. What cannot be measured here gets a measure in the trial build, so that one screenshot answers it before a second guess is shipped.
- **L-2026-12-28-28** · The way into the cabin was too fast to see · Without the knock, and with a room that is loaded already, the door was open and passed within a second. → A scene that shows a place gives a moment to look at it: judge its length with everything loaded, as on the second visit, and not on the first one, where loading fills the time.
- **L-2026-12-29-29** · Two public pages said what was no longer true · Since 0.45 the server keeps no list of books, and since 2026-12-27 it has 100 places and not 20; the privacy page was corrected each time, the pages „Delete my profile“ and „Terms“ were not. → Whoever changes what the server keeps or a limit of it searches all of `site/pages` in both languages, not only the privacy page; a limit that will move is not written as a number.
- **L-2026-12-29-30** · Scrolling down as another way to read was missing until readers asked Moni for it · The plan listed formats, fonts and margins, but nobody had held it beside what every reader app offers. → Before a launch, compare the settings of a screen with three known apps of the kind and write down which of them we leave out and why.
- **L-2026-12-30-31** · The larger picture flickered dark while it was moved · To make it sharp, its layer was given up whenever the hand rested and taken again with the next movement, so a phone drew the whole picture anew each time and showed the shade behind it meanwhile. It was only looked at in still pictures and in a scene, never while a finger moved it. → What a finger moves keeps its layer from first to last (`will-change` is never switched while it is on the screen); a picture is one canvas that is drawn once. Before a release, record the movement itself with stops in it and count `RasterTask`: it has to be 0 while something is only moved.
- **L-2026-12-30-32** · Only the small glass opened the picture · A reader presses the picture and not its corner. → A sign on a thing shows what the thing can do; the whole thing answers the press.
- **L-2026-12-30-33** · 0.65 made the first screen 42 bytes too heavy, and only GitHub said so · Styles for a later screen were added to `app.css`, which everybody loads first, and the test of its weight was not among those run before the push. → Whoever touches `app.css` or a door that the first screen imports runs `shipped/opening.spec.ts` before the push.
- **L-2026-12-30-34** · A test of the Android app failed now and then for three days and was put down to a slow machine · The folder it looked for lay below the edge of the list, and nothing in the log said what stood on the screen. → A check that fails twice at the same place is a fault to be found and not a slow computer. A test that waits for something on a phone says, when it fails, what was there instead.
- **L-2026-12-30-35** · Two plugins of the Android app never heard that the page was loaded anew, since the day they were written · They joined the listeners of Capacitor in `load`, and Capacitor puts a new list in the place of that one right after. Nothing failed, and no test asked. → A listener that is there for a rare case gets a test, or a try by hand, in which that case happens.
- **L-2026-12-30-36** · A small commit of three files did not build on GitHub · `git mv` of another, unfinished task had put its renames into the index, and `git add` with `git commit` took them along · Commit a part of the work with `git commit -- <paths>`, or look at `git diff --cached --stat` first.
- **L-2026-12-30-37** · On Android every free book was "too large" · Kotlin asked Capacitor for a number with `getLong`, which returns nothing for any number that fits an Int, and the default was 0. The tests of both halves had passed, each with a made-up other half. Only the try with the real library on the emulator showed it, before anybody had the app. → What crosses from the page to Kotlin is tried once with both real halves before it is published; numbers are read with `call.data.optLong` or `getDouble`.
- **L-2026-12-30-38** · A drawing of the shelf offered shelves of the reader's own ("For the sea") beside the three that follow from reading · Taken over from other apps without a reason that this reader has · Three shelves are the most: started, want to read, finished. A book gets onto "want to read" by a sign on its cover or in its sheet, never by itself. Before a further kind of order is drawn, say what a reader gets from it.
- **L-2026-12-30-39** · The widget lost its name, level and button on a real phone after it was made small and wide again · Since Android 12 a widget hands over one layout for each size and the home screen chooses; one that does not know its size takes the smallest (`RemoteViews.findSmallestRemoteView`). The emulator's home screen always knew, and our own test screen drew each layout by itself, so nobody saw that path. → The smallest of a list of sizes is the answer to "I do not know", and has to be the one that fits what the home screen has said. And each layout says everything that another one changes: they are laid over each other.
- **L-2026-12-31-01** · Moni: covers of different height again · The box of a cover had `aspect-ratio`, which gives way to its content, and a sign in the corner took width that the size of the letters did not know of. → A box that must keep its size gets `min-block-size: 0` and a content that is fitted to it, and a test compares the sizes of all covers with the worst title and every sign.
- **L-2026-12-31-02** · Two checks were red on GitHub after 0.77 that nobody had run here · The shelf had changed, and only its own specs were run: "Read" now also met "Want to read", and a new button lay where the one before it had been pressed, so the guard against a double tap took the click of the test. → Whoever changes the shelf or the sheet of a book also runs the specs that walk through them (`grep -l goToScreen`, `feature.companion.opening`). A test that presses twice at one place within half a second uses a key.
- **L-2026-12-31-03** · Moni: the full screen was gone after coming back from a book · Our tests turned it on and off in Settings and went back once, but never looked at the bars after a book was closed, and nobody had asked what Back means to a browser in full screen. → A state that the reader has chosen for the whole app is tested over a whole walk: open a book, come back, look again. And what a browser itself does with Back is looked up in its source before a page relies on it.
- **L-2026-12-31-04** · Moni: "Want to read" belongs at the very bottom of the shelf · It stood second, above the new books, so a reader pulled past wishes to reach what they had just added. → What the reader has at hand comes first: started, new, finished; plans come last.
- **L-2026-12-31-05** · Moni: the word "The ship" above the way into the ship has to go · While the ship was being loaded, the frame of an ordinary screen showed its heading above the scene. → A screen that is a picture shows no heading above it, not even while it loads (`isTitleSeen={false}`); a screen reader still hears it.
- **L-2026-12-31-06** · Moni: time by hand was too narrow, only today or yesterday and no hour · The limits came from what was easy to count, not from what a reader remembers on a Sunday evening about the whole week. → What a reader tells us about themselves is asked for as freely as they remember it: any day, any hour, with a good answer filled in already. A limit needs a reason that the reader would agree with.
- **L-2026-12-31-07** · Moni asked for a check of all three pages before the release · An evening over midnight was written with "1.01.1970" (`formatRange` adds the dates when the day changes), and all tests had chosen hours within one day. → A span of time is tried over midnight, in both languages; and each new page is looked at on the smallest phone, on its side, in the dark look, in English and with large letters, before the pictures go to Moni.
- **L-2026-12-31-08** · Moni: the full screen was gone again in the browser after Back from a book · The repair of 0.79 brought it back only for a reader who had not touched anything for five seconds, and our test waited 6.5 seconds, exactly past the fault. → A test moves at the pace of a reader. Where it waits so that something works, the wait is the fault to look at.
- **L-2026-12-31-09** · Moni: no switch for the full screen, always on, web and Android · It was made the default on 2026-12-30 but the switch stayed, and in a tab it still had to be turned on by hand. → When the owner says how the app shall be, build it that way for everybody; a switch comes only when a reader has asked for the other way.
- **L-2026-12-31-10** · Moni: an MP3 is not added, "check the connection" · A release took away the files that an open app of the version before had not fetched yet. Every test opened one version only, or used parts that both versions share. → What loads later is tried with the old version open and the new one on the server; the files of old versions stay at the address for a while.
- **L-2026-12-31-11** · Moni wants shelves of their own, the day after "three planks and no others" was decided · The decision came from how books are read, not from how people collect them. → A limit on what a reader may arrange is a guess; ask what they would do by hand with paper books. And when a word gets a second meaning ("shelf"), look for every older text that uses it, first of all the one that deletes.
- **L-2026-12-31-12** · Moni wants a very good voice as a choice beside that of the phone · We had offered only voices that cost money or that the phone brings. → Before "it costs money", look for small models that run on the phone, and check the licence of the model and of what turns letters into sounds, not only of the program.
- **L-2026-12-31-13** · Our own voices stopped after the first sentence in a real browser, while every test of a part was green · The worker answered its orders side by side, so a sentence was asked for before the voices were open. The browser had also refused WebAssembly, and both failures were swallowed without a word. → What answers from another thread answers in turn, and a test asks it twice at once; a failure that a reader sees as one sentence is also written to the console with its cause.
- **L-2026-12-31-14** · Moni: no button that deletes the voices; they shall be a part of the app · We had given the reader a way to save 45 MB, and with it a way to lose something without wanting to and without knowing the way back. → What belongs to the app is not offered for deletion. A button that takes something away needs a reader who asked for it.
- **L-2026-12-31-15** · Moni wants the first of our own voices as the default, hours after it was put behind the voice of the phone · We had kept the voice that was there, to change nothing for anybody, and so nobody would have heard the better one without looking for it. → What is made because the old one was not good enough is the default; the old one stays as the choice.
- **L-2027-01-01-01** · Moni saw the new website and wanted it smoother still: how things open, the links to the app, every element · The large movement with the scroll was done with care, while the menus, the questions and the cards opened as the browser opens them. → What opens gets its own movement from the first draft on: it grows out of its place with a spring, its lines come one after another, and it closes as softly as it opened.
- **L-2027-01-01-02** · On a friend's Windows computer the website had none of its movement, and looked "like the plainest site" · Windows had its animation effects switched off, so the browser asked for less movement, and our page became calm without a word. We had tried that state only for being readable. → A page whose point is its movement offers a button where it stands still, and says so. What a setting of the computer takes away is looked at as a first visitor would see it.
- **L-2027-01-01-03** · Moni: one has to stop the scroll exactly where a picture stands whole, which is hard; other sites finish the way by themselves · We had looked at films and at pictures of chosen places, and scrolled by exact numbers. Nobody had pushed a wheel once and looked at where the page then stood. → A page with pictures in its scroll has stops, and is tried with one notch of a wheel, one stroke of a touchpad, one swipe and one key.
- **L-2027-01-01-04** · Moni wants the comparison to say only where we are better · We had written it like a fair review, with advice to take other apps. → Our own pages argue for us, with facts that can be checked; a weakness is repaired, or told where somebody decides about it, not advertised.
- **L-2027-01-01-05** · Moni: with the volume keys turning pages, a book that is listened to cannot be made louder; only for texts, and with a switch · The phone was asked whether a sound plays at this moment, so in a pause the keys turned pages again, and nobody could say no. → A key of the device that gets a second meaning keeps its own one wherever that is needed, for the whole activity and not only for the second in which it runs, and it has a switch.
- **L-2027-01-02-01** · Moni: we forgot the reminder to read that every other app has; on from the start, asked with the dialog of Android, and a switch further down in Settings · We had planned it "only for whoever asks for it", and so nobody would ever have met it. → What readers know from every other app of the kind is on by default when the device itself asks for consent; our restraint goes into how often it comes and when it ends, and not into hiding it.
- **L-2027-01-02-02** · Moni: the section "Reading" in Settings is scattered and ugly, one cannot tell what is for what; and Settings stands too low in the menu · Every feature had added its line in its own form, a button, a loose sentence, a label on the left, and nobody had looked at the whole. The menu grew in the order in which the features came. → A setting has one form: its name, one quiet line about what it does, its answers. What does nothing in this window does not show. Whoever adds a line looks at a picture of the whole screen, and a list that grows is ordered by how often a reader needs each thing.
