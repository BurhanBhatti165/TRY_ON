"""
Step 1 of Visual Search POC: build a small catalog of ~500 clothing items.

Downloads a slice of a public fashion-product dataset from Hugging Face
(free, no account needed), saves the images + a metadata JSON locally.

Run:  python build_catalog.py
"""
import json
from pathlib import Path

from datasets import load_dataset

HERE = Path(__file__).parent
CATALOG_DIR = HERE / "catalog"
IMAGES_DIR = CATALOG_DIR / "images"
CATALOG_SIZE = 500

def main():
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)

    print("Downloading fashion product dataset (~streaming, only takes what we need)...")
    # 44k fashion product images with rich metadata (category, color, usage...)
    ds = load_dataset(
        "ashraq/fashion-product-images-small",
        split="train",
        streaming=True,
    )

    items = []
    for i, row in enumerate(ds):
        if len(items) >= CATALOG_SIZE:
            break
        img = row["image"]
        item_id = f"item_{len(items):04d}"
        img_path = IMAGES_DIR / f"{item_id}.jpg"
        img.convert("RGB").save(img_path, "JPEG", quality=90)
        items.append({
            "id": item_id,
            "image": f"images/{item_id}.jpg",
            "name": row.get("productDisplayName") or "Unknown",
            "category": row.get("subCategory") or "",
            "article_type": row.get("articleType") or "",
            "color": row.get("baseColour") or "",
            "gender": row.get("gender") or "",
            "season": row.get("season") or "",
            "usage": row.get("usage") or "",
        })
        if len(items) % 50 == 0:
            print(f"  saved {len(items)}/{CATALOG_SIZE} items...")

    with open(CATALOG_DIR / "catalog.json", "w", encoding="utf-8") as f:
        json.dump(items, f, indent=1, ensure_ascii=False)

    print(f"✅ Done: {len(items)} items in {CATALOG_DIR}")
    print("Next: python build_index.py")

if __name__ == "__main__":
    main()
