# (MTR) Formative 6 — GIT paper (40 questions)

Own data file: `hep/papers/mtr-formative-6.js`. Nothing else in the tree is touched,
so it merges beside the other papers without a conflict.

## What is in it

- `PAPER.items` — the 40 questions of the paper as sat, each with the Arabic
  `بيقول / وعايز` block (`ar`, no answer in it), the Arabic `reason` that names the
  correct answer and why it answers this question, and `why`: one Arabic line per
  **wrong** option, keyed by that option's exact text, saying why it is wrong and
  when it would be right. No shared teaching line anywhere.
- `circle` — `{l, p, x, y, w, h}`: lecture number, slide page, and the box as
  percentages of the slide image (1400×788). The ellipse is centred on the line that
  states the answer, placed from OCR line boxes on the slide itself, then checked by
  rendering the ellipse back onto the page and looking at it.
- `deck` + `SLIDES` — the page image for each circle, under `hep/git-slides/`
  (`si59-NN.webp`, `ibd-NN.webp`). WebP, quality 82, 1400 px wide.
- `BY_HASH` — the same `ar` / `reason` / `why` / `circle` keyed by `hashStem(question)`,
  the key the built app uses for its per-question maps. `hashStem` is exported and is
  the same function as the app's (`imul` 31, unsigned, base36).

## Lecture numbering

| deck | lecture | name |
|------|---------|------|
| si59 | 8 | Diseases of the Small Intestine (modified) — the canonical diarrhoea lecture, 59 slides |
| si45 | 9 | Diseases of the Small Intestine (original) — 45 slides |
| gastric | 10 | Gastric Diseases — 61 slides |
| ibd | 11 | Inflammatory Bowel Disease — 51 slides |

`si45`, `gastric` and `ibd` are declared for whoever wires the GIT section; only
`si59` and `ibd` are circled in this paper. Formative 6 has no oesophageal or
gastric-disease question, so nothing cites those two decks.

## Wiring it

The paper needs the same three things the other papers need: an entry in the
formatives list (`examId` 106), its per-question maps merged into the app's
`ar` / `reason` / `why` / circle lookups, and the slide URL map pointed at
`git-slides/`. `SLIDES` is already in that shape (`"si59-12" -> "git-slides/si59-12.webp"`).

One thing to know: the imported paper in `formatives-data.js` holds 39 items, not 40 —
the last question (Q40, stool microscopy/culture/sensitivity) is in the PDF but was
not imported. It is item 40 in this file with its full stem and options, so the paper
is complete here.
