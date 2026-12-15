Change one fact in a document and only that fact changes. Move a trip from December to June, and the plan still says "swim at Marari beach", even though in June the monsoon sea is too rough to swim in. You find out by rereading, if you reread.

Spreadsheets fixed this for numbers in 1979: change a cell, and everything that depends on it updates. Nothing has done the same for plans written in words, because the software couldn't tell why a line was there. If it can read, it can.

## The idea

A plan could know what each line rests on. Change a detail, and the lines that no longer follow fade, with a thread back to what broke them and a note in the margin saying why, in one sentence. The rest stay as they were, and the plan says so: "All 12 lines still hold".

The part I find most interesting is what turns up in between. Some lines rest on things nobody wrote down. The swim assumes dry weather. The viewpoint walk assumes everyone can manage a climb. Nobody wrote those down because nobody thought of them as decisions. When a change breaks one, it appears under the details, labelled "Never written down", and stays there. The plan shows you an assumption you didn't know you'd made.

Nothing rewrites itself. AI trip planners regenerate the whole plan when you change something, which throws away what you'd already decided. Here the plan only marks what broke. You decide whether to keep the line anyway or cross it out.

## How it works

The plan is a made-up family's four days in Kerala at the end of December. Three details sit on the left: the dates, the city they're starting from, and who's coming.

- Click any option to change a detail. Lines that no longer follow fade, threads run to them from what changed, and each one gets a note in the margin.
- The threads pass through any unwritten assumption the change broke. Adding Paati, the grandmother, breaks "Everyone can manage a climb", and that takes the viewpoint walk and the homestay's 90 steps with it.
- Some changes break nothing. Starting from Bengaluru instead of Chennai changes the detail, and the plan says all 12 lines still hold.
- Each note offers two choices: keep the line anyway, or cross it out.

On a computer, a plain note is one click away under the frame. It's the same plan, but changing a detail changes nothing else.

## What's assumed

Working out what each line depends on is the part that would need a model. Here it was written in advance, along with every reason. So this tests what a plan should do once it can read itself, not whether a model would read it correctly.

The family and their plan are made up. The places are real, and what's said about them is simplified.

## What's been done before

Tracking what depends on what is old. Spreadsheets recompute dependent cells, and reactive notebooks like Observable rerun dependent code. In AI research, Jon Doyle's truth maintenance system (1979) recorded why each conclusion was believed and withdrew it when a premise went away. Johan de Kleer's assumption-based version (1986) tracked which assumptions each conclusion rested on.

What I haven't seen is that idea in a document people write in plain words, with the reasons readable in the margin, unwritten assumptions surfacing as they break, and nothing rewritten for you. I may have missed something.

## Limits

- The hard part is finding every dependency, and this doesn't test it. Here they were all written in advance. A real system has to find them, and an assumption it never notices is never flagged. Silence would then mean either "nothing broke" or "it didn't see", and the screen looks the same either way.
- "All 12 lines still hold" is a strong claim. If it's wrong even once, people would stop trusting it, and probably reread anyway.
- Twelve lines and three details make a small, tidy plan. Real plans are longer and half-written, and they're spread across chats and bookings.
- An unwritten assumption only appears when it breaks. The plan can't show you what else it rests on. The Lab menu in the full-screen version lists all five, for comparison.
- I haven't watched anyone else use it yet, so none of this is evidence.

## Open questions

- Did a flag catch something you'd have missed on a reread?
- Does "All 12 lines still hold" reassure you, or make you check less than you should?
- Did the unwritten assumptions feel like things you knew, or things you learned?
- Is a faded line enough, or does it need the reason? The Lab menu can hide the reasons.
- Would you rather the plan fixed itself? What would you lose?

## Not built yet

- Writing your own lines, and having them read as you type.
- Suggested replacements that you accept one at a time, so the plan still never changes without you.
- A plan shared by several people, where your change breaks a line someone else wrote.
