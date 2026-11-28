# Squiggle to Bricks — "render first" version (brief)

The site is live (https://hs7j4yk4sz-boop.github.io/squiggle-to-bricks/). Read docs/DESIGN-squiggle.md and
docs/STAGE4-squiggle.md for everything already decided. This brief is John's new spec (2026-09-30).

## Goal
Produce images and videos that make people want it, then invite the community to improve the model.
One repo, two modes side by side:
- **Buildable** = today's model (ribbon, solidity checks, parts lists). Nothing changes but its displayed name.
- **Render** = a new aesthetic model ("Beads"), default on screen: only parts that exist, but no support or
  overhang checks, no promise of solidity. Label: "Render first · buildability not guaranteed".

## Order of work (John validates at the end of C and at the end of B)
C photo rendering (on the current model) → B Beads → D Glow → A two modes on the page / E exports →
F GitHub fork + contribution kit → G press deliverables. One round of fixes after tests, no more; remaining
defects are listed and left to "help wanted" issues. Deploy only after John's go.

## C. Photo rendering (both modes) — THE CURRENT STEP
- ABS plastic: MeshPhysicalMaterial with clearcoat, low roughness, crisp reflections; transparent parts with
  transmission.
- Studio environment lighting (RoomEnvironment or a neutral HDRI — no external download: RoomEnvironment via
  PMREMGenerator), one soft key light, soft cast shadows, ambient occlusion in post-processing (SSAO or GTAO),
  ACES tone mapping.
- Camera: 50 mm focal length (full-frame equivalent: vertical fov ≈ 27° for a 3:2 frame; keep the model framed
  as today), slight depth of field, warm grey gradient background; slightly reflective floor for Floating and
  Backdrop.
- Video: same settings, slow orbit; on the Frame, a camera move that approaches the wall. Square and 9:16,
  with sound.
- Deliverable of C: #1234 before/after on the three displays (Frame, Floating, Backdrop). "Before" renders are
  saved in out/c/before/hero-1234-{frame,floating,backdrop,mosaic}.jpg (1600×1000, made with
  `node scripts/sheet-squiggle.cjs --hero 1234`).

Constraints for C:
- The models do not change (same pieces): only how they are drawn.
- The page must stay fast and reliable on phones: quality tiers are fine (e.g. full pipeline — AO, depth of
  field, reflections — for stills, exports, video and desktop; a lighter pipeline for the interactive view on
  phones and for thumbnails). Renders are on demand (no continuous loop when idle). First model on a mid-range
  phone must stay well under 15 s; interaction (drag to turn) must stay smooth.
- The instructions booklet's step pages stay diagrams (legibility first): only its cover / final picture may
  use the photo look.
- Trans-Clear supports must read as clear plastic (transmission), not smoky rods.
- The Backdrop wall must read white against the background with the ribbon's soft shadow on it; the Frame
  hangs on a wall with a soft shadow; nameplate text stays readable.
- Keep `npx tsc --noEmit -p .`, `npx vitest run`, `node scripts/ui-flow.cjs --no-video` (dev server at :5180)
  green, and `npm run build` OK (say how much the bundle grows).

## B. Render mode "Beads" (next step, not now)
Follow the recorded trace (every circle the script draws: position, size, colour). Each circle becomes a round
part chosen by radius: round plate 1×1, 2×2, 4×4, round brick 2×2, dome 2×2, dish 3×3, 4×4, 6×6. Colour = the
circle's colour on the current palette (Bright Green included). Overlap: a circle overlapping the previous one
sits one plate higher, then the height comes back down: a relief wave along the curve; Slinky loops cross on
different levels; HyperRainbow keeps a one-circle colour step, no smoothing. No piece-count limit in Render
(pieces count in Buildable only). Fuzzy: "halo" option, a border of transparent 1×1 round plates around the trace.
Beads exists in Frame, Floating and Backdrop; Frame stays the default.

## D. "Glow" option (render only)
Transparent colours, an emissive panel behind, bloom in post-processing, a dark-background variant. A render
setting, no specific parts list. Available in both modes.

## A / E. Page and exports
Switch Buildable | Render (Render default), a side-by-side "Buildable / Render" view of the same Squiggle (same
framing, same background) exportable as a 1600×900 image. Footer distinguishes the two modes. Render exports
the same files with "buildability not guaranteed" on the booklet cover and in the "Before you order" dialog.

## F. GitHub
Real GitHub fork of punk-to-bricks + contribution kit (README sections "Fork this", "Showcase", "Forks so far",
CONTRIBUTING.md, collections/ with a commented template config, "help wanted" issues, topics).

## G. Press (out/press/)
Side-by-side 1600×900 of #1234 (left Buildable "674 parts, ~€170", right Render Glow "render first"); square and
9:16 videos of #1234 in Render Glow, dark background, 15–20 s; a sheet of 4 Squiggles × 2 modes (#1234, #1000
Slinky, #3784 HyperRainbow, #1004 Fuzzy).
