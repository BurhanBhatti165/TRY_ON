"""
Rebuild the catalog at HIGH resolution (900x1200 source, saved at max 800px)
to replace the blurry 60x80 thumbnails from the original 'small' dataset.

Same metadata schema and quality filter as build_real_catalog.py, so the
output is a drop-in replacement: catalog_v3/ with images/ + catalog.json.

Run:  python build_catalog_v3.py
"""
import json
from pathlib import Path
from datasets import load_dataset

HERE = Path(__file__).parent
OUTPUT_DIR = HERE / "catalog_v3"
IMAGES_DIR = OUTPUT_DIR / "images"
TARGET_COUNT = 3000
MAX_SIDE = 800  # plenty sharp for product cards, keeps storage ~300MB total

def main():
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)

    print("Loading high-res fashion dataset (streaming, 900x1200 images)...")
    ds = load_dataset(
        "benitomartin/fashion-product-images-small-900x1200",
        split="train",
        streaming=True,
    )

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
        year = row.get("year") or 0

        if not name or not category or not (usage or season or gender):
            skipped += 1
            continue

        img = row["image"].convert("RGB")
        if max(img.size) > MAX_SIDE:
            ratio = MAX_SIDE / max(img.size)
            img = img.resize(
                (round(img.width * ratio), round(img.height * ratio)))

        item_id = f"item_{len(catalog):04d}"
        img.save(IMAGES_DIR / f"{item_id}.jpg", "JPEG", quality=87)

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
            print(f"  Saved {len(catalog)}/{TARGET_COUNT} "
                  f"(skipped {skipped})...", flush=True)

    with open(OUTPUT_DIR / "catalog.json", "w", encoding="utf-8") as f:
        json.dump(catalog, f, indent=1, ensure_ascii=False)

    print(f"\n✅ Done: {len(catalog)} high-res items in {OUTPUT_DIR}")
    print("Next: python build_index_v3.py")

if __name__ == "__main__":
    main()
