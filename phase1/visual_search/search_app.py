"""
Step 3 of Visual Search POC: local search app.

Two tabs, matching the product blueprint:
  - "Find This For Me": upload a screenshot -> visually similar items
  - "Talk to Me": type a sentence -> matching items

Run:  python search_app.py   then open http://127.0.0.1:7861
(This one IS on your laptop, so localhost works here.)
"""
import json
from pathlib import Path

import gradio as gr
import numpy as np
from PIL import Image
from sentence_transformers import SentenceTransformer

HERE = Path(__file__).parent
CATALOG_DIR = HERE / "catalog"
TOP_K = 12

print("Loading catalog + CLIP model...")
with open(CATALOG_DIR / "catalog.json", encoding="utf-8") as f:
    ITEMS = json.load(f)
EMB = np.load(CATALOG_DIR / "embeddings.npy")  # (N, 512), already normalized
MODEL = SentenceTransformer("clip-ViT-B-32")

def _top_results(query_vec: np.ndarray):
    scores = EMB @ query_vec  # cosine similarity (all vectors normalized)
    top = np.argsort(-scores)[:TOP_K]
    return [
        (str(CATALOG_DIR / ITEMS[i]["image"]),
         f"{ITEMS[i]['name']}  ({scores[i]:.2f})")
        for i in top
    ]

def search_by_image(img: Image.Image):
    if img is None:
        return []
    vec = MODEL.encode(img.convert("RGB"), normalize_embeddings=True)
    return _top_results(vec)

def search_by_text(query: str):
    if not query or not query.strip():
        return []
    vec = MODEL.encode(query.strip(), normalize_embeddings=True)
    return _top_results(vec)

with gr.Blocks(title="Fashion Search POC") as demo:
    gr.Markdown("# Fashion Search — Phase 1 POC\n500-item catalog, CLIP embeddings, running fully on your laptop.")
    with gr.Tab("📷 Find This For Me (screenshot search)"):
        img_in = gr.Image(type="pil", label="Upload a clothing photo / screenshot")
        img_btn = gr.Button("Search", variant="primary")
        img_out = gr.Gallery(label="Most similar items", columns=4, height="auto")
        img_btn.click(search_by_image, inputs=img_in, outputs=img_out)
    with gr.Tab("💬 Talk to Me (natural language)"):
        txt_in = gr.Textbox(label="Describe what you want",
                            placeholder="e.g. blue casual shirt for men / red summer dress")
        txt_btn = gr.Button("Search", variant="primary")
        txt_out = gr.Gallery(label="Best matches", columns=4, height="auto")
        txt_btn.click(search_by_text, inputs=txt_in, outputs=txt_out)
        txt_in.submit(search_by_text, inputs=txt_in, outputs=txt_out)

if __name__ == "__main__":
    demo.launch(server_port=7861, inbrowser=True)
