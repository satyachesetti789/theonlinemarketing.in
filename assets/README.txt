ASSETS — LIVE
-------------
anvesh.jpg                  -> Anvesh Seeli (400x400, circular crop on site)
satya.jpg                  -> Satya Chesetti (400x400, circular crop with custom
                               .portrait--satya / .mini--satya zoom in css/style.css)
                               [TODO: replace with a centered 800x800 headshot, then
                               remove .portrait--satya / .mini--satya overrides.]
                               [TODO: confirm fallback initials SS vs SC.]
icons/favicon-32.png        -> 32x32 PNG favicon fallback
icons/apple-touch-icon.png  -> 180x180 iOS home-screen touch icon
fonts/space-grotesk-var.woff2 + OFL-space-grotesk.txt (SIL Open Font License 1.1)
fonts/dm-sans-var.woff2       + OFL-dm-sans.txt       (SIL Open Font License 1.1)

Used by: About-us cards (index.html), article author chips + bios (articles/*.html),
and favicon/touch-icon links across all pages including 404.html.

To swap a photo, overwrite the file with the same name. If replacing satya.jpg with a
centered headshot, remove the .portrait--satya / .mini--satya override classes so it
uses the standard portrait framing.
