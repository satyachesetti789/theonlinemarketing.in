#!/usr/bin/env python3
"""Zero-dependency static site validator for theonlinemarketing.in.

Run locally or in CI:
    python3 scripts/check.py
"""

from __future__ import annotations

import json
import math
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTENT_PAGES = [
    "index.html",
    "work/dominos-india-incrementality.html",
    "work/mars-petcare-sampling.html",
    "work/lead-quality-pilot.html",
    "work/sme-advisory-case.html",
    "articles/incrementality-at-scale.html",
    "articles/sampling-economics.html",
    "articles/redefining-lead-quality.html",
    "privacy.html",
]
ALL_HTML = CONTENT_PAGES + ["404.html"]

REQUIRED_FILES = [
    "CNAME",
    "404.html",
    "privacy.html",
    "robots.txt",
    "sitemap.xml",
    "og-image.png",
    "css/style.css",
    "js/main.js",
    "assets/anvesh.jpg",
    "assets/satya.jpg",
    "assets/icons/favicon-32.png",
    "assets/icons/apple-touch-icon.png",
    "assets/fonts/space-grotesk-var.woff2",
    "assets/fonts/dm-sans-var.woff2",
    "assets/fonts/OFL-space-grotesk.txt",
    "assets/fonts/OFL-dm-sans.txt",
]

errors: list[str] = []


def fail(msg: str) -> None:
    errors.append(msg)


def rel_lum(hex_c: str) -> float:
    hex_c = hex_c.lstrip("#")
    rgb = [int(hex_c[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    rgb = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]


def contrast_ratio(fg: str, bg: str) -> float:
    l1, l2 = rel_lum(fg), rel_lum(bg)
    return (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)


def check_required_files() -> None:
    for rel in REQUIRED_FILES:
        path = ROOT / rel
        if not path.is_file():
            fail(f"Missing required file: {rel}")
        elif rel.startswith("assets/fonts/OFL-") and "SIL Open Font License" not in path.read_text(encoding="utf-8"):
            fail(f"{rel}: does not appear to contain the SIL Open Font License text")


def check_html_pages() -> None:
    expected_copyright = "Copyright © <span id=\"year\">2026</span> theonlinemarketing.in — The Online Marketing. All rights reserved."
    expected_theme = '<meta name="theme-color" content="#ffffff">'

    for rel in ALL_HTML:
        path = ROOT / rel
        if not path.is_file():
            continue
        text = path.read_text(encoding="utf-8")

        # Obsolete email / Gmail compose / inline handlers
        if "satyachesetti786@gmail.com" in text:
            fail(f"{rel}: contains deprecated email satyachesetti786@gmail.com")
        if "mail.google.com/mail/" in text:
            fail(f"{rel}: contains Gmail-only web compose link instead of mailto:")
        if "calendly.com/satyachesetti789/30min" in text:
            fail(f"{rel}: contains personal Calendly slug instead of centralized booking link")
        if re.search(r"\bon(?:error|click|load|mouseover)\s*=", text, re.I):
            fail(f"{rel}: contains inline event handler (blocks strict CSP)")

        # Cross-page consistency
        if expected_copyright not in text:
            fail(f"{rel}: copyright line does not match standard format")
        if expected_theme not in text:
            fail(f"{rel}: theme-color meta tag does not match #ffffff")
        if "hello@theonlinemarketing.in" not in text:
            fail(f"{rel}: missing contact email hello@theonlinemarketing.in")
        if 'privacy.html' not in text:
            fail(f"{rel}: missing footer link to privacy.html")
        if 'class="btn navcta"' in text and 'Book a 30-min audit <span class="arw"' not in text:
            fail(f"{rel}: navcta button copy out of sync (expected 'Book a 30-min audit')")
        if 'aria-label="Primary"' in text:
            for nav_label in (">Work</a>", ">Packages</a>", ">About</a>", ">Articles</a>", ">Approach</a>"):
                if nav_label not in text:
                    fail(f"{rel}: primary nav link out of sync (missing {nav_label})")

        # Duplicate IDs
        ids = re.findall(r'\bid="([^"]+)"', text)
        for dup in sorted({x for x in ids if ids.count(x) > 1}):
            fail(f"{rel}: duplicate id='{dup}'")

        # target=_blank must carry noopener and noreferrer
        for tag in re.findall(r'<a\b[^>]*target="_blank"[^>]*>', text):
            m = re.search(r'rel="([^"]*)"', tag)
            tokens = set((m.group(1) if m else "").split())
            if not {"noopener", "noreferrer"}.issubset(tokens):
                fail(f"{rel}: target='_blank' link missing rel='noopener noreferrer': {tag[:80]}")

        # Internal links, assets, and fragment anchors
        for attr, val in re.findall(r'(href|src)="([^"]+)"', text):
            if val.startswith(("http://", "https://", "mailto:", "tel:", "data:", "#")):
                continue
            target_part, _, frag = val.partition("#")
            if target_part.startswith("/"):
                resolved = ROOT / target_part.lstrip("/")
                if target_part == "/":
                    resolved = ROOT / "index.html"
            else:
                resolved = (path.parent / target_part).resolve()
            if not resolved.exists():
                fail(f"{rel}: broken {attr}='{val}'")
            elif frag and resolved.suffix == ".html":
                target_txt = resolved.read_text(encoding="utf-8")
                if f'id="{frag}"' not in target_txt:
                    fail(f"{rel}: broken fragment {attr}='{val}'")

        for frag in re.findall(r'href="#([^"]+)"', text):
            if f'id="{frag}"' not in text:
                fail(f"{rel}: broken local anchor href='#{frag}'")

        # SEO + structured data checks on indexable content pages
        if rel in CONTENT_PAGES:
            for marker in [
                'rel="canonical"',
                'property="og:title"',
                'property="og:description"',
                'property="og:url"',
                'property="og:image"',
                'property="og:image:width"',
                'property="og:image:height"',
                'property="og:image:alt"',
                'name="twitter:card"',
                'name="twitter:image"',
                'name="twitter:image:alt"',
                'name="author"',
                'rel="apple-touch-icon"',
            ]:
                if marker not in text:
                    fail(f"{rel}: missing metadata '{marker}'")

            ld_blocks = re.findall(
                r'<script type="application/ld\+json">(.*?)</script>', text, re.S
            )
            if not ld_blocks:
                fail(f"{rel}: missing JSON-LD structured data")
            for idx, raw in enumerate(ld_blocks, 1):
                try:
                    json.loads(raw)
                except json.JSONDecodeError as exc:
                    fail(f"{rel}: invalid JSON-LD block #{idx}: {exc}")

        # Article reading time check (~200 wpm)
        if rel.startswith("articles/"):
            body_m = re.search(
                r'<div class="post-body">(.*?)</div>\s*<div class="post-bio', text, re.S
            )
            rt_m = re.search(r"(\d+)\s*min read", text)
            if not body_m or not rt_m:
                fail(f"{rel}: could not verify reading time")
            else:
                words = len(re.sub(r"<[^>]+>", " ", body_m.group(1)).split())
                expected_min = max(1, math.ceil(words / 200))
                claimed_min = int(rt_m.group(1))
                if abs(claimed_min - expected_min) > 1:
                    fail(
                        f"{rel}: reading time mismatch ({words} words -> ~{expected_min} min, claims {claimed_min} min)"
                    )


def check_css() -> None:
    css_path = ROOT / "css/style.css"
    if not css_path.is_file():
        return
    css = css_path.read_text(encoding="utf-8")

    # Brace balance (ignoring comments)
    stripped = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    if stripped.count("{") != stripped.count("}"):
        fail(
            f"css/style.css: unbalanced braces ({stripped.count('{')} open vs {stripped.count('}')} close)"
        )

    # Check undefined custom properties (runtime inline vars --d/--bd/--h/--nd/--mx/--my allowed)
    runtime_vars = {"--d", "--bd", "--h", "--nd", "--mx", "--my"}
    defined = set(re.findall(r"(--[a-zA-Z0-9-]+)\s*:", stripped))
    used = set(re.findall(r"var\((--[a-zA-Z0-9-]+)", stripped))
    for var in sorted(used - defined - runtime_vars):
        fail(f"css/style.css: undefined custom property {var}")

    # Progressive enhancement: ensure hidden initial states are .js-scoped
    for sel in [
        r"\.lm\s*>\s*span\s*\{[^}]*translateY\(115%\)",
        r"#growthPath\s*\{[^}]*stroke-dashoffset:\s*1",
        r"\.engine-area\s*\{[^}]*opacity:\s*0",
        r"\.node\s*\{[^}]*opacity:\s*0",
        r"\.node\s+\.dot\s*\{[^}]*scale\(0\)",
    ]:
        for m in re.finditer(sel, stripped):
            prefix = stripped[max(0, m.start() - 10) : m.start()]
            if ".js" not in prefix:
                fail(f"css/style.css: initial hidden state not scoped under .js: {m.group(0)[:60]}")

    # Check WCAG AA (>= 4.5:1) on resolved design tokens & vibrancy accents
    tokens = dict(re.findall(r"(--[a-zA-Z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})", stripped))
    pairs = [
        ("muted on surface", tokens.get("--muted"), tokens.get("--surface")),
        ("muted on surface-alt", tokens.get("--muted"), tokens.get("--surface-alt")),
        ("accent-text on surface", tokens.get("--accent-text"), tokens.get("--surface")),
        ("accent-text on surface-alt", tokens.get("--accent-text"), tokens.get("--surface-alt")),
        ("white on accent", "#ffffff", tokens.get("--accent")),
        ("accent-pill on accent-soft", tokens.get("--accent-pill"), tokens.get("--accent-soft")),
        ("muted-dark on surface-dark", tokens.get("--muted-dark"), tokens.get("--surface-dark")),
        ("accent-dark on surface-dark", tokens.get("--accent-dark"), tokens.get("--surface-dark")),
        ("positive on surface", tokens.get("--positive"), tokens.get("--surface")),
    ]
    for m in re.finditer(
        r"\.services\s+\.service:nth-child\((\d+)\)\s+\.num\s*\{\s*color:\s*(#[0-9a-fA-F]{6})",
        stripped,
    ):
        pairs.append((f"service #{m.group(1)} accent on surface", m.group(2), tokens.get("--surface")))
    for label, fg, bg in pairs:
        if not fg or not bg:
            fail(f"css/style.css: missing color token for contrast check '{label}'")
            continue
        ratio = contrast_ratio(fg, bg)
        if ratio < 4.5:
            fail(f"css/style.css: WCAG AA fail for {label} ({fg} on {bg}) = {ratio:.2f}:1")


def check_js() -> None:
    js_path = ROOT / "js/main.js"
    if not js_path.is_file():
        return
    js = js_path.read_text(encoding="utf-8")
    if "window.open(" in js:
        fail("js/main.js: must not intercept external links with window.open()")
    if "countIO" in js or "formatVal" in js:
        fail("js/main.js: must not mutate metric text with count-up animation (causes +0%/0K flash)")
    if "calendly.com/satyachesetti789/30min" in js:
        fail("js/main.js: contains personal Calendly slug")


def check_sitemap() -> None:
    sm_path = ROOT / "sitemap.xml"
    if not sm_path.is_file():
        return
    sm = sm_path.read_text(encoding="utf-8")
    for rel in CONTENT_PAGES:
        url = "https://theonlinemarketing.in/" if rel == "index.html" else f"https://theonlinemarketing.in/{rel}"
        if f"<loc>{url}</loc>" not in sm:
            fail(f"sitemap.xml: missing <loc>{url}</loc>")


def main() -> int:
    check_required_files()
    check_html_pages()
    check_css()
    check_js()
    check_sitemap()

    if errors:
        print(f"FAIL: {len(errors)} issue(s) found:")
        for e in errors:
            print(f"  - {e}")
        return 1
    print(f"OK: validated {len(ALL_HTML)} HTML pages, css/style.css, js/main.js, sitemap.xml, and {len(REQUIRED_FILES)} required files.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
