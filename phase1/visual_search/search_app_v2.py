"""
Visual Search app using catalog_v2 (3,000+ real fashion items).

Two search modes:
1. Upload a screenshot → find visually similar items
2. Type a description → find matching items

Both use CLIP embeddings (one model, image+text in same space).

Run:  python search_app_v2.py
"""
import json
from pathlib import Path
import numpy as np
from sentence_transformers import SentenceTransformer
from PIL import Image
import gradio as gr

HERE = Path(__file__).parent
CATALOG_DIR = HERE / "catalog_v2"
CATALOG_JSON = CATALOG_DIR / "catalog.json"
INDEX_FILE = CATALOG_DIR / "index.npz"

print("Loading catalog + CLIP model...")
with open(CATALOG_JSON, encoding="utf-8") as f:
    catalog = json.load(f)

index_data = np.load(INDEX_FILE)
embeddings = index_data["embeddings"]
ids = index_data["ids"].tolist()

model = SentenceTransformer("clip-ViT-B-32")

# Build id→item lookup
catalog_map = {item["id"]: item for item in catalog}

def search_by_image(query_img: Image.Image, top_k=12):
    """Screenshot search: upload image → find similar items."""
    if query_img is None:
        return []

    query_emb = model.encode(query_img, convert_to_numpy=True)

    # Cosine similarity
    scores = embeddings @ query_emb / (
        np.linalg.norm(embeddings, axis=1) * np.linalg.norm(query_emb)
    )
    top_indices = np.argsort(scores)[-top_k:][::-1]

    results = []
    for idx in top_indices:
        item = catalog_map[ids[idx]]
        img_path = CATALOG_DIR / item["image"]

        # Format caption with metadata
        caption = f"**{item['name']}**\n"
        if item.get("category"):
            caption += f"_{item['category']}_"
        if item.get("color"):
            caption += f" • {item['color']}"
        if item.get("gender"):
            caption += f" • {item['gender']}"

        results.append((str(img_path), caption))

    return results

def search_by_text(query: str, top_k=12):
    """Natural language search: type description → find matching items."""
    if not query.strip():
        return []

    query_emb = model.encode(query, convert_to_numpy=True)

    scores = embeddings @ query_emb / (
        np.linalg.norm(embeddings, axis=1) * np.linalg.norm(query_emb)
    )
    top_indices = np.argsort(scores)[-top_k:][::-1]

    results = []
    for idx in top_indices:
        item = catalog_map[ids[idx]]
        img_path = CATALOG_DIR / item["image"]

        caption = f"**{item['name']}**\n"
        if item.get("category"):
            caption += f"_{item['category']}_"
        if item.get("color"):
            caption += f" • {item['color']}"
        if item.get("usage"):
            caption += f" • {item['usage']}"

        results.append((str(img_path), caption))

    return results

# Build Gradio UI
with gr.Blocks(title="Fashion Search — AI Discovery", theme=gr.themes.Soft()) as demo:
    gr.Markdown("# 🔍 Fashion Search — AI Discovery Platform")
    gr.Markdown(f"*Searching {len(catalog):,} fashion items with CLIP (image + text in one model)*")

    with gr.Tabs():
        with gr.Tab("📷 Find This For Me"):
            gr.Markdown("**Screenshot Search:** Upload any clothing image and find similar items in our catalog.")

            with gr.Row():
                img_input = gr.Image(type="pil", label="Upload Image", height=400)
                img_results = gr.Gallery(
                    label="Similar Items",
                    columns=3,
                    height="auto",
                    object_fit="contain",
                )

            img_btn = gr.Button("Search", variant="primary")
            img_btn.click(search_by_image, inputs=img_input, outputs=img_results)

            gr.Markdown("**Try these examples:**")
            gr.Examples(
                examples=[
                    [str(CATALOG_DIR / "images" / "item_0000.jpg")],
                    [str(CATALOG_DIR / "images" / "item_0050.jpg")],
                    [str(CATALOG_DIR / "images" / "item_0100.jpg")],
                ],
                inputs=img_input,
            )

        with gr.Tab("💬 Talk to Me"):
            gr.Markdown("**Natural Language Search:** Describe what you're looking for in your own words.")

            text_input = gr.Textbox(
                label="Search Query",
                placeholder="e.g., 'blue casual shirt', 'red summer dress', 'black sneakers'",
                lines=2,
            )
            text_results = gr.Gallery(
                label="Matching Items",
                columns=3,
                height="auto",
                object_fit="contain",
            )

            text_btn = gr.Button("Search", variant="primary")
            text_btn.click(search_by_text, inputs=text_input, outputs=text_results)
            text_input.submit(search_by_text, inputs=text_input, outputs=text_results)

            gr.Markdown("**Example queries:**")
            example_queries = [
                ["blue casual shirt"],
                ["red summer dress for women"],
                ["black formal shoes"],
                ["denim jacket"],
                ["white sneakers"],
            ]

            for query in example_queries:
                gr.Button(query[0], size="sm").click(
                    lambda q=query[0]: q, outputs=text_input
                )

    gr.Markdown("---")
    gr.Markdown("**How it works:** CLIP (Contrastive Language-Image Pre-training) maps images and text into the same 512-dimensional space, so one model powers both search modes.")

print(f"✅ Loaded {len(catalog):,} items")
demo.launch(server_port=7862, inbrowser=True)
