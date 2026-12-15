# Lab 01: Relational drop

## Hypothesis

In today's software, what a drop means is fixed by type: file on folder means move, file on person means attach. If instead the meaning comes from what the two things contain, and it is shown continuously while you carry (before anything happens), then:

1. **Carrying becomes a way of asking.** Moving an object around the desk shows what it has to do with everything else, so you find things that matter that you didn't know to ask about.
2. **It costs nothing when you already know.** The gesture never changes. Dragging to a folder still files; the hint is just there if you look.
3. **Lingering is communication.** Pausing over a target is a question ("what is this to that?"), and the answer changes what everything else says (focus).

Principles being tried: intelligence in the *rules* of the interface, not in a character; stable objects with fluid meanings (nothing changes until your hand commits); silence by default; every hint is a checkable claim.

## What was built

A single fictional desk (brand designer, 15 Dec 2026) with 12 carryable files and photos, 5 people, 3 folders, Trash and a 4-week calendar.

- **Pick up**: anything carryable lifts and tilts with velocity, with a dashed ghost left at home.
- **Field**: related targets glow faintly (blue for information, red-orange for a risk or conflict); unrelated ones recede.
- **Proximity**: the two nearest related targets show a hint of six words or fewer, with a thread to the pointer. Labels avoid each other.
- **Armed**: over a target, the hint adds the drop action ("↳ Compare the two").
- **Linger** (about 0.5 s still): a preview card shows the reasoning and verbatim evidence quotes with their sources.
- **Focus**: lingering sets the issue you're following ("Following: No other beverage clients"), and other targets switch to the link that fits that issue. For example, Arjun's hint changes from "Wants it signed by Fri 18 Dec" to "Ask to drop clause 12".
- **Drop**: compare sheet, compose (quotes the clause; the body is left for you to write), schedule, pin a note or flag, attach (updates the income sheet), file, trash. Everything can be undone; nothing leaves the page.
- **Normal mode**: a drop does only what the target's type says.
- **Grid**: every object sits on one hidden grid. A drop on empty space settles into the nearest free cell, in both modes, so the desk stays tidy and empty-space drops never compete with the drops being studied. Folders file, people get an attachment, days get an event, documents refuse. No hints, no glow.
- **Lab panel** (standalone only): how much speaks (glow and proximity, proximity only, everything at once), a placebo trial (4 in 10 carries get hints shuffled between targets, revealed afterwards), a session trace with counts, a copyable trace and a reset.

## What is assumed

- **The desk is made up.**
- **The intelligence is assumed, not proven.** Every hint was written in advance with full knowledge of the desk (124 evidence quotes, all checked against the source text at load). This is a lab-wide decision: the experiments ask what software should do once it can read like this, not whether a model can. There is no live model mode and there won't be one.

## Where it lives

The experiment is `content/experiments/relational-drop.html`, served at `/experiments/relational-drop/app/`. The notes for visitors are `content/experiments/relational-drop.md`, which become `/experiments/relational-drop/` with the experiment live at the top. Both that page and `/experiments/` show the experiment in an iframe with `?embed`.

- **Embed mode** (`?embed`): no top bar, no welcome card, a fresh desk every visit. A ghost cursor carries the studio lease the first time the whole frame is on screen (90% visible). It stops on the income sheet ("Adds ₹36,480 a year"), then on 5 January ("First rent at ₹41,040"), and takes about 8 seconds, so a first-time visitor sees one file speak to two different kinds of thing, then "Try carrying this" stays by the lease until the first pickup. The lease sits top left because that is where people start: it speaks to five things, all of them easy to read. The renewal used to sit there, but it speaks to 19 things (22 hints), which lit up nearly the whole desk on a first carry and made every drag look like that. Under the frame, a "Compare with ordinary drag and drop" toggle and a Reset link talk to the experiment through `postMessage`. Only one frame on a page is awake at a time: the most visible one, once over 55% on screen, in full color. The others are grey and still, and a frame that falls asleep mid-demonstration plays it again when it wakes. Starting to use a frame wakes it even when it is mostly off screen. Messages from the page: `lab:hello` (asks for state, in case the frame loaded first), `lab:compare`, `lab:reset`, `lab:visible`, `lab:sleep`. Back from the experiment: `lab:state` with `ready`, `dirty`, `compare` and `touch`. The frame is sized to fit the screen's height as well as its width. Below 1000px wide, below 560px tall, or on touch screens, a looping recording takes the frame's place (no warning text). The recording is made by `record.mjs` in this folder: Chrome's screencast at 2x, then a virtual camera that starts wide and moves in close enough to read each hint, the evidence card and the comparison. It shows the built-in demonstration, then the renewal lighting up the desk, held over last year's agreement and dropped. About 23 seconds, 1080 by 810, under 3 MB, and it only loads and plays on screens that show it.
- **Standalone mode** (no flag): the top bar (with a link back to the notes), the welcome card and the Lab panel (how much speaks, placebo trial, session trace).
- **Look**: the site around it is black and white. The desk inside is deliberately colorful: a bright wallpaper, colored file types, folders and contacts, full-color photos, blue for information and coral for risks or conflicts.

## Limitations

- The desk is staged: one contract touches many things. A real desktop is mostly unrelated material, and the signal-to-noise ratio would be far worse.
- One person trying it isn't evidence. The Normal comparison and the placebo trial are controls you can feel, not a study.
- Privacy is not modelled. A real system has to read everything on the machine for this to work.
- The pointer has to pass near a target for its hint to show, so discovery depends on where you happen to move. That might be a feature (exploration) or a flaw (things far from your path stay unseen). The "Everything at once" setting lets you compare.
- Touch works on tablets, but the desk is designed for a pointer on a wide screen. On phones and tablets the website shows a recording instead, which shows the idea but not how it feels to carry something.

## Questions this raises

1. Did carrying surface something you wouldn't have thought to look for? Would a chat assistant have raised it unprompted?
2. Where is the line between a helpful whisper and noise? Is it the number of hints, their length, or their confidence?
3. Does focus feel like the computer understanding you, or like things shifting under your hand?
4. In the placebo trial, are wrong hints noticed? If not, the evidence check is carrying all the trust, and the hints themselves aren't.
5. Does it slow you down when you already know where something goes?
6. Does the hint belong on the target, at the pointer, or on the carried object?
7. Is the drop action even needed? Perhaps the value is in the carrying and the drop is incidental.
8. For website visitors: does the three-second demonstration teach enough, or too much?

## Ideas not yet built

- Carrying two things at once (a selection) and seeing what the *pair* means.
- Hints that answer back: drop on the hint itself to get a different action.
- Letting the desk remember what you lingered on as precedent, not a stored preference.
- A messy, realistic desk (200 files) to test silence at scale.
