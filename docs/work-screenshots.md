# Work page screenshots

Each card on `/work/` leads with a real screenshot of the project, stored as
`static/work/<slug>.webp` (1600x1000, 16:10) and named in `src/lib/site.ts` as
that project's `shot` (`src` + `alt`). A project without a `shot` falls back to
its drawn `thumb` panel, so a missing picture is never a gap.

The home page's three "Selected work" cards show the same files, cropped to
that card's 3:2 panel from the top, with the same fallback.

## Rules

- **Mock data only.** A live public page as any visitor sees it, or a local run
  on the seed, sample or demo data committed in that project's public repo.
  Never real client data, a signed-in production account, or anything from a
  private repo. Real third-party data counts too, public or not: map layers,
  gauge locations, company or product names. Stub or rename it for the capture.
- **Read every word in the frame** before committing a capture, and list where
  each name and number comes from.
- **No consent banners, dev overlays or error toasts** in the frame.
- **Alt text says what the picture shows**, not just "screenshot".
- Files are first-party static assets, so they do not touch the Privacy page's
  no-third-party commitment. Do not hotlink a project's own image instead.

## Live sites: scripted

```
pnpm capture:work
```

`scripts/capture_work_shots.mjs` opens each live site at 1280x800 (2x), rejects
its consent banner where it has one, and writes the WebP. Pass slugs to redo
only some (`pnpm capture:work threkir viva-vere`). It needs network, Playwright's
Chromium and ImageMagick 7, and is run by hand, never in CI. A site that fails
keeps its existing file and the script exits non-zero.

| Slug | Source |
|---|---|
| `threkir` | threkir.com |
| `feohledger` | feohledger.com |
| `ic-wbt` | icwbt.jaredhoward.com |
| `viva-vere` | vivavere.com |
| `meryl-green-designs` | merylgreendesigns.com |

Re-run it when one of those home pages changes noticeably.

## Local runs: by hand

These have no public page worth photographing, so each was captured from a
local run of the project's public repo and converted with:

```
magick <capture>.png -resize 1600x1000 -quality 82 static/work/<slug>.webp
```

| Slug | What the picture is | How it was made |
|---|---|---|
| `ewr-compliance` | The "Map and compliance" view with one node selected. The live site is behind an invite-only sign-in. | `pnpm data:sample` (the synthetic fixtures in that repo), then `pnpm dev`; no sign-in exists locally. Nothing real is drawn: the capture answers the app's live map-layer requests with the invented geometry its e2e suite uses, swaps the committed rivers file for that suite's made-up line, and hides the map's source credit line, since none of those sources is in the frame. That is why the map is a few dots in a box. |
| `disag` | The Tkinter window after a run, with its result dialog. | `python3 -m disag` on `examples/method1_demo` under a headless display, captured with `magick import`. The window has no title bar because that display has no window manager; the dialog was moved beside the main window so both are readable. |
| `going-dark` | A frame rendered by the engine: the first-person view on the teaching mission. | The repo's offscreen harness (`cargo run --release -p gonedark-viz-runner`), with its render size raised from 512x512 to 1920x1200 for the capture only. |
| `flakey` | The Flaky tests page for the seeded demo organisation. | `docker compose up` for Postgres, the repo's seed script, backend and frontend dev servers, signed in with the README's demo login. One seeded suite was renamed to `checkout-e2e` for the capture so every name in frame is plainly generic. Counts and "5h ago" times come from the seed and change on each run. |

Capture at 1280x800 with a device scale factor of 2 so the picture stays sharp
on the wide lead card.
