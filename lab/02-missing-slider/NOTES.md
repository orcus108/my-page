# Lab 02: The missing slider

## Hypothesis

Design tools give you controls named after properties (weight, radius, hue), picked in advance by whoever made the tool. They help once you can say what you want in those terms. Early on you usually can't. You can only point: "that older version felt warmer".

If a control can come from a gesture between two of your own versions, named in plain words after the difference, and you can pull it apart when it goes too far, then:

1. **Pointing is enough to get a control.** Dropping an older version onto the current one gives you a slider for exactly the distinction you meant, without having to say it in property terms first.
2. **Overshoot is information.** When one slider goes too far, splitting it shows which part of the difference you wanted. "Less corporate" turns out to be hand-lettered type in a strict grid, which no single slider and no single property finds.
3. **The name does real work.** A slider called "formal ↔ handmade" is easier to trust and steer than the same slider with no name. (This one might be wrong. The Lab menu tests it.)

Running threads it tries: intelligence in the rules of the interface, not in a character (the tool changes what controls exist, and nothing talks); manipulation as communication (the drop is the request, the split is the clarification).

## What was built

A poster for a fictional small press fair. Version 6 is today's poster and feels too corporate. Five earlier versions sit in a column on the left: v1 a photocopied first sketch, v2 warm and handmade, v3 loud acid yellow, v4 quiet sage, v5 the same layout as today in warm colours.

- **The poster** is drawn from about 20 numbers: three axes of a variable font (weight, casual, slant), tracking, headline size, alignment, rotation, scatter, spacing, corner radius, roughness, wave, grain, misregistration, and three colours. Each version is one set of those numbers. Paper and ink colours blend in OKLab; the accent blends in OKLCH around the hue wheel, so it stays saturated halfway (OKLab went through a muddy mauve between blue and tomato).
- **Carry**: dragging a version shows a card over the poster: "v2 differs from today's poster in its" and then the slider's name, poles and ingredients. The poster doesn't change until you drop.
- **Drop**: the card becomes a slider in the panel, below Font size and Margins, as if it had always been a control. Its ingredients (type, colour, paper, alignment, ...) are listed under it.
- **Blend**: moving the slider moves the poster from today's version toward that one, only along the slider's ingredients. Sliders from different versions add up. The poster eases toward its target rather than snapping.
- **Pull apart**: pull a slider down by its name past about 44px (or spread two fingers on a trackpad), or press Pull apart. It splits into its prewritten parts, each starting at the parent's value so the poster doesn't jump. v2 splits in two, then each part splits again; v4 splits in three; v5 is only colour and refuses with a short explanation. Join averages the parts back into one.
- **Normal mode**: one control per property (17 of them: weight, casual, slant, letter spacing, headline size, alignment, rotation, scatter, margins, corner radius, roughen, wave, three rows of colour swatches, grain, offset print). Dropping a version replaces the whole poster, with undo.
- **Lab menu** (standalone only): hide the slider names (a slider becomes "Slider from v2" with poles "now" and "v2", its parts become "Part 1", "Part 2", and the carry card drops its words too), hide the ingredients, counts (sliders made, pulled apart, joined, moves, Normal-mode changes), reset.

## What is assumed

- **The poster and its versions are made up.**
- **The naming and the splitting are assumed, not proven.** The blend itself is arithmetic and real: a slider is the difference between two sets of numbers, restricted to its ingredients. The parts that would need a model are written in advance for each version: the name, the poles, which ingredients belong to which part, and where it comes apart. Same lab-wide decision as 01: no live model, and there won't be one.

## Where it lives

The experiment is `content/experiments/missing-slider.html`, served at `/experiments/missing-slider/app/`. The visitor notes are `content/experiments/missing-slider.md`, which become `/experiments/missing-slider/` with the experiment live at the top.

- **Source**: the HTML is one self-contained file of about 206 KB. Most of that is the font (below), inlined as a data URL so the poster never renders in a fallback face. To change the experiment, edit the HTML directly; the font line is long but stays on one line.
- **Font**: Recursive (SIL Open Font License 1.1, attribution in a comment above the `@font-face`), subset to the poster's characters and with the CRSV and MONO axes pinned to 0, leaving weight 300 to 1000, casual 0 to 1 and slant -15 to 0. Saved as WOFF because the machine it was made on had no brotli for WOFF2. If the poster's text changes, rebuild it with fontTools from the Latin woff2 Google Fonts serves for Recursive:

  ```bash
  TXT="Small press fair Fold Saturday 7 February 11 am to 6 pm Kiln Lane Studios, rooftop 40 makers · zines, prints, risograph Free entry No. 0123456789"
  python3 -m fontTools.subset recursive-latin.woff2 --text="$TXT" --output-file=sub.ttf
  python3 -m fontTools.varLib.instancer sub.ttf CRSV=0 MONO=0 -o pinned.ttf
  python3 -c "from fontTools.ttLib import TTFont; f=TTFont('pinned.ttf'); f.flavor='woff'; f.save('poster.woff')"
  base64 -i poster.woff | tr -d '\n'   # paste after data:font/woff;base64,
  ```

- **Embed mode** (`?embed`): no top bar and no welcome card; a fresh poster every visit. The first time the whole frame is on screen, a ghost cursor carries v2 onto the poster, pushes "Formal ↔ handmade" to halfway and then nearly all the way (where it's too much), pulls it apart, and takes Layout back to gridded, leaving hand-lettered type on a strict grid. About 14 seconds. It then rewinds to the starting poster and whispers "Drag this onto the poster" by v2. Moving the real pointer more than 240px, or clicking, stops it. Same `postMessage` protocol and same awake/asleep rules as 01.
- **Recording**: `record.mjs` in this folder records the demonstration with a camera that moves in on the panel when the slider appears and when it comes apart. About 15 seconds, 1080 by 810, 2.5 MB. Shown instead of the frame below 1000px wide, below 560px tall and on touch screens.
- **Standalone mode**: top bar with Lab, About and a link back to the notes; state is kept in localStorage.

## Limitations

- Five tidy versions that each differ in a nameable way is a kind setting. Real histories have versions that differ by accident, or in ways that don't name well.
- The names flatter. "Handmade" can feel right even when the slider does something you didn't want. Hiding the names in the Lab menu is the control for this, and it's untested.
- A blend only reaches what lies between two versions. It can't find a poster none of them points toward.
- The split structure is fixed per version. A real system would have to decide where a difference comes apart, and the useful split may depend on what the person was reaching for, not on the difference itself.
- Mouse and trackpad only. On phones and tablets the website shows the recording.
- One person trying it isn't evidence.

## Related work

Making controls from examples is well studied. Concept Sliders (Gandikota et al., 2023, ECCV 2024) trains a slider for a diffusion model from image pairs. SliderSpace (2025) decomposes a model's variation into many sliders automatically. Elemental Alchemist (2026) breaks a broad intent into a hierarchy of finer controls. Work on blending visualization designs gives one slider per preset; Misty (CHI 2025) blends example images into UI code. The claim here is narrower: a slider made by one gesture between two of your own versions, named in plain words, that you split yourself at the point it overshoots. I haven't found that combination, but I may have missed it.

## Questions this raises

1. Does the name help you steer, or only make the slider feel right? Compare with names hidden.
2. When a slider overshoots, does pulling it apart tell you what you meant, or just hand you more sliders?
3. Would you trust one slider that changes eight things? Does listing the ingredients help?
4. How many moves does the same final poster take in Normal mode?
5. Should the slider live in the panel with the built-in controls (as here), or somewhere that marks it as yours?
6. For website visitors: does the 14-second demonstration make the split legible, or does it read as just two more sliders?

## Ideas not yet built

- A slider between any two versions, not only today's and an older one.
- Renaming a slider by typing over its name, and the parts re-forming around the new name.
- Dropping a version onto a slider, to extend it past its far end.
- A messy, realistic history (40 versions, most of them near-duplicates) to see whether naming survives.
