"""
File validation, text extraction (PDF, TXT, MD), cleaning, and hashing for RAG ingestion.
"""

import hashlib
import io
import os
import re
from typing import Dict, List, Tuple
from pypdf import PdfReader

from config import settings

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".md", ".markdown"}


def clean_extracted_text(text: str) -> str:
    if not text:
        return ""
    # Remove null bytes and non-printable control characters (keep newlines and tabs)
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", text)
    # Collapse excessive horizontal whitespace while keeping paragraph breaks
    cleaned = re.sub(r"[ \t]+", " ", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def compute_content_hash(content: str) -> str:
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


def extract_from_upload(filename: str, raw_bytes: bytes) -> Tuple[List[Dict[str, object]], int, str]:
    """
    Validates file extension & size, extracts text segments with page numbers,
    and returns (pages, page_count, file_type_label).
    """
    if not filename:
        raise ValueError("Filename is required.")

    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(f"Unsupported file type '{ext}'. Allowed types: PDF, TXT, MD.")

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(raw_bytes) == 0:
        raise ValueError("Uploaded file is empty.")
    if len(raw_bytes) > max_bytes:
        raise ValueError(f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.")

    if ext == ".pdf":
        try:
            reader = PdfReader(io.BytesIO(raw_bytes))
        except Exception as exc:
            raise ValueError("Invalid or corrupted PDF file.") from exc

        pages: List[Dict[str, object]] = []
        for idx, page in enumerate(reader.pages, start=1):
            text = clean_extracted_text(page.extract_text() or "")
            if text:
                pages.append({"page_number": idx, "text": text})

        if not pages:
            raise ValueError("No extractable text found in PDF (scanned image PDFs without OCR are not supported).")
        return pages, len(reader.pages), "PDF"

    # TXT or Markdown
    try:
        decoded = raw_bytes.decode("utf-8")
    except UnicodeDecodeError:
        decoded = raw_bytes.decode("latin-1", errors="replace")

    cleaned = clean_extracted_text(decoded)
    if not cleaned:
        raise ValueError("Uploaded text document contains no readable text.")

    file_type = "Markdown" if ext in (".md", ".markdown") else "Text"
    return [{"page_number": 1, "text": cleaned}], 1, file_type
