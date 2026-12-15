# Lab 03: What still holds

## Hypothesis

In a document, changing one fact changes only that fact. Everything that depended on it silently becomes wrong, and you find out by rereading. Spreadsheets solved this for numbers by recording dependencies. If a plan written in words records what each line rests on, and shows the moment a detail changes which lines no longer follow and why, then:

1. **You catch what a reread would miss.** The flags are immediate, specific and one sentence long, so you don't have to hold the whole plan in your head.
2. **Silence becomes information.** When a change breaks nothing, saying "All 12 lines still hold" is as useful as a flag.
3. **Breaks surface unwritten assumptions.** Many lines rest on things nobody wrote down because nobody thought of them as decisions (dry weather, everyone can climb, two drivers). A change that breaks one shows it to you, and it stays listed.
4. **Marking beats rewriting.** Showing what broke, and leaving the fix to you, keeps decisions you'd already made. Regenerating the plan throws them away.

Running threads it tries: intelligence in the rules of the interface, not in a character (the document behaves differently; nothing talks); stable objects, fluid meanings (the lines never change, only their standing); the software marks in pencil and only the person writes in ink (Keep anyway and Cross it out are the only ways the plan changes).

## What was built

A made-up family's four-day Kerala trip at the end of December, as a plan of 12 lines over four days, with three details on the left.

- **Details**: When (28–31 Dec, 4–7 Jan, 14–17 Jun), Starting from (Chennai, Bengaluru, Delhi), Who's coming (Amma, Appa, Kabir and Me, with Paati optional; Me is fixed). One click changes a detail. A changed detail says what it was ("was 28–31 Dec", "Paati added · Kabir not coming").
- **Unwritten assumptions** (five): It won't be monsoon (When is June), Everyone can manage a climb (Paati is coming), Home is one night away by train (starting from Delhi), Two of us can drive (fewer than two of Appa and Kabir), Someone coming can drive (neither). Each appears under "Never written down" the first time it breaks, with why ("June is monsoon in Kerala"), and stays listed afterwards, saying "Holds" when it holds again.
- **Dependencies**: each line lists what it rests on. Most rest on an assumption; the houseboat rests directly on Who's coming (two bedrooms sleep four). The Alappuzha drive rests on both driver assumptions, and shows only the stronger one when both break. The viewpoint walk rests on two assumptions, and its note gives both reasons when both break.
- **Threads**: drawn in the colour of the detail they come from. From the detail's card, a bracket on the left runs to each assumption it broke; from there (or from the card directly), a thread runs through a lane in the gap to each line. Lanes are assigned so lower causes sit nearest the details. Threads draw in, then the line fades, then its note arrives.
- **Notes**: one per line that no longer holds, level with its line, pushed down when they'd overlap and up when they'd run off the bottom. Each has the cause's name in its colour, the reason, and two choices: Keep anyway (the line returns, marked "Kept anyway", until a new cause breaks it again) and Cross it out (struck through, with Restore on hover). Both can be undone. When the notes can't all fit, their buttons hide until you hover.
- **Status**: the plan's header says "All 12 lines still hold" or "3 of 12 lines don't hold", and pulses after each change, so a change that breaks nothing still visibly got checked.
- **Plain note mode**: the same plan, where changing a detail changes only the detail. Switching back shows everything that broke in the meantime.
- **Lab menu** (standalone only): hide the reasons (lines still fade and threads still draw, to test whether the reasons matter), list all five assumptions from the start (to compare with finding them one by one), counts, reset.

## What is assumed

- **The family and their plan are made up.** The places are real; what's said about them (monsoon seas, leeches on estate paths, two days by train from Delhi) is simplified.
- **The reading is assumed, not proven.** What each line depends on, every unwritten assumption and every reason were written in advance as rules over the three details. Same lab-wide decision as 01 and 02: no live model, and there won't be one.

## Where it lives

The experiment is `content/experiments/what-still-holds.html`, served at `/experiments/what-still-holds/app/`. The visitor notes are `content/experiments/what-still-holds.md`, which become `/experiments/what-still-holds/` with the experiment live at the top. One self-contained file of about 46 KB, with no font of its own (it uses the site's Geist).

- **Embed mode** (`?embed`): no top bar and no welcome card; a fresh plan every visit. The first time the whole frame is on screen, a ghost cursor adds Paati (a climb assumption appears; the homestay, the viewpoint walk and the houseboat fade), then moves the dates to June (a monsoon assumption appears; the swim fades and the viewpoint walk gains a second reason). About 10 seconds. It then rewinds and whispers "Now try starting from Delhi" under that option. Same `postMessage` protocol and awake/asleep rules as 01 and 02.
- **Recording**: `record.mjs` in this folder records the demonstration with a camera that alternates between the details and the margin notes. Shown instead of the frame below 1000px wide, below 560px tall and on touch screens.
- **Standalone mode**: top bar with Lab, About and a link back to the notes; state is kept in localStorage.

## Limitations

- Recall is the real problem and this doesn't test it. Every dependency is given. A real system has to find them, and an assumption it never notices is never flagged, so silence would mean either "nothing broke" or "it didn't see", and they look the same.
- "All 12 lines still hold" is a strong claim. One false all-clear would cost more trust than many correct ones earn.
- Twelve lines, three details and five assumptions is a small, tidy plan. Real plans are longer, half-written and spread across chats and bookings.
- Assumptions only appear when they break. Nothing here shows what else the plan rests on; the Lab option lists the five it knows, which a real system couldn't do completely.
- The plan's lines can't be edited, so there's no test of how it feels when your own new line is read and connected.
- One person trying it isn't evidence.

## Related work

Dependency tracking is old: spreadsheets (VisiCalc, 1979) and reactive notebooks (Observable) recompute what depends on a change. In AI research, Doyle's truth maintenance system (1979) recorded justifications for each belief and withdrew conclusions when a premise was retracted; de Kleer's assumption-based TMS (1986) tracked the assumption sets each conclusion rested on. AI planning has a literature on plan repair. Consumer AI trip planners mostly regenerate the plan on any change. The claim here is narrower: that machinery inside a plain-language document, with readable reasons in the margin, unwritten assumptions surfacing as they break, and no automatic rewriting.

## Questions this raises

1. Did a flag catch something you'd have missed on a reread?
2. Does "All 12 lines still hold" reassure you, or make you check less than you should?
3. Did the unwritten assumptions feel like things you knew, or things you learned?
4. With reasons hidden, do the faded lines and threads still help?
5. Would you rather the plan fixed itself? What would you lose?
6. For website visitors: does the demonstration make the unwritten assumptions legible, or do they read as just more labels?

## Ideas not yet built

- Writing your own lines, and having them read and connected as you type.
- Suggested replacements accepted one at a time.
- A shared plan, where your change breaks a line someone else wrote, and the note says whose.
- Behaviour-based code review as the same idea for programs: a change, and what it affects.
