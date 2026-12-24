#!/usr/bin/env python3
"""Render PDF pages to base64 PNG images for AI processing."""
import sys, json, base64, os, hashlib, re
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

def map_images(pdf_path, uploads_dir, base_url=""):
    """
    Map embedded images to question numbers based on page position (y-coordinate proximity).
    For each image, finds the last question number marker that appears ABOVE it on the same page.
    Returns dict: {"question_number": image_url, ...}
    """
    os.makedirs(uploads_dir, exist_ok=True)
    doc = fitz.open(pdf_path)
    result = {}   # str(q_num) -> url
    seen_xrefs = set()

    for page_num, page in enumerate(doc):
        # Get all text blocks with their bounding boxes
        blocks = page.get_text("blocks")
        # Each block: (x0, y0, x1, y1, text, block_no, block_type)

        # Find question number markers with y positions
        q_markers = []  # list of [y_top, q_num]
        for block in blocks:
            raw = str(block[4] or "").strip()
            # Try matching "9." or "9)" at the very start of block text
            m = re.match(r'^(\d{1,3})\s*[.)]\s', raw)
            if not m:
                # Try first line only (block may contain full question text)
                first_line = raw.split('\n')[0].strip()
                m = re.match(r'^(\d{1,3})\s*[.)]\s', first_line)
            if m:
                q_num = int(m.group(1))
                if 1 <= q_num <= 200:
                    q_markers.append([float(block[1]), q_num])

        q_markers.sort(key=lambda x: x[0])
        if not q_markers:
            continue

        # Process images on this page
        for img_info in page.get_images(full=True):
            xref = img_info[0]
            if xref in seen_xrefs:
                continue

            # Get image bounding box on the page
            try:
                rects = page.get_image_rects(xref)
            except Exception:
                rects = []
            if not rects:
                continue

            img_rect = rects[0]
            img_y = (float(img_rect.y0) + float(img_rect.y1)) / 2.0

            # Find the last question marker that starts ABOVE the image center
            associated_q = None
            for (q_y, q_num) in q_markers:
                if q_y < img_y:
                    associated_q = q_num
                else:
                    break  # sorted ascending, stop once we pass the image

            if associated_q is None:
                continue  # image before any question on this page

            # Only keep first (topmost) image per question
            if str(associated_q) in result:
                continue

            seen_xrefs.add(xref)

            try:
                base_image = doc.extract_image(xref)
                if not base_image:
                    continue
                img_bytes = base_image.get("image", b"")
                if len(img_bytes) < 1000:  # skip tiny decorations
                    continue

                ext = base_image.get("ext", "png").lower()
                if ext not in ("png", "jpg", "jpeg", "gif", "bmp", "webp"):
                    ext = "png"

                hash_val = hashlib.md5(img_bytes).hexdigest()[:10]
                filename = f"pdf-q{associated_q}-p{page_num+1}-{hash_val}.{ext}"
                abs_path = os.path.join(str(uploads_dir), filename)
                if not os.path.exists(abs_path):
                    with open(abs_path, "wb") as f:
                        f.write(img_bytes)

                url = f"{base_url.rstrip('/')}/uploads/{filename}" if base_url else f"/uploads/{filename}"
                result[str(associated_q)] = url
            except Exception:
                pass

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
    elif cmd == "map_images":
        uploads_dir = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.getcwd(), "uploads")
        base_url    = sys.argv[4] if len(sys.argv) > 4 else ""
        print(json.dumps(map_images(path, uploads_dir, base_url)))
    else:
        print(json.dumps(render_pages(path)))
