#!/usr/bin/env python3
"""
PDF text extractor using PyMuPDF.
Tries pymupdf4llm (layout-aware markdown) first, falls back to plain text.
Usage: python3 pdf-extract.py <filepath>
Outputs extracted text to stdout.
"""
import sys
import os

def extract(filepath):
    if not os.path.exists(filepath):
        print(f"ERROR: file not found: {filepath}", file=sys.stderr)
        sys.exit(1)

    # Try pymupdf4llm — layout-aware, handles multi-column PDFs
    try:
        import pymupdf4llm
        text = pymupdf4llm.to_markdown(filepath, show_progress=False)
        if text and text.strip():
            print(text, end="")
            return
    except Exception as e:
        print(f"pymupdf4llm failed: {e}", file=sys.stderr)

    # Fallback: basic pymupdf with layout sorting
    try:
        import fitz
        doc = fitz.open(filepath)
        parts = []
        for page in doc:
            # "text" mode with sorting preserves reading order
            parts.append(page.get_text("text", sort=True))
        doc.close()
        result = "\n".join(parts)
        if result.strip():
            print(result, end="")
            return
    except Exception as e:
        print(f"pymupdf failed: {e}", file=sys.stderr)

    sys.exit(2)  # Both methods failed

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: pdf-extract.py <filepath>", file=sys.stderr)
        sys.exit(1)
    extract(sys.argv[1])
