#!/usr/bin/env python3
"""Render PDF pages to base64 PNG images for AI processing."""
import sys, json, base64, os, hashlib
try:
    import fitz
except ImportError:
    print(json.dumps({"error": "PyMuPDF not installed"}))
    sys.exit(1)

def has_images(pdf_path):
    doc = fitz.open(pdf_path)
    for page in doc:
        if page.get_images():
            return True
    return False

def render_pages(pdf_path, dpi=150):
    doc = fitz.open(pdf_path)
    mat = fitz.Matrix(dpi / 72, dpi / 72)
    pages = []
    for page in doc:
        pix = page.get_pixmap(matrix=mat)
        b64 = base64.b64encode(pix.tobytes("png")).decode("utf-8")
        pages.append(b64)
    return pages

def extract_images(pdf_path, uploads_dir, base_url=""):
    """Extract embedded images from PDF pages, save to uploads_dir.
    Returns list of lists: outer = pages, inner = image URLs for that page."""
    os.makedirs(uploads_dir, exist_ok=True)
    doc = fitz.open(pdf_path)
    result = []
    seen_xrefs = set()
    for page_num, page in enumerate(doc):
        page_imgs = []
        for img_index, img_info in enumerate(page.get_images(full=True)):
            xref = img_info[0]
            if xref in seen_xrefs:
                continue
            seen_xrefs.add(xref)
            try:
                base_image = doc.extract_image(xref)
                image_bytes = base_image.get("image", b"")
                if len(image_bytes) < 1000:  # skip tiny icons/decorations
                    continue
                ext = base_image.get("ext", "png").lower()
                if ext not in ("png", "jpg", "jpeg", "gif", "bmp", "webp"):
                    ext = "png"
                hash_val = hashlib.md5(image_bytes).hexdigest()[:10]
                filename = f"pdf-p{page_num+1}-img{img_index+1}-{hash_val}.{ext}"
                abs_path = os.path.join(uploads_dir, filename)
                if not os.path.exists(abs_path):
                    with open(abs_path, "wb") as f:
                        f.write(image_bytes)
                url = f"{base_url.rstrip('/')}/uploads/{filename}" if base_url else f"/uploads/{filename}"
                page_imgs.append(url)
            except Exception:
                pass
        result.append(page_imgs)
    return result

if __name__ == "__main__":
    cmd  = sys.argv[1] if len(sys.argv) > 1 else "render"
    path = sys.argv[2] if len(sys.argv) > 2 else ""
    if cmd == "has_images":
        print(json.dumps({"has_images": has_images(path)}))
    elif cmd == "extract_images":
        uploads_dir = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.getcwd(), "uploads")
        base_url    = sys.argv[4] if len(sys.argv) > 4 else ""
        print(json.dumps(extract_images(path, uploads_dir, base_url)))
    else:
        print(json.dumps(render_pages(path)))
