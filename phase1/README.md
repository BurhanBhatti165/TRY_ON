# Phase 1 — Proof of Concept

## Step 1: Virtual Try-On (current step)

**Model chosen: CatVTON** — best quality-per-VRAM of the open-source try-on models,
runs comfortably on Colab's free T4 GPU (<8 GB VRAM needed), ~35s per image at 1024x768.
Fallback if quality disappoints: IDM-VTON (better textures, slower, heavier).

### How to run
1. Go to https://colab.research.google.com
2. File → Upload notebook → pick `tryon/CatVTON_TryOn_Colab.ipynb`
3. Runtime → Change runtime type → **T4 GPU**
4. Run cells top to bottom. Cell 3 prints a public `gradio.live` link — open it.
5. Upload your full-body photo + a garment image → Submit.

### Photos to prepare (put them in `tryon/my_photos/`)
- 2 face photos: front-facing, neutral light (used later for the "digital clone" step)
- 2 full-body photos: standing, front view, plain background, fitted clothes

### Garment test images (put in `tryon/garments/`)
- 4–6 product-style images (white background, front view) — e.g. save images
  from any online store: a t-shirt, a jacket, jeans, a dress.

### Success criteria for this step
- [ ] Garment drapes believably on YOUR body shape
- [ ] Skin tone / face / background preserved
- [ ] Logos and textures survive reasonably
- [ ] Save at least 5 good results into `tryon/results/`

## Step 2: Visual Search (next)
Build a ~500-item catalog + CLIP image embeddings, search by screenshot.
Runs fully locally on this laptop (no GPU needed for search).
