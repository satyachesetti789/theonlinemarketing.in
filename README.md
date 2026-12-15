# The Online Marketing — theonlinemarketing.in

Marketing site for **The Online Marketing** (`theonlinemarketing.in`), an independent
growth & media consultancy. Design system v3 blends Apple clarity (white / `#F5F5F7` bands,
`#1D1D1F` ink, `#0071E3` primary actions, light footer) with Stripe-inspired gradients
(navy hero chart card, aurora dark bands, gradient headline accents, rich contact CTA card)
and COLLINS-inspired typography and structure.

## Structure

```
theonlinemarketing.in/
├── index.html                           ← home page (all sections)
├── 404.html                             ← branded custom 404 page (root-relative paths)
├── CNAME                                ← custom domain: theonlinemarketing.in
├── robots.txt                           ← crawler directives + sitemap link
├── sitemap.xml                          ← canonical sitemap (home + 3 articles)
├── og-image.png                         ← 1200×630 Open Graph share card
├── css/
│   └── style.css                        ← single-layer shared stylesheet
├── js/
│   └── main.js                          ← menu, reveals, chart, counters, parallax, scroll-spy
├── assets/
│   ├── anvesh.jpg                       ← founder portrait (circular crop on site)
│   ├── satya.jpg                        ← founder portrait (circular crop; custom framing)
│   ├── icons/
│   │   ├── favicon-32.png               ← 32×32 PNG favicon fallback
│   │   └── apple-touch-icon.png         ← 180×180 iOS touch icon
│   ├── fonts/
│   │   ├── space-grotesk-var.woff2      ← headings (variable font, SIL OFL 1.1)
│   │   ├── dm-sans-var.woff2            ← body (variable font, SIL OFL 1.1)
│   │   ├── OFL-space-grotesk.txt        ← Space Grotesk license text
│   │   └── OFL-dm-sans.txt              ← DM Sans license text
│   └── README.txt
├── articles/
│   ├── incrementality-at-scale.html
│   ├── sampling-economics.html
│   └── redefining-lead-quality.html
├── scripts/
│   └── check.py                         ← zero-dependency validation (links, SEO, CSS, WCAG)
├── .github/workflows/ci.yml             ← CI checks on push & pull requests
├── .editorconfig
├── .gitignore
└── README.md
```

Pure static HTML/CSS/JS — no build step, no runtime dependencies, and zero external requests
(typefaces are self-hosted).

## Design system v3
- **Fonts (self-hosted, SIL OFL 1.1):** Space Grotesk variable (headings) and DM Sans variable
  (body) under `assets/fonts/` with upstream license files included.
- **Palette:** White `#FFFFFF` primary · `#F5F5F7` grey bands & footer · `#000000` dark bands ·
  ink `#1D1D1F` · accessible muted text `#59595E` (light) / `#A1A1A6` (dark) · `#0071E3`
  buttons · `#0062CC` accessible text links · `#64D2FF` links/accents on dark · `#D2D2D7`
  borders · `#0A2540` navy hero chart card · accessible multi-colour capability accents
  (all >= 5.0:1 on white) · Stripe-gradient contact CTA card.
- **Layout:** 1440px max width · responsive CSS grid · 120px desktop sections (76px/72px
  mobile) · header 84px desktop / 68px mobile · circular founder portraits and author chips.

## Sections & features
Hero with animated chart & parallax · **Growth-Engine infographic** (dark band with drawing
curve, four pulsing stage nodes DIAGNOSE → DESIGN → DEPLOY → COMPOUND, mobile-readable stage
list, reconciled proof metrics with `*` disclaimer) · brand marquee · capabilities grid ·
manifesto band · selected experience with count-up metrics · About us with circular founder
portraits · Articles (3 internal sub-pages + Anvesh's public playbooks) · approach · FAQ ·
contact (Calendly + `mailto:hello@theonlinemarketing.in` + WhatsApp +91 81431 30661) ·
Apple-style light footer · `scaleX` scroll progress bar · `.js`-scoped reveals (progressive
enhancement safe when JS is disabled) · reduced-motion safe · full canonical/OG/Twitter tags
and JSON-LD on `index.html` and every article page (`ProfessionalService`, `FAQPage`,
`Article`, `BreadcrumbList`).

## Run & verify locally
```bash
python3 -m http.server 8000     # → http://localhost:8000
node --check js/main.js         # syntax check
python3 scripts/check.py        # links, anchors, SEO/JSON-LD, CSS, WCAG AA, reading times
```

## Deploy — GitHub Pages (custom domain)
1. Push to `main` (GitHub Actions runs `node --check js/main.js` and `python3 scripts/check.py`).
2. Repo → **Settings → Pages** → Source: *Deploy from a branch* → `main` / `/ (root)` → Save.
3. **Custom domain**: `theonlinemarketing.in` → Save → keep **Enforce HTTPS** enabled.
4. DNS records: four apex `A` records (`185.199.108.153`–`111.153`) and `www` `CNAME` to
   `<username>.github.io`.

## Upload golden rule
If using GitHub's web uploader instead of Git, **drag folders (`css`, `js`, `articles`,
`assets`, `scripts`), never loose files** — loose files land at the repo root and break
relative paths (this caused a live 404 incident once already).

## Keeping pages in sync
Header, navigation, CTA, footer, email, and `theme-color` markup are duplicated across
`index.html`, `articles/*.html`, and `404.html` so the site needs no build step. Run
`python3 scripts/check.py` after every edit to catch drift automatically.

## Open items
- [ ] Replace `assets/satya.jpg` with a centered headshot (then remove `.portrait--satya` /
      `.mini--satya` framing overrides in `css/style.css` and HTML)
- [ ] Add a repository `LICENSE` if desired for the site's original code and copy (bundled
      fonts already include their required SIL OFL 1.1 texts in `assets/fonts/`)
- [ ] Optional privacy-friendly analytics (e.g., Plausible) before `</head>`
