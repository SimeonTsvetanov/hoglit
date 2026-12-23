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
