# Contributing

Thanks for helping. This is a small, unofficial fan project: keep changes simple and say what you changed and why.

## Add a collection

1. Fork [punk-to-bricks](https://github.com/hs7j4yk4sz-boop/punk-to-bricks) and copy `collections/_template/` to `collections/<name>/`.
2. Fill in `mapping.ts`: the collection's colours → the brick colours and parts to use (BrickLink colour IDs, see `src/core/palette.ts`).
3. Fill in `extract.ts`: how to read one item as a pixel grid (from its PNG) or as shapes (from its SVG). Look at `src/core/detect.ts` for the pixel reader.
4. Check that the models build with `npm test` and the page with `npm run dev`, then open a pull request, or publish your own fork and open a PR to list it under "Forks so far".

Only use images you have the right to use, and say where they come from.

## Improve the 3D model

Model building lives in `src/stamp/` (the stamp) and `src/core/` + `src/squiggle/mosaic.ts` (the tile placer, shared with Squiggle to Bricks). Open an issue first for anything big. A change must keep every model buildable: 0 floating pieces and 0 collisions in the checks (`npm test`), and show before / after pictures in the PR.

## Rules

- MIT license: what you contribute is MIT too.
- Never use the LEGO name or logo as a product name, and no LEGO logo anywhere. Say "bricks".
- Always mark it unofficial: not affiliated with, sponsored or endorsed by the LEGO Group, BrickLink or the collection's creators.
