# Rauf — Automation Engineering Portfolio

Static site. No build step, no dependencies, no framework. Open `index.html` and it works.

## Deploy to GitHub Pages

1. Push these files to the repo root (or to `/docs`).
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `/ (root)`.
3. Wait ~60s.

`.nojekyll` is included so GitHub serves the `assets/` folder untouched.

## Structure

```
index.html                      home — hero, 3 case cards, ladder, mail
                                assistant, method, stack, availability, CTA
work/index.html                 full project index, workflow index table,
                                stack table, "Check it yourself"
work/<slug>/index.html          one page per case study, where the depth lives
assets/css/style.css            single stylesheet, includes the print rules
assets/js/main.js               progressive enhancement only
assets/img/*.jpg                21 screenshots from the live n8n instance
Rauf-Automation-Engineering.pdf print version, A4, 46pp, selectable text
```

Case study slugs: `fake-order-control-system`, `aged-creditors-tracker`,
`statement-ingest-pipeline`, `ehumu-signal-hub`, `conversational-systems`.

### Why it is split

The single page ran to roughly 9,900 words. A recruiter closed the tab long
before the contact block. The home page is now under 1,400 words and about a
ninety-second read; everything that was cut moved to `/work` rather than being
deleted. Nothing was thrown away, it was relocated.

Home shows exactly three case cards. Adding a fourth is how the old page
happened. If a project deserves attention, swap it in, do not append it.

### The conversion layer

Three things exist so a reader convinced anywhere on the page can act without
scrolling back to the top:

| Piece | Where | Note |
|---|---|---|
| Sticky bar | `.topbar` | Slides in once the hero is past. Four links plus the CV. Always visible on sub-pages. |
| Hero actions | `.hero-actions` | See case studies, plus the CV. Email sits directly below in `.hero-meta`. |
| Closing call | `#next` | Repeated at the foot of every page, home and sub-page alike. |

The PDF size label appears in **three** places on the home page and twice on
every sub-page. Search for `46 pp` after any regeneration and update all of
them, or the page will advertise a file size it no longer has.

## Scope

Fifteen of the twenty-one workflows on the instance are documented. The six left out are
a one-node MCP scratch pad, the superseded first draft of the mail assistant, two one-off
provisioning workflows, and two small reporting workflows that read a sheet the ingest
pipeline already fills. The headline still says 21 built, and the index note on `/work` explains the gap.

If you add one back, it needs: a row in the index table on `/work`, a count bump on its card in
`work/index.html`, and a case study page if it earns one. Search for `Workflow index` and
`class="case"`.

## Visuals

Architecture is carried by **7 hand-authored inline SVG diagrams**, not by screenshots.
They live in the case study pages under `work/` and are styled by the `.dg-*` classes in the
stylesheet, so they inherit the site palette and stay sharp at any zoom and in print.

Screenshots are used only where a real n8n canvas is legible at page width, as
evidence that the instance exists. Everything from n8n's own UI chrome — sidebar,
header, toolbars, the "Setup evaluations" promo — is cropped out.

### Screenshot rules — read before adding one

**1. The declared size must be the real size.** `.shot img` sets `width:100%` and
`height:auto`, so the browser derives the height from the file. If you also put
`width`/`height` attributes on the tag they must match the file exactly. Every
image on this page once declared `1600x757` regardless of what it actually was,
and `wf-grocery-whatsapp.jpg` was rendering squeezed 34% horizontally as a
result — the CSS was missing `height:auto`, so the fake ratio won.

**2. Crop n8n's chrome and the dead margin.** Sidebar, header, the zoom toolbar,
the orange *Execute workflow* button, and any flat black letterbox. Trimming the
dead border off the four instance shots took them from 1699px to ~1133px wide —
identical content, and now they land near 1:1 in the column instead of at 60%.

**3. Then decide whether it is legible, and be honest about it.** A screenshot
paints at most **1004px** wide at section level, or **952px** inside a project
card. Divide that by the file's pixel width:

| Ratio | Verdict |
|---|---|
| ≥ 0.80 | legible in place. `data-hint="Expand"` and nothing else. |
| < 0.80 | too small. Add `data-zoom`, **and** open its `<figcaption>` with `<b class="zoomnote">Click for a better view of the workflow.</b>` |

Five of the nine are in the second row. They are genuinely wider than the column
they sit in, and shrinking an n8n node label to eight pixels does not make it
evidence — so they say so, and send the reader to the lightbox where they render
1:1.

The sentence lives in the caption rather than on the image because a badge big
enough to read is a badge big enough to cover a node label. The small `EXPAND`
chip stays on the image and is always visible, not hover-only: it is the only
affordance a touch device ever gets.

A zoom-to-fit shot of a 49-node workflow is not legible at any of these sizes.
That is what the seven inline diagrams are for.

## Quality gate

This site has no build step, so `pnpm check` does not apply. The studio's static
gate is what "done" means here — a real browser, console errors, axe WCAG 2.2 AA
in both themes, horizontal overflow at 375/768/1440, alt text, dead anchors and
404s:

```bash
node "C:/Claude Projects/web-studio/static-gate/gate.mjs" "C:/Claude Projects/n8n Arsenal"
```

That checks the home page only. The gate takes one entry at a time, so every
sub-page needs its own run:

```bash
for p in work/index.html work/*/index.html; do
  node "C:/Claude Projects/web-studio/static-gate/gate.mjs" "C:/Claude Projects/n8n Arsenal" --page "$p"
done
```

All seven must exit 0 before anything ships. Never weaken it to get green. Two
things it has already caught since the split: sub-pages with no `<h1>` (the
project name is the page heading, styled to the h2 scale by `.sec-head h1`), and
inline links in `.lede` that were distinguished by colour alone.

Two things it will not catch, both of which have already been wrong here:

- **Contrast on text you did not think of as text.** Stat labels, captions,
  workflow refs and the footer all ran on `--ink-3`. It was `#6F665A` at 3.5:1,
  then `#8E8477`, which is 5.1:1 on the ground but only 4.5:1 on `--surface-2`.
  It is now `#9A9082`. `--ink-4` keeps the old value for rules and dots, never
  type.
- **Keyboard reach into scrolling boxes.** Every wide `<pre>`, table and diagram
  carries `data-scroll tabindex="0" role="region"` with a label. Add the same to
  any new one, or it becomes unreachable without a mouse.

## PDF

The dossier is what the CV button downloads. The hero, `#next` and the
footer all link to it, on every page. Regenerate it after any edit, or the site ships a file
that contradicts it:

```bash
npm i playwright        # once
node tools/render-pdf.mjs
```

46 A4 pages, ~1.9 MB, selectable text, diagrams still vector. The script forces
every `.rv` reveal open and every lazy image loaded before printing — skip that
and whole sections come out blank, because `.rv` starts at `opacity:0`.

The page count and size appear as a label in **three** places. Search for
`46 pp` and update all three whenever the output changes.

**`render-pdf.mjs` has not been updated for the split.** It still renders
`index.html` alone, which is now the short home page, so running it as-is would
replace a 46-page dossier with a two-page one. The committed PDF is still the
full document and the CV button still downloads it. Before the next regeneration
the script needs to walk `work/index.html` and each case study and concatenate
them, or the CV needs to become a separate, deliberately written file.

Do **not** use a browser "save page as PDF" extension. Those rasterise the whole
page through jsPDF into a handful of 14400pt sheets — the earlier export came out
at 22 MB with no selectable text.

## Before sending

- [ ] **LinkedIn, GitHub, phone.** Deliberately absent rather than guessed at —
      no placeholder link ships from this page. Add each as a `<dt>`/`<dd>` pair
      in the `.cta-side` list and mirror it in the footer `.sig`. Search for
      `LinkedIn, GitHub and a phone number belong here`.
- [x] `og:url` and a canonical link. Done — the site is live at
      `https://raufnir.github.io/automation/`, and `og:image` is absolute against
      the same origin. The case study pages carry no canonical of their own;
      each is reachable at exactly one URL, so there is nothing to disambiguate.
- [ ] The Aged Creditors case study states plainly that the DH ledger webhook currently 404s. Re-add the
      live URL once the workflow's production webhook is registered again.
- [ ] Stats are hardcoded as of 22 Aug 2026. They live in the `data-count` attributes
      on the stat rail and in a few sentences; grep for `565` and `643`.
