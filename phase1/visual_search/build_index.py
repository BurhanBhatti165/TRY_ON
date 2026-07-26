"""
Step 2 of Visual Search POC: embed every catalog image with CLIP.

CLIP maps images AND text into the same vector space, which gives us BOTH
product-blueprint features from one model:
  - screenshot search  (image -> similar images)
  - natural-language search ("red summer dress" -> matching images)

Run:  python build_index.py   (one-time, ~2-5 min on CPU)
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from sentence_transformers import SentenceTransformer

HERE = Path(__file__).parent
CATALOG_DIR = HERE / "catalog"

def main():
    with open(CATALOG_DIR / "catalog.json", encoding="utf-8") as f:
        items = json.load(f)

    print("Loading CLIP model (downloads ~600 MB on first run)...")
    model = SentenceTransformer("clip-ViT-B-32")

    print(f"Embedding {len(items)} images (CPU, be patient)...")
    images = [Image.open(CATALOG_DIR / it["image"]).convert("RGB") for it in items]
    embeddings = model.encode(
        images,
        batch_size=32,
        convert_to_numpy=True,
        normalize_embeddings=True,
        show_progress_bar=True,
    )

    np.save(CATALOG_DIR / "embeddings.npy", embeddings.astype(np.float32))
    print(f"✅ Saved {embeddings.shape} matrix to catalog/embeddings.npy")
    print("Next: python search_app.py")

if __name__ == "__main__":
    main()
