"""
Build CLIP embeddings for catalog_v2 (the 3,000-item real catalog).

Run:  python build_index_v2.py
"""
import json
from pathlib import Path
import numpy as np
from sentence_transformers import SentenceTransformer
from PIL import Image
from tqdm import tqdm

HERE = Path(__file__).parent
CATALOG_DIR = HERE / "catalog_v2"
CATALOG_JSON = CATALOG_DIR / "catalog.json"
INDEX_FILE = CATALOG_DIR / "index.npz"

def main():
    print("Loading catalog + CLIP model...")
    with open(CATALOG_JSON, encoding="utf-8") as f:
        catalog = json.load(f)

    model = SentenceTransformer("clip-ViT-B-32")

    print(f"Encoding {len(catalog)} images...")
    embeddings = []
    valid_items = []

    for item in tqdm(catalog):
        img_path = CATALOG_DIR / item["image"]
        if not img_path.exists():
            continue

        try:
            img = Image.open(img_path).convert("RGB")
            emb = model.encode(img, convert_to_numpy=True)
            embeddings.append(emb)
            valid_items.append(item)
        except Exception as e:
            print(f"  ⚠️  Skipped {item['id']}: {e}")

    embeddings = np.array(embeddings)

    # Save index
    np.savez_compressed(
        INDEX_FILE,
        embeddings=embeddings,
        ids=[x["id"] for x in valid_items],
    )

    # Update catalog.json to only include valid items
    with open(CATALOG_JSON, "w", encoding="utf-8") as f:
        json.dump(valid_items, f, indent=1, ensure_ascii=False)

    print(f"✅ Index saved: {len(valid_items)} items, {embeddings.shape}")
    print(f"   {INDEX_FILE}")

if __name__ == "__main__":
    main()
