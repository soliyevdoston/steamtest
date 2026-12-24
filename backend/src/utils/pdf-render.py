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

def _get_page_q_markers(page):
    """Return sorted list of [y_pos, q_num] from a page's text blocks."""
    blocks = page.get_text("blocks")
    q_markers = []
    for block in blocks:
        raw = str(block[4] or "").strip()
        # Search every line in the block (handles multi-question blocks)
        for line in raw.split('\n'):
            line = line.strip()
            m = re.match(r'^(\d{1,3})\s*[.)]\s', line)
            if m:
                q_num = int(m.group(1))
                if 1 <= q_num <= 200:
                    q_markers.append([float(block[1]), q_num])
                break  # only first match per block
    q_markers.sort(key=lambda x: x[0])
    return q_markers

def _find_question_for_image(img_y, q_markers, result):
    """
    Find the best question for an image at img_y.
    1st pass: last question ABOVE the image center.
    2nd pass: first question BELOW if none above (image at page top).
    If matched question already has an image, try the next question below.
    Returns q_num or None.
    """
    if not q_markers:
        return None

    # 1st pass: last question above
    associated_q = None
    for (q_y, q_num) in q_markers:
        if q_y < img_y:
            associated_q = q_num
        else:
            break

    # 2nd pass: if still None, take the first question below (image before any question)
    if associated_q is None:
        for (q_y, q_num) in q_markers:
            if q_y >= img_y:
                associated_q = q_num
                break

    if associated_q is None:
        return None

    # If that question already has an image, try the next question below it
    if str(associated_q) in result:
        for (q_y, q_num) in q_markers:
            if q_num > associated_q and str(q_num) not in result:
                associated_q = q_num
                break
        else:
            return None  # all questions on this page already have images

    return associated_q

def map_images(pdf_path, uploads_dir, base_url=""):
    """
    Map embedded images to question numbers based on page position.
    - Searches every line in every text block for question markers.
    - 1st pass: image is below question → assign to that question.
    - 2nd pass: image is above first question on page → assign to first question below.
    - If a question already has an image, the extra image goes to the next available question.
    - For images where get_image_rects() fails, uses page-midpoint as fallback y.
    Returns dict: {"question_number": image_url, ...}
    """
    os.makedirs(uploads_dir, exist_ok=True)
    doc = fitz.open(pdf_path)
    result = {}        # str(q_num) -> url
    seen_hashes = set()  # skip duplicate image content (logos/backgrounds)

    # Pre-build per-page question markers (for cross-page fallback)
    page_markers = [_get_page_q_markers(p) for p in doc]

    for page_num, page in enumerate(doc):
        q_markers = page_markers[page_num]

        # If page has no question markers, try to inherit from adjacent pages
        if not q_markers:
            # Try previous page's last question and next page's first question
            fallback = []
            if page_num > 0 and page_markers[page_num - 1]:
                fallback.append(page_markers[page_num - 1][-1])  # last q of prev page
            if page_num + 1 < len(page_markers) and page_markers[page_num + 1]:
                fallback.append(page_markers[page_num + 1][0])   # first q of next page
            if not fallback:
                continue
            q_markers = fallback

        for img_info in page.get_images(full=True):
            xref = img_info[0]

            # Try to get image position on page
            rects = []
            try:
                rects = page.get_image_rects(xref)
            except Exception:
                pass

            if rects:
                img_rect = rects[0]
                img_y = (float(img_rect.y0) + float(img_rect.y1)) / 2.0
            else:
                # Position unknown: place at page midpoint (will be matched by 2nd pass or above)
                img_y = page.rect.height / 2.0

            associated_q = _find_question_for_image(img_y, q_markers, result)
            if associated_q is None:
                continue

            try:
                base_image = doc.extract_image(xref)
                if not base_image:
                    continue
                img_bytes = base_image.get("image", b"")
                if len(img_bytes) < 1000:
                    continue

                img_hash = hashlib.md5(img_bytes).hexdigest()[:10]
                if img_hash in seen_hashes:
                    continue  # same image content already used (logo/background)
                seen_hashes.add(img_hash)

                ext = base_image.get("ext", "png").lower()
                if ext not in ("png", "jpg", "jpeg", "gif", "bmp", "webp"):
                    ext = "png"

                filename = f"pdf-q{associated_q}-p{page_num+1}-{img_hash}.{ext}"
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
