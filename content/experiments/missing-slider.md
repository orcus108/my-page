Design tools give you the controls their makers picked in advance: font, weight, corner radius, colour. They work when you know what you want in those terms. They don't help when all you can say is "this feels too corporate". Nobody turns that into twenty settings on the first try.

What you usually can do is point. That older version felt warmer. So this experiment starts there: drop the version that felt right onto the one that doesn't, and get a slider for the difference.

## The idea

A control can come from your own distinction instead of the tool's. You show it two versions, and it gives you one slider between them, named in plain words, like "formal ↔ handmade". Under the slider it lists what it changes.

The second half matters more. One slider is usually too blunt. If you push it too far, you can pull it apart, and it splits into the things it was made of: here, "type and colour" and "layout". That's often the moment you learn what you meant. In the demonstration, "less corporate" turns out to mean hand-lettered type in a strict grid. No single slider would have found that.

## How it works

The poster is for a made-up small press fair. Version 6 is today's, and it feels too corporate. Five earlier versions sit on the left.

- Drag an earlier version onto the poster. While it's over the poster, a card says how that version differs. Drop it, and the card becomes a slider in the panel, next to Font size, as if it had always been there.
- Move the slider and the poster moves between today's version and that one, but only in the ways the slider lists.
- Pull the slider down by its name, or spread two fingers on a trackpad, and it comes apart. Most split in two, one splits in three, and the colour-only one doesn't split at all. Join puts them back together.
- Sliders from different versions add up.

On a computer, an ordinary panel is one click away under the frame: 17 controls named after properties, where dropping a version just brings the whole version back.

## What's assumed

Most of a slider like this is arithmetic. Each version is a set of numbers, and the slider blends between two of them. That part is real.

Two things would need a model: naming the difference, and knowing where it comes apart. Here, both were written in advance for each of the five versions. So this tests whether the interaction is worth having, not whether a model would name things well.

The poster, the fair and its versions are made up.

## What's been done before

Making a control out of examples isn't new. Concept Sliders (Gandikota and others, 2023) trains a slider for an image model from pairs of images. SliderSpace (2025) pulls many separate sliders out of an image model automatically. Elemental Alchemist (2026) turns a broad intent into a hierarchy of finer controls. Research on blending visualization designs gives each preset its own slider.

What I haven't found is the moment this experiment is built around: you split the slider yourself, at the point it goes too far, and that's how you find out what you meant. I may have missed something.

## Limits

- Five tidy versions of one poster is a kind setting. Real version histories are messier, and two versions can differ in ways that don't name well.
- A name can flatter. "Handmade" sounds like what you wanted even when the slider does something else. The Lab menu in the full-screen version hides the names, so you can check whether they matter.
- Blending only reaches what's between two versions. It can't find a poster that none of them hints at.
- I haven't watched anyone else use it yet, so none of this is evidence.

## Open questions

- Does the name help you, or only make the slider feel right?
- When a slider overshoots, does pulling it apart show you what you meant, or just give you more sliders?
- Would you trust one slider that changes eight things at once?
- Can you reach the same poster with the ordinary panel, and how many moves does it take?

## Not built yet

- Making a slider from any two versions, not only from today's poster and an older one.
- Renaming a slider when its name is wrong.
- A real version history, with all its mess.
