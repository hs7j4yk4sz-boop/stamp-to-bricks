# Stamp to Bricks — design brief

Third sister project of Punk to Bricks and Squiggle to Bricks: type an ABX Stamp number (Art Blocks
6th anniversary stamps, Base, CC0 art, https://stamps.abx.io), get a buildable flat brick stamp.
Static site, no server, no key: the seed comes from the public API (`/api/stamps/{n}`, CORS open).
Credit: "after ABX Stamps by Art Blocks"; never presented as made or endorsed by Art Blocks.

## Stage 1 — stud picture (done, `src/stamp/`)

- `keccak.ts` own keccak256; `layout.ts` the on-chain rules (matches all 56 Art Blocks test vectors),
  `studLayout` redraws the same weights, splits and fills on studs (1-stud gutters, blocks ≥ 3 studs).
- `picture.ts`: perforated edge (every other edge stud missing), 1-stud frame line, art area,
  footer rule, "VI" and the 4-digit number in a 5-row stud font (`font.ts`).
- Fills: solid; outline = 1-stud border; lines = border + a row every 2 studs; hatch = border +
  2-stud diagonal stripes every 4; dots = border + 1×1 round dots on a 2-stud grid; squiggle block in
  ink (Blue on lucky stamps) with the squiggle as a 1-stud paper line.
- Colours: ink Black (11), paper White (1), lucky Blue (7).
- `scripts/stamp-sheet.ts <numbers…>` → `out/stamp-sheet.png` (real stamp, 48 and 64 side by side).

## Decisions taken by John (2026-11-28)

- Size: 64×64 studs.
- Squiggle: thin 1-stud line, enlarged to 85% of its block's shorter side.
- Title band: left blank (no "Art Blocks" text on the build).

## Stage 2 — pieces (done, `src/stamp/build.ts`)

- Reuses the Squiggle mosaic placer (`tileOnBase` in `src/squiggle/mosaic.ts`, now exported, with fixed
  pre-placed cells, a background colour and recolouring as a switch): base plates (16×16 and strips,
  staggered so tiles cross the joints), one layer of tiles merged into the largest sold sizes, dots =
  round 1×1 plates 6141 (with a stud), perforation gaps left open on the base plate.
- All 600 claimed stamps: 0 collisions, 0 floating, art exact, every part sold on Pick a Brick.
  731–940 pieces (median 837), ~€169–184 (median 174), 1.05 kg, 51.2 cm square.
- `scripts/stamp-pieces.ts <numbers…>` → `out/stamp-pieces.png` (real stamp next to its pieces, top view).

## Decisions taken by John (2026-11-28, stage 2)

- Art is never recoloured. 181 stamps have a joint under a striped block held by fewer tiles: the site
  says to keep those flat or framed. No hidden second plate layer (it would add ~€65).
- Base plates in Light Bluish Gray (86): they show only through the perforation.

## Stage 3 — the site (done, local)

- `index.html` + `src/main.ts` rewritten for stamps: type a number (or `?id=7`), seed from the API
  (`src/stamp/load.ts`), model built in a worker (`src/stamp/worker.ts`), the Squiggle site's 3D stage,
  instructions reader/PDF, kit ZIP, square and 9:16 videos, share image, Pick a Brick CSV and BrickLink XML.
- Removed from the page: relief, displays, render/glow, image upload, nameplate.
- The API's 404 has no CORS header: an unclaimed number is detected from the stamp count.
- Checked in the browser (desktop and phone): stamps 7, 26 (lucky), 123, 51, unclaimed 99999; PDF 12 pages,
  kit ZIP, video (700 frames, 0 stalls headless). 568 tests pass, production build OK.
- `node scripts/site-images.cjs` (dev server on 5190) renders `public/hero.jpg` and `public/og.png` from stamp #7.

## Next

- Publish: public GitHub repo hs7j4yk4sz-boop/stamp-to-bricks + GitHub Pages (0 €), only on John's go.
