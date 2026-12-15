# Lab: rethinking software in the age of intelligence

A series of small interactive experiments, each testing one hypothesis about how intelligent software could work. They are built to be explored, not demoed.

## Working principles

- Prioritise the depth of the interaction over the size of the application.
- How the interaction feels (visual design, responsiveness, animation, feedback) is part of what's being investigated.
- The intelligence is assumed, not proven. Responses are written in advance; the question is what software should do with it.
- Where useful, let the conventional interaction and the alternative be compared directly.
- Each experiment documents its hypothesis, its limitations and the questions it raises.
- A successful implementation is not a validated hypothesis.

## Running threads

- Intelligence in the rules of the interface, not in a character.
- Stable objects, fluid meanings.
- Manipulation as communication: what you do is also what you say.

## Experiments

| # | Name | Hypothesis in one line | Status |
|---|------|------------------------|--------|
| 01 | [Relational drop](01-relational-drop/NOTES.md) | Showing what a drop would mean, by content, while you carry, turns carrying into a way of finding what matters | On the website's experiments page |
| 02 | [The missing slider](02-missing-slider/NOTES.md) | A slider made by dropping one of your versions onto another, named after the difference and split when it overshoots, finds what you meant faster than controls named after properties | On the website's experiments page |
| 03 | [What still holds](03-what-still-holds/NOTES.md) | If a plan shows which lines stop following when a detail changes, and why, people catch what a reread would miss and find assumptions they never wrote down | On the website's experiments page |

Candidates: behaviour-based code review.

## Publishing

Experiments live in the website repo under `content/experiments/`: one self-contained HTML file each, a markdown file of notes for visitors, a looping recording and its first frame (`<slug>.mp4`, `<slug>.jpg`) for small and touch screens, and an entry in `experiments.json` (slug, number, title, one-line question). The notes page shows the experiment live above the notes. The site's black-and-white page frames each one; inside its frame, each experiment uses color freely.
