# Ian Mwirigi Portfolio (`amerucandior.github.io`)

Zero-build static engineering portfolio for Ian Mwirigi (Nairobi, Kenya), built in the **Atomus cutout studio pop** visual system and deployed to GitHub Pages via GitHub Actions.

## Stack

- Semantic HTML5 and inline SVG artwork (zero emoji UI glyphs)
- CSS3 custom properties (`styles/tokens.css`) and responsive recipes (`styles/atomus.css`)
- Vanilla ES modules (`scripts/app.js`) powering the draggable Lavender play field and Editor duet system inspector
- Node.js v24 stdlib verification scripts (`scripts/verify.mjs`, `scripts/live-qa.mjs`) with zero npm dependencies

## Atomus Design Summary

- Ground: `#121212` continuous charcoal canvas
- Primary color objects: `#2172ff` electric blue, `#ff5b51` cutout coral, `#bea9f8` stage lavender, `#dbe8ff` ice sticker (`#01023d` navy ink), `#ffd951` dot yellow, `#19a97b` play green
- Typography: `Inter` (`500`/`600`) and `Bodoni Moda` (`400`) with local system fallbacks
- Corner radii: `90px` closing stickers, `77px` play field, `50.4px` slabs, `48px` artboard, `22px` toy buttons, `21.6px` editor tile

## Local Preview & Verification

Run from the repository root:

```bash
# Static privacy, design-token, link, and workflow gate
node scripts/verify.mjs

# Live loopback HTTP + headless Google Chrome CDP end-to-end QA suite
node scripts/live-qa.mjs

# Optional manual browser preview
python3 -m http.server 4173
```

## GitHub Pages Deployment

`.nojekyll` disables Jekyll processing at the root, and `.github/workflows/pages.yml` runs `node scripts/verify.mjs` before packaging only the public static site (`index.html`, `.nojekyll`, `robots.txt`, `sitemap.xml`, `llms.txt`, `assets/`, `styles/`, `scripts/app.js`) into `_site/` for `actions/deploy-pages@v4`.

Enable Pages in GitHub repository settings under **Settings -> Pages -> Build and deployment -> Source: GitHub Actions**.

## Privacy & Boundaries

- Public contact channels only (`ianmwirigi@outlook.com`, GitHub, LinkedIn). Personal phone numbers are blocked by `scripts/verify.mjs`. Local vault policy scans are opt-in via `PORTFOLIO_DOCK_ROOT`.
- Enterprise descriptions stay strictly at public CV level with zero internal hostnames, credentials, or undisclosed client details.
- Private and enterprise repositories render honest private badges instead of dead GitHub links.
