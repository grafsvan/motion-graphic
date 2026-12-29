---
name: motion-graphic
description: Make animated graphics from data and text with code and render them to video - title cards, product and price cards, lists, counters, charts, quotes, photo and colour splits, logo endings, and transparent name strips for other footage. Use for "motion graphics", "animated title/price/chart", "logo animation", "მოუშენ გრაფიკა", "ანიმაციური ტექსტი", "ფასის ბარათი ვიდეოში", "ლოგოს ანიმაცია", "анимированная графика", "моушн", "анимация логотипа". Not for cutting real footage (montage) or drawn illustration films (auto-animation).
---

# motion-graphic

You write a small JSON file of scenes. A browser draws every frame from the time alone, ffmpeg makes the video. The same file gives any format.

## Where things are

`scripts/`, `examples/` and `references/` are inside this skill's own folder: call them by their full path (`node "<skill folder>/scripts/render.mjs" ...`). Write specs and results in the user's project folder, never in the skill folder.

**Brand:** for a Charcho (ჩარჩო) video use `"brand": "charcho"`. Anyone else: their own brand folder (copy `brands/neutral`, fill in `brand.json`). With no brand given the scripts use `neutral`.


## Steps

1. **Settle** the one thing the viewer should remember, where it will be shown (reel 9:16, feed 4:5 or 1:1, screen 16:9) and the language. Real photos and exact prices come from the user.
2. **Write the spec.** 6 to 20 seconds, one idea a scene. Hook in the first scene, `logo` last. Fields: [references/scenes.md](references/scenes.md). Start from [examples/all-scenes.json](examples/all-scenes.json).
3. **Check:** `node scripts/render.mjs spec.json --check`. Repair every `CHECK:` line.
4. **Look before you render.** `node scripts/render.mjs spec.json --scale 0.5 --still 1.5,4,7 --out look.png`, then open the pictures yourself. Look for text over a face or product, weak contrast, a crowded scene, a cropped product.
5. **Render:** `node scripts/render.mjs spec.json --out film.mp4`. A minute of full-size film takes about 10 minutes on a modest computer; use `--scale 0.5` for drafts.
6. **Sound:** a `film.cues.json` appears next to the video. With the `ear-double` skill: `ear.mjs score film.cues.json --video film.mp4 --out film-sound.mp4`.
7. Give the user the file, its length and format, and anything you assumed.

## Design

- Time to read: 0.3 s a word plus 1 s, for every scene. Too much text means two scenes, not smaller letters.
- Change `tone` between scenes with a reason: a new thought, a product, the ending. Two or three tones a film.
- One kind of transition for most cuts. `iris` or `up` once, for the turn of the story.
- A chart starts at zero, names its source in `source`, and has one highlighted bar.
- A scene no template covers: `"type": "code"`, a file with `draw(root, tools)` that returns a function of time (example: `examples/orbit.js`). Use only the given time, never `Date` or `Math.random`, or frames will flicker.

## House rules

- Answer in the user's language. Ask at most one round of questions, only for facts you cannot decide yourself; state every other assumption in one line and go on.
- Never invent a price, a material, a date, a review or a fact about the business. Leave it out or ask.
- Follow `rules` in the brand's `brand.json`.
- Nothing is published, sent or paid for without a clear yes to that exact step.
