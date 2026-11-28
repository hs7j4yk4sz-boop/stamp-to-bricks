# Stamp to Bricks

Build your ABX Stamp with real bricks. Free and unofficial.

<p align="center">
  <a href="https://hs7j4yk4sz-boop.github.io/stamp-to-bricks/"><img src="public/og.png" alt="ABX Stamp #7 in bricks, next to the original" width="720"></a>
</p>

<h3 align="center">👉 <a href="https://hs7j4yk4sz-boop.github.io/stamp-to-bricks/">Open Stamp to Bricks</a> 👈</h3>

Sister project of [Punk to Bricks](https://github.com/hs7j4yk4sz-boop/punk-to-bricks) and [Squiggle to Bricks](https://github.com/hs7j4yk4sz-boop/squiggle-to-bricks), after [ABX Stamps](https://stamps.abx.io) by Art Blocks.

## How it works

1. **Type your stamp's number** and press Build, or click one of the examples.
2. **① Your Stamp**: the original next to the brick stamp building itself in 3D, with the pieces, size (51 × 51 cm), weight and an estimated cost. "More info" shows every check.
3. **② Instructions**: flip through the pages, then download the PDF or the full kit (ZIP).
4. **③ Buy the bricks**: your shopping list, then a LEGO Pick a Brick upload file or a BrickLink wanted list. Every part has a LEGO Element ID.

## The model

- **The real stamp.** The seed comes from the public ABX Stamps API. `src/stamp/layout.ts` redraws the six blocks with the on-chain generator's rules (keccak draws, three columns split once, a shuffled fill pool) and matches Art Blocks' 56 test vectors exactly.
- **64 × 64 studs, lying flat** (`src/stamp/picture.ts`): perforated edge, frame line, the six blocks with stud-sized patterns (outline, lines every 2 studs, 2-stud diagonal hatch, round dots, the squiggle as a 1-stud line, blue on lucky draws), the footer rule, "VI" and the number.
- **Real pieces** (`src/stamp/build.ts`): grey base plates, one layer of tiles merged into the largest sold sizes (the tile placer of Squiggle to Bricks, `src/squiggle/mosaic.ts`), round 1×1 plates for the dots, the perforation left open on the grey base. The art is never recoloured.
- **Checked**: every claimed stamp builds with 0 collisions, 0 floating pieces and every stud in the stamp's colour (`npm test` covers a sample; `scripts/stamp-pieces.ts` draws any stamp's pieces from above).

## For AI agents and bots

[`llms.txt`](https://hs7j4yk4sz-boop.github.io/stamp-to-bricks/llms.txt) explains the site and the model to coding agents, like [stamps.abx.io/llms.txt](https://stamps.abx.io/llms.txt). Any stamp as data, no browser:

```bash
npx tsx scripts/stamp.ts 7                 # summary JSON: pieces, size, cost, checks, parts
npx tsx scripts/stamp.ts 7 --pick-a-brick  # or --pieces, --picture, --csv, --bricklink
```

## Develop

```bash
npm install
npx vite --port 5190   # the site
npm test               # layout vectors, stamp builds, and the shared Squiggle to Bricks tests
```

## Credits

After ABX Stamps by Art Blocks (CC0 art). Made by John Karp. Parts data: [Rebrickable](https://rebrickable.com).

Unofficial fan project · Not made, sponsored or endorsed by Art Blocks, the LEGO Group or BrickLink. LEGO® is a trademark of the LEGO Group.

## License

[MIT](LICENSE). See also the [disclaimer](DISCLAIMER.md). The license covers the code only; the stamp art is CC0, and the Art Blocks name and squiggle are Art Blocks trademarks.
