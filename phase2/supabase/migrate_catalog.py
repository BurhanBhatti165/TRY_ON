r"""
Migrate the Phase 1 catalog (3,000 items + CLIP embeddings) into Supabase.

Uses Supabase's plain REST APIs via `requests` (no supabase package needed):
  - Storage API : uploads product images to the 'product-images' bucket
  - PostgREST   : upserts product rows with 512-dim CLIP embeddings (pgvector)

Safe to re-run: already-migrated products are skipped, and network blips
are retried automatically.

v3 note: re-uploading the high-res catalog over the old blurry one.
Set FORCE_REUPLOAD = True below so images are replaced even though the
product rows already exist.

Setup — in YOUR OWN PowerShell window (do not share the service key anywhere):
  $env:SUPABASE_URL = "https://plbicfwhghljgyelxfox.supabase.co"
  $env:SUPABASE_SERVICE_KEY = "<Dashboard -> Settings -> API keys -> service_role>"

Run:  python D:\TryON\phase2\supabase\migrate_catalog.py
"""
import json
import os
import sys
import time
from pathlib import Path

import numpy as np
import requests

PHASE1 = Path(__file__).resolve().parents[2] / "phase1" / "visual_search" / "catalog_v3"
BUCKET = "product-images"
BATCH = 100
RETRIES = 5
FORCE_REUPLOAD = True  # v3: overwrite the old low-res images + rows

def request_with_retry(session, method, url, **kwargs):
    """Retry on connection errors/timeouts with growing pauses (2s, 4s, 8s...)."""
    for attempt in range(RETRIES):
        try:
            return session.request(method, url, timeout=60, **kwargs)
        except (requests.ConnectionError, requests.Timeout) as e:
            if attempt == RETRIES - 1:
                raise
            wait = 2 ** (attempt + 1)
            print(f"  🔌 connection blip ({type(e).__name__}), retrying in {wait}s...")
            time.sleep(wait)

def existing_product_ids(session, url):
    """Fetch all product ids already in the table (paginated)."""
    ids, offset, page = set(), 0, 1000
    while True:
        r = request_with_retry(
            session, "GET",
            f"{url}/rest/v1/products?select=id&order=id"
            f"&limit={page}&offset={offset}")
        rows = r.json()
        ids.update(row["id"] for row in rows)
        if len(rows) < page:
            return ids
        offset += page

def flush_rows(session, url, rows):
    r = request_with_retry(
        session, "POST", f"{url}/rest/v1/products", json=rows,
        headers={"Content-Type": "application/json",
                 "Prefer": "resolution=merge-duplicates"})
    if r.status_code not in (200, 201):
        sys.exit(f"Row upsert failed ({r.status_code}): {r.text[:300]}")

def main():
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_KEY", "")
    if not url or not key:
        sys.exit("Set SUPABASE_URL and SUPABASE_SERVICE_KEY environment variables first.")

    s = requests.Session()
    s.headers.update({"apikey": key, "Authorization": f"Bearer {key}"})

    with open(PHASE1 / "catalog.json", encoding="utf-8") as f:
        catalog = json.load(f)
    index = np.load(PHASE1 / "index.npz")
    embeddings = index["embeddings"]
    ids = [str(i) for i in index["ids"]]
    emb_by_id = {ids[i]: embeddings[i] for i in range(len(ids))}

    # 1. Create the public bucket if missing
    r = request_with_retry(s, "POST", f"{url}/storage/v1/bucket",
                           json={"id": BUCKET, "name": BUCKET, "public": True})
    if r.status_code in (200, 201):
        print(f"Created bucket '{BUCKET}'")
    elif "already exists" in r.text.lower() or r.status_code == 409:
        print(f"Bucket '{BUCKET}' already exists")
    else:
        sys.exit(f"Bucket creation failed ({r.status_code}): {r.text}")

    # 2. Skip products already migrated (resume support)
    done = set() if FORCE_REUPLOAD else existing_product_ids(s, url)
    todo = [item for item in catalog if item["id"] not in done]
    print(f"{len(done)} products already migrated, {len(todo)} remaining.")
    if not todo:
        print("✅ Nothing to do — migration already complete.")
        return

    # 3. Upload images + upsert rows in batches
    rows = []
    failed_uploads = 0
    migrated = 0
    for item in todo:
        img_file = PHASE1 / item["image"]
        storage_path = f"{item['id']}.jpg"

        with open(img_file, "rb") as f:
            payload = f.read()
        r = request_with_retry(
            s, "POST", f"{url}/storage/v1/object/{BUCKET}/{storage_path}",
            data=payload,
            headers={"Content-Type": "image/jpeg", "x-upsert": "true"})
        if r.status_code not in (200, 201):
            failed_uploads += 1
            if failed_uploads <= 5:
                print(f"  ⚠️ upload failed {item['id']} ({r.status_code}): {r.text[:120]}")

        emb = emb_by_id.get(item["id"])
        rows.append({
            "id": item["id"],
            "name": item["name"],
            "category": item.get("category"),
            "sub_category": item.get("sub_category"),
            "gender": item.get("gender"),
            "color": item.get("color"),
            "season": item.get("season"),
            "usage": item.get("usage"),
            "image_path": storage_path,
            "embedding": emb.tolist() if emb is not None else None,
        })
        migrated += 1

        if len(rows) >= BATCH:
            flush_rows(s, url, rows)
            rows = []
            print(f"  {migrated}/{len(todo)} migrated this run...")

    if rows:
        flush_rows(s, url, rows)

    # 4. Verify row count
    r = request_with_retry(s, "GET", f"{url}/rest/v1/products?select=id&limit=1",
                           headers={"Prefer": "count=exact"})
    total = r.headers.get("Content-Range", "?/?").split("/")[-1]
    suffix = f" ({failed_uploads} image uploads failed)" if failed_uploads else "."
    print(f"✅ Done. products table now has {total} rows{suffix}")

if __name__ == "__main__":
    main()
