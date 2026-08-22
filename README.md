# Rauf — Automation Engineering Portfolio

Static site. No build step, no dependencies, no framework. Open `index.html` and it works.

## Deploy to GitHub Pages

1. Push these files to the repo root (or to `/docs`).
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `/ (root)`.
3. Wait ~60s.

`.nojekyll` is included so GitHub serves the `assets/` folder untouched.

## Structure

```
index.html                      the whole page
assets/css/style.css            single stylesheet, includes the print rules
assets/js/main.js               progressive enhancement only
assets/img/*.jpg                9 screenshots from the live n8n instance
Rauf-Automation-Engineering.pdf print version, A4, selectable text
```

## Scope

Fifteen of the twenty-one workflows on the instance are documented. The six left out are
a one-node MCP scratch pad, the superseded first draft of the mail assistant, two one-off
provisioning workflows, and two small reporting workflows that read a sheet the ingest
pipeline already fills. The headline still says 21 built, and the index note explains the gap.

If you add one back, it needs: a row in the index table, a count bump on its estate card in
section 01, and a mention in the capability ladder refs. Search for `Workflow index` and
`class="cnt"`.

## Visuals

Architecture is carried by **7 hand-authored inline SVG diagrams**, not by screenshots.
They live directly in `index.html` and are styled by the `.dg-*` classes in the
stylesheet, so they inherit the site palette and stay sharp at any zoom and in print.

Screenshots are used only where a real n8n canvas is legible at page width, as
evidence that the instance exists. Everything from n8n's own UI chrome — sidebar,
header, toolbars, the "Setup evaluations" promo — is cropped out.

If you re-capture any screenshot, crop n8n's chrome first and check the node
labels are readable at roughly 1100px wide. A zoom-to-fit shot of a 49-node
workflow is never legible; that is what the diagrams are for.

## PDF

Regenerate after editing:

```bash
npm i playwright
node - <<'JS'
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + process.cwd() + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.evaluate(async () => {
    document.querySelectorAll('img[loading]').forEach(i => i.loading = 'eager');
    document.querySelectorAll('.rv').forEach(e => e.classList.add('rv-in'));
    await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  });
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: 'Rauf-Automation-Engineering.pdf', format: 'A4', printBackground: true,
    margin: { top: '14mm', bottom: '14mm', left: '12mm', right: '12mm' } });
  await b.close();
})();
JS
```

Do **not** use a browser "save page as PDF" extension. Those rasterise the whole
page through jsPDF into a handful of 14400pt sheets — the earlier export came out
at 22 MB with no selectable text. The script above produces 47 A4 pages at ~1.4 MB.

## Before sending

- [ ] Contact block: phone, LinkedIn, GitHub. Search `raufnir.in@gmail.com` — three places.
- [ ] `og:url` and a canonical link, once the Pages URL exists.
- [ ] Section 04 states plainly that the DH ledger webhook currently 404s. Re-add the
      live URL once the workflow's production webhook is registered again.
- [ ] Stats are hardcoded as of 22 Aug 2026. They live in the `data-count` attributes
      on the stat rail and in a few sentences; grep for `565` and `643`.
