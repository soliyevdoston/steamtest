#!/usr/bin/env python3
"""Render PDF pages to base64 PNG images for AI processing."""
import sys, json, base64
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

if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    path = sys.argv[2] if len(sys.argv) > 2 else ""
    if cmd == "has_images":
        print(json.dumps({"has_images": has_images(path)}))
    else:
        print(json.dumps(render_pages(path)))
