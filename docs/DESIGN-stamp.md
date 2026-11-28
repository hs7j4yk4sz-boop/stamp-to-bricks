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

## Next

- Stage 2: pieces. Base plates + one layer of tiles merged into the largest pieces each colour allows
  (reuse `src/core/tile.ts`, seams bridged, 0 floating), round 1×1 tiles for dots, perforation gaps
  shown against a base colour to choose. Parts list, Pick a Brick CSV, cost.
- Then the site (type a stamp #), 3D view, booklet, video, as in Squiggle to Bricks.
