# Fraction Slice

**[Open Fraction Slice →](https://peterkuo.github.io/frac-slice/)** · [Public Web App Directory](https://peterkuo.github.io/webApps/)

A tactile, wooden Montessori-inspired fraction workbench (discs and bars) for elementary school students, parents, and teachers. Slice 1–12 equal parts, drag Tray B onto Tray A to compare sizes, reveal equivalent fractions and common-denominator grids, pack improper fractions into mixed-number boxes, export vector A4 cutout PDFs offline, and practice matching equivalents with zero timer or penalties.

## Features

- **Dual models (Discs + Bars)**: Switch seamlessly between circular fraction discs and equal-width fraction bars (1–12 equal parts, up to 3 whole units).
- **Drag-to-stack comparison**: Drag Tray B onto Tray A (or tap **Stack to compare**) to overlay semi-transparently with gentle magnetic docking.
- **Equivalents & common denominator**: View common-denominator grid lines and matching fractions from 1 to 12; tap any card to test it on Tray B.
- **Improper → mixed box packing**: Pack improper fractions (e.g. `7/4 → 1 3/4`) into whole wooden boxes with division notation (`7 ÷ 4 = 1 R 3`), or unpack back.
- **Pure JS A4 cutout PDF**: Generates offline vector A4 PDFs (discs, bars, or both; soft color or ink-saving line art) with dashed scissor guides, plus a direct print preview.
- **Gentle matching practice**: Untimed, non-punishing equivalent-fraction matching across three sets (1–6, 1–12, mixed).
- **Wooden magnet audio**: Synthesized via Web Audio API on interaction only; suspends automatically in the background.
- **Zero uploads & 18 languages**: 100% client-side, no ads, no accounts, no external CDN. Share tray setups via URL hash fragments (`#mode=pie&a=1/2&b=2/4`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/frac-slice/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline. Clearing site data can remove cached versions.

With the page focused, press `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a portable single-file copy (`offline.html`). The saved HTML file stays on that version even when connected to the internet; download it again for updates.

- **iPhone / iPad**: Open in Safari → Share → Add to Home Screen → Add.
- **Android**: Open in Chrome → ⋮ menu → Install or Add to Home screen.

## Version history

Open Help (**?**) and expand **Version history** while online. Choose **Open** to launch a fixed older version in a new tab with isolated preferences, or **Download** to keep its standalone HTML.

## Privacy & limitations

All preferences, practice counts, and PDF generation run strictly in your browser with zero uploads. Note that Web Audio may be muted by a device's silent switch, and A4 PDF text labels use ASCII math notation (`1/2`, `1/4`) to avoid bundling large CJK fonts offline (use **Print preview** for localized headings).

## Development

Requires Node.js 22.15+ or 24+ and Git.

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

After release authorization, run `node tools/publish.mjs` on a clean `main` branch (or use `../webapp-kit/tools/publish-app.mjs frac-slice --publish --queue`).

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
