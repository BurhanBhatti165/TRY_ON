"""
Scrape fashion products from public sites to build a real catalog.

Targets: H&M, Zara product listing pages (no auth needed, public product data).
Extracts: product name, image URL, category, price, product page link.

Run:  python scrape_fashion.py
Output: catalog_v2/scraped_products.json + downloaded images
"""
import json
import time
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup
from PIL import Image
from io import BytesIO

HERE = Path(__file__).parent
OUTPUT_DIR = HERE / "catalog_v2"
IMAGES_DIR = OUTPUT_DIR / "images"
TARGET_COUNT = 2000
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
}

# H&M product listing pages (men's, women's categories)
HM_URLS = [
    "https://www2.hm.com/en_us/men/products/shirts.html",
    "https://www2.hm.com/en_us/men/products/jeans.html",
    "https://www2.hm.com/en_us/men/products/jackets-coats.html",
    "https://www2.hm.com/en_us/women/products/dresses.html",
    "https://www2.hm.com/en_us/women/products/tops.html",
    "https://www2.hm.com/en_us/women/products/jeans.html",
]

def scrape_hm_listing(url: str, existing_count: int, target: int):
    """Scrape one H&M listing page, return list of product dicts."""
    print(f"  Fetching {url}...")
    try:
        resp = requests.get(url, headers=HEADERS, timeout=15)
        resp.raise_for_status()
    except Exception as e:
        print(f"    ❌ Failed: {e}")
        return []

    soup = BeautifulSoup(resp.text, "html.parser")
    items = []

    # H&M uses <article class="...product-item..."> with <a> containing image + name
    for article in soup.find_all("article", class_=lambda x: x and "product-item" in x):
        if len(items) + existing_count >= target:
            break

        link_tag = article.find("a", class_=lambda x: x and "link" in x.lower() if x else False)
        if not link_tag:
            continue

        product_url = urljoin(url, link_tag.get("href", ""))
        img_tag = article.find("img")
        img_url = img_tag.get("src") or img_tag.get("data-src") if img_tag else None
        if img_url and img_url.startswith("//"):
            img_url = "https:" + img_url

        name_tag = article.find("h3") or article.find("a", attrs={"class": lambda x: x and "name" in x.lower() if x else False})
        name = name_tag.get_text(strip=True) if name_tag else "Unknown Product"

        price_tag = article.find("span", class_=lambda x: x and "price" in x.lower() if x else False)
        price = price_tag.get_text(strip=True) if price_tag else ""

        category = urlparse(url).path.split("/")[-1].replace(".html", "").replace("-", " ").title()

        if img_url:
            items.append({
                "name": name,
                "image_url": img_url,
                "category": category,
                "price": price,
                "product_url": product_url,
                "source": "H&M"
            })

    print(f"    Found {len(items)} items")
    return items

def download_image(url: str, save_path: Path, retries=2):
    """Download and save image, return True on success."""
    for attempt in range(retries):
        try:
            resp = requests.get(url, headers=HEADERS, timeout=10, stream=True)
            resp.raise_for_status()
            img = Image.open(BytesIO(resp.content)).convert("RGB")
            img.save(save_path, "JPEG", quality=85)
            return True
        except Exception as e:
            if attempt == retries - 1:
                print(f"      ❌ Image failed: {e}")
                return False
            time.sleep(1)
    return False

def main():
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)

    all_products = []
    print(f"Scraping H&M (target: {TARGET_COUNT} items)...")

    for list_url in HM_URLS:
        if len(all_products) >= TARGET_COUNT:
            break
        scraped = scrape_hm_listing(list_url, len(all_products), TARGET_COUNT)
        all_products.extend(scraped)
        time.sleep(2)  # polite crawl delay

    print(f"\nDownloading {len(all_products)} images...")
    catalog = []
    for i, prod in enumerate(all_products):
        item_id = f"item_{i:04d}"
        img_path = IMAGES_DIR / f"{item_id}.jpg"

        if download_image(prod["image_url"], img_path):
            catalog.append({
                "id": item_id,
                "image": f"images/{item_id}.jpg",
                "name": prod["name"],
                "category": prod["category"],
                "price": prod["price"],
                "product_url": prod["product_url"],
                "source": prod["source"],
            })

        if (i + 1) % 50 == 0:
            print(f"  {i + 1}/{len(all_products)} downloaded...")

    with open(OUTPUT_DIR / "catalog.json", "w", encoding="utf-8") as f:
        json.dump(catalog, f, indent=1, ensure_ascii=False)

    print(f"✅ Done: {len(catalog)} items in {OUTPUT_DIR}")
    print("Next: python build_index.py --v2  (to rebuild embeddings for catalog_v2)")

if __name__ == "__main__":
    main()
