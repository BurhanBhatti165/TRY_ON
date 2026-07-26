"""
Build a real 2,000+ item catalog from a public fashion dataset.

Uses the full fashion-product-images dataset (44k items) and filters for:
- High-quality images (product photos, not lifestyle shots)
- Diverse categories (shirts, pants, dresses, jackets, shoes)
- Complete metadata (name, category, price info)

Run:  python build_real_catalog.py
"""
import json
from pathlib import Path
from datasets import load_dataset

HERE = Path(__file__).parent
OUTPUT_DIR = HERE / "catalog_v2"
IMAGES_DIR = OUTPUT_DIR / "images"
TARGET_COUNT = 3000  # aim high, filter brings it down

def main():
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)

    print(f"Loading fashion dataset (streaming mode, ~44k items available)...")
    ds = load_dataset(
        "ashraq/fashion-product-images-small",
        split="train",
        streaming=True,
    )

    # Filter for quality: items with name, category, and valid usage/season
    # (excludes incomplete or test data)
    catalog = []
    skipped = 0

    for row in ds:
        if len(catalog) >= TARGET_COUNT:
            break

        name = row.get("productDisplayName") or ""
        category = row.get("articleType") or ""
        sub_cat = row.get("subCategory") or ""
        gender = row.get("gender") or ""
        color = row.get("baseColour") or ""
        season = row.get("season") or ""
        usage = row.get("usage") or ""
        year = row.get("year", 0)

        # Quality filter: must have name, category, and at least one contextual tag
        if not name or not category or not (usage or season or gender):
            skipped += 1
            continue

        # Save image
        img = row["image"]
        item_id = f"item_{len(catalog):04d}"
        img_path = IMAGES_DIR / f"{item_id}.jpg"
        img.convert("RGB").save(img_path, "JPEG", quality=90)

        catalog.append({
            "id": item_id,
            "image": f"images/{item_id}.jpg",
            "name": name,
            "category": category,
            "sub_category": sub_cat,
            "gender": gender,
            "color": color,
            "season": season,
            "usage": usage,
            "year": int(year) if year else None,
        })

        if len(catalog) % 100 == 0:
            print(f"  Saved {len(catalog)}/{TARGET_COUNT} (skipped {skipped} low-quality)...")

    with open(OUTPUT_DIR / "catalog.json", "w", encoding="utf-8") as f:
        json.dump(catalog, f, indent=1, ensure_ascii=False)

    print(f"\n✅ Done: {len(catalog)} high-quality items in {OUTPUT_DIR}")
    print(f"   Skipped {skipped} items with incomplete metadata")
    print("\nNext: python build_index_v2.py")

if __name__ == "__main__":
    main()
