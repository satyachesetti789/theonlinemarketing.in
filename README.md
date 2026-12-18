# The Online Marketing — theonlinemarketing.in

Marketing site for **The Online Marketing** (`theonlinemarketing.in`), an independent
growth & media consultancy. Design system v4 pairs Apple clarity (white / `#F5F5F7` bands,
`#1D1D1F` ink, `#0071E3` primary actions, light footer) with Stripe-inspired gradients
(navy scorecard hero card, aurora dark bands, gradient headline accents, rich contact CTA)
and conversion-focused B2B portfolio architecture.

> **Public repository notice:** GitHub Pages serves this repository publicly. Never commit
> private credentials, tracking secrets, confidential client sheets, unredacted spend data,
> or client names without written permission.

## Structure

```
theonlinemarketing.in/
├── index.html                               ← home page (v4 conversion layout)
├── privacy.html                             ← legal / privacy notice
├── 404.html                                 ← branded custom 404 page (root-relative paths)
├── CNAME                                    ← custom domain: theonlinemarketing.in
├── robots.txt                               ← crawler directives + sitemap link
├── sitemap.xml                              ← canonical sitemap (home, 4 work, 3 articles, privacy)
├── og-image.png                             ← 1200×630 Open Graph share card
├── css/
│   └── style.css                            ← shared design tokens & v4 components
├── js/
│   └── main.js                              ← BOOKING_URL, data-track, reveals, modals, inquiry form
├── work/
│   ├── dominos-india-incrementality.html    ← Prior role case study
│   ├── mars-petcare-sampling.html           ← Prior role case study
│   ├── lead-quality-pilot.html              ← Prior pilot case study
│   └── sme-advisory-case.html               ← Client advisory template ([TODO] real data)
├── articles/
│   ├── incrementality-at-scale.html
│   ├── sampling-economics.html
│   └── redefining-lead-quality.html
├── assets/
│   ├── anvesh.jpg                           ← founder portrait (circular crop)
│   ├── satya.jpg                            ← founder portrait (circular crop; custom framing)
│   ├── icons/
│   │   ├── favicon-32.png                   ← 32×32 PNG favicon fallback
│   │   └── apple-touch-icon.png             ← 180×180 iOS touch icon
│   ├── fonts/
│   │   ├── space-grotesk-var.woff2          ← headings (variable font, SIL OFL 1.1)
│   │   ├── dm-sans-var.woff2                ← body (variable font, SIL OFL 1.1)
│   │   ├── OFL-space-grotesk.txt            ← Space Grotesk license text
│   │   └── OFL-dm-sans.txt                  ← DM Sans license text
│   └── README.txt
├── scripts/
│   └── check.py                             ← zero-dependency validation (links, SEO, nav, CSS, WCAG)
├── .github/workflows/ci.yml                 ← CI checks on push & pull requests
├── .editorconfig
├── .gitignore
└── README.md
```

Pure static HTML/CSS/JS — no build step, no runtime dependencies, self-hosted fonts.

## Architecture highlights
- **Centralized booking link:** `BOOKING_URL` in `js/main.js` points every primary CTA
  (`Book a 30-min audit`) to the configured Calendly meeting. Email CTAs open a direct
  `mailto:hello@theonlinemarketing.in` compose link.
- **No count-up metric flashes:** Real metrics render immediately in HTML (`+17%`, `655K`,
  `−40%`, `+25%`, `₹7Cr+`, `+22%`, `−50%+`, `4,000+`). No JS mutates numeric text.
- **Analytics hooks ready:** Every page carries a commented GA4/Plausible snippet in `<head>`,
  and `js/main.js` fires safe no-op events for `data-track` (`book_call_click`,
  `whatsapp_click`, `email_click`, `case_study_open`, `sample_deliverable_open`, `form_submit`).
- **Accessible deliverable modals & inquiry form:** Sample deliverables open in native
  keyboard-accessible dialogs (`Escape` returns focus); the 4-field pre-qualification form
  falls back cleanly to a prefilled `mailto:` until `data-endpoint` is set.
- **Capabilities:** Nine integrated disciplines include content strategy, website design, and
  AI agent creation; the AI capability links to the Mira Health AI demo. CSS-only 3D card depth
  and orbit animations respect `prefers-reduced-motion`.
- **Attribution discipline:** Experience badges distinguish *Prior role*, *Prior pilot*, and
  *Client advisory* cleanly without repeating boilerplate disclaimers.

## Run & verify locally
```bash
python3 -m http.server 8000     # → http://localhost:8000
node --check js/main.js         # syntax check
python3 scripts/check.py        # links, anchors, SEO/OG alt/JSON-LD, nav sync, CSS, WCAG AA
```

## Deploy — GitHub Pages (custom domain)
1. Push to `main` (GitHub Actions runs `node --check js/main.js` and `python3 scripts/check.py`).
2. Repo → **Settings → Pages** → Source: *Deploy from a branch* → `main` / `/ (root)` → Save.
3. **Custom domain**: `theonlinemarketing.in` → Save → keep **Enforce HTTPS** enabled.
4. DNS records: four apex `A` records (`185.199.108.153`–`111.153`) and `www` `CNAME` to
   `<username>.github.io`.

## Upload golden rule
If using GitHub's web uploader instead of Git, **drag folders (`css`, `js`, `work`, `articles`,
`assets`, `scripts`), never loose files** — loose files land at the repo root and break
relative paths.

## Keeping pages in sync
Header, navigation (`Work`, `Packages`, `About`, `Articles`, `Approach`), booking CTAs,
footer (`Privacy`), email (`hello@theonlinemarketing.in`), and `theme-color` markup are
duplicated across `index.html`, `work/*.html`, `articles/*.html`, `privacy.html`, and
`404.html` so the site needs no build step. Run `python3 scripts/check.py` after every edit.

## Pre-launch `[TODO]` placeholder checklist
- [ ] Uncomment GA4 or Plausible snippet in `<head>` of all HTML pages
- [ ] Set `data-endpoint` on `[data-inquiry-form]` in `index.html` (Formspree / Web3Forms / Basin)
- [ ] Confirm `ProfessionalService` JSON-LD `address`, `areaServed`, and LinkedIn `sameAs` in `index.html`
- [ ] Fill legal entity name, registered address, and active analytics details in `privacy.html`
- [ ] Fill pricing, durations, and minimum spend bands in `#packages` (`index.html`)
- [ ] Verify attribution wording for Domino's India extra metrics (`+35%`, `+11%`, `5 pilots`) in `work/dominos-india-incrementality.html`
- [ ] Confirm pilot dates in `work/lead-quality-pilot.html`
- [ ] Populate 1–2 anonymized active consulting cases in `work/sme-advisory-case.html` (and update banner copy on `index.html`)
- [ ] Supply Satya Chesetti's education, certifications, years, and key prior roles in `index.html` `#about`
- [ ] Replace `assets/satya.jpg` with a centered `800×800` headshot (then remove `.portrait--satya` / `.mini--satya` framing overrides)
- [ ] Confirm `SS` vs `SC` initials for Satya Chesetti
- [ ] Collect 2–3 real quotes and uncomment `#proof` in `index.html`
- [ ] Optionally approve client logos / anonymized sector marks in the Trust Bar
- [ ] Optionally embed 60–90s Loom walkthroughs in `/work/*.html`
- [ ] Add a root `LICENSE` if desired (font SIL OFL 1.1 texts are already in `assets/fonts/`)

## Monthly zero-NDA brand teardown template
Publish one teardown per month under `articles/` to build search authority and inbound trust
without needing client NDAs. Copy the structure of an existing article page and cover:

1. **Brand & public funnel snapshot** — what a prospective buyer actually sees (ads in Meta Ad Library / Google Transparency Center, landing page, offer, checkout/lead form).
2. **What is working** — 2–3 specific, observable strengths.
3. **Top 3 leaks we would audit first** — concrete hypotheses (tracking, message match, lead qualification, mobile friction, or promo dependency).
4. **Measurement plan** — which primary metric and guardrail we would test in the first 30–90 days (no guessed internal revenue numbers).
5. **Clear editorial note** — state that the teardown uses public observations only and the brand is not a client.
