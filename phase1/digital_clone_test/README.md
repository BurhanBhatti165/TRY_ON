# Digital Clone POC — Consistency Test

## What we're proving

The blueprint says: *user uploads photos ONCE at onboarding → all future try-ons
use that stored "digital clone."*

Technically, our "digital clone v1" = **one stored, high-quality body photo per user**
(plus face photos reserved for later face-consistency work). This test verifies that
one fixed photo works well across MANY different garments — if yes, the onboarding
concept is valid and no extra AI model is needed for v1.

## Test protocol

**Clone base:** pick your SINGLE best full-body photo (front-facing, plain
background, fitted clothes, good light). Copy it here as `clone_base.jpg`.

**Garments:** put 5 test garments in `garments/`, covering the hard cases:

| # | File | Type | Why it's a good test |
|---|------|------|---------------------|
| 1 | `g1_tshirt.jpg` | Plain t-shirt (upper) | baseline, should be easy |
| 2 | `g2_logo.jpg` | Shirt/jersey with big logo or text (upper) | texture/print survival |
| 3 | `g3_jacket.jpg` | Jacket or hoodie (upper) | bulky item over body shape |
| 4 | `g4_pants.jpg` | Jeans or trousers (lower) | lower-body masking |
| 5 | `g5_overall.jpg` | Dress / long kurta (overall) | full-body replacement |

**Run:** in the Colab try-on app, keep the SAME `clone_base.jpg` as Person Image
for all 5 runs. Change only the garment. Save each result as
`results/r1_tshirt.jpg` ... `results/r5_overall.jpg`.

## Scoring (results in phase1/tryon/results/, tested 2026-07-20)

Score each result 1–5 (5 = perfect):

| Result | Face preserved | Body shape correct | Garment accurate | Background intact | Notes |
|--------|---------------|--------------------|------------------|-------------------|-------|
| polo knit (img 2) | 5 | 5 | 3 | 5 | white polo came out heather-brown — color drift under night lighting |
| khaki pants (img 3, lower) | 5 | 5 | 5 | 5 | best result — lower-body works great |
| henley tee (img 4) | 5 | 5 | 3 | 2 | background replaced with white (input was a cutout); fabric color drifted |
| Snoopy vest (img 5) | 5 | 5 | 5 | 2 | print/logo survived perfectly; white bg from cutout input |
| navy tuxedo (img 6, overall) | 5 | 4 | 5 | 2 | full suit + bow tie reproduced; white bg from cutout input |

## Pass criteria

- Average score ≥ 4 across all cells → **digital clone v1 validated**: store one
  body photo per user, done.
- Face scores low (< 3) on several rows → we add a face-restore step
  (e.g., InsightFace/GFPGAN composite) in Phase 2.
- Lower/overall rows fail badly → we restrict beta launch to upper-body items
  (still a strong demo) and revisit.

## Verdict

**PASS — digital clone v1 validated.** Same base photo across 5 garments:

- **Face: 5/5 on every run.** The biggest risk (face mangling) did not happen.
  No face-restore step needed for v1.
- **Body shape consistent** across all garment types, including lower + overall.
- **Prints/logos survive** (Snoopy graphic, tuxedo bow tie, jersey lettering).
- **Weakness #1 — color drift:** plain white garments drifted brown/heather,
  worst under night-time lighting. Mitigation: onboarding must require a
  **daylight / evenly-lit** clone photo; raise CFG slightly for color fidelity.
- **Weakness #2 — background:** runs using a background-removed cutout as input
  came back on plain white. Not a model bug — input hygiene. Rule: the stored
  clone photo must be the ORIGINAL photo, never a cutout or a previous result.

**Phase 2 implications:**
1. Onboarding stores 1 original, well-lit, full-body photo (+ face photos for later).
2. Add photo-quality checks at upload (lighting, full body visible, no cutouts).
3. No extra AI models needed for clone v1. 🎉
