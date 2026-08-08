import fitz
from docx import Document
from pathlib import Path
import re
from collections import Counter
import heapq
import string
import io
try:
    from PIL import Image
    import pytesseract
    import os
    
    # Configure path for Windows users if typically installed
    tess_path1 = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
    tess_path2 = r'C:\Program Files (x86)\Tesseract-OCR\tesseract.exe'
    
    if os.path.exists(tess_path1):
        pytesseract.pytesseract.tesseract_cmd = tess_path1
    elif os.path.exists(tess_path2):
        pytesseract.pytesseract.tesseract_cmd = tess_path2
    # else, pytesseract will try to find 'tesseract' in system PATH
except ImportError:
    Image, pytesseract = None, None
from docx import Document
from pathlib import Path
import re
from collections import Counter
import heapq
import string


def extract_pdf_text(file_path: str):
    """
    Extract text from a PDF file.

    Returns:
        text: complete extracted text
        page_count: number of pages
        pages: list of per-page text
    """
    pdf = fitz.open(file_path)
    pages = []

    for page_num, page in enumerate(pdf):
        text = page.get_text()
        
        # OCR Fallback if page is entirely an image (no embedded text layer)
        if not text.strip() and pytesseract:
            try:
                pix = page.get_pixmap()
                img = Image.open(io.BytesIO(pix.tobytes("png")))
                text = pytesseract.image_to_string(img)
            except Exception as e:
                print(f"OCR Error on page {page_num}: {e}")
                
        pages.append(text)

    full_text = "\n\n".join(pages)
    page_count = len(pdf)
    pdf.close()

    return full_text, page_count, pages


def extract_docx_text(file_path: str):
    """
    Extract text from a DOCX file.
    """
    document = Document(file_path)
    paragraphs = []

    for paragraph in document.paragraphs:
        if paragraph.text.strip():
            paragraphs.append(paragraph.text)

    full_text = "\n\n".join(paragraphs)
    pages = [full_text] if full_text.strip() else []
    page_count = 1 if pages else None

    return full_text, page_count, pages


def extract_image_text(file_path: str):
    """
    Extract text from an image file using OCR.
    """
    if not pytesseract or not Image:
        raise ValueError("OCR library (pytesseract or Pillow) is not available.")
    
    try:
        img = Image.open(file_path)
        text = pytesseract.image_to_string(img)
    except Exception as e:
        raise ValueError(f"OCR processing failed: {str(e)}")
        
    pages = [text] if text.strip() else []
    page_count = 1 if pages else None
    return text, page_count, pages


def extract_text(file_path: str):
    """
    Automatically select the correct parser based on file extension.

    Returns:
        full_text, page_count, pages
    """
    extension = Path(file_path).suffix.lower()

    if extension == ".pdf":
        return extract_pdf_text(file_path)
    elif extension == ".docx":
        return extract_docx_text(file_path)
    elif extension in [".jpg", ".jpeg", ".png"]:
        return extract_image_text(file_path)
    else:
        raise ValueError("Unsupported file type. Only PDF, DOCX, and images are supported.")


def _tokenize_sentences(text: str):
    sentences = re.split(r'(?<=[.!?])\s+', text.replace('\r', ' '))
    return [s.strip() for s in sentences if s.strip()]


def summarize_text(text: str, max_sentences: int = 5):
    """Extractive summarizer: score sentences by word frequency and return top sentences."""
    if not text or not text.strip():
        return ''

    text_clean = text.replace('\n', ' ')
    words = [w.strip(string.punctuation).lower() for w in text_clean.split() if w.strip()]
    if not words:
        return ''

    stopwords = set(["the","and","to","of","in","a","is","for","that","on","be","with","as","by","this","are","or","it","an","at","from"]) 
    freqs = Counter(w for w in words if w and w not in stopwords)

    sentences = _tokenize_sentences(text)
    if not sentences:
        return ''

    sentence_scores = {}
    for i, sent in enumerate(sentences):
        sent_words = [w.strip(string.punctuation).lower() for w in sent.split() if w.strip()]
        score = 0
        for w in sent_words:
            score += freqs.get(w, 0)
        if sent_words:
            sentence_scores[i] = score / (len(sent_words) ** 0.5)

    top_n = heapq.nlargest(max_sentences, sentence_scores, key=lambda i: sentence_scores[i])
    top_n_sorted = sorted(top_n)
    summary = ' '.join([sentences[i] for i in top_n_sorted])
    return summary


def extract_clauses(text: str, min_length: int = 30):
    """Clause segmentation: split by line breaks and headings."""
    if not text or not text.strip():
        return []

    lines = [l.strip() for l in text.splitlines()]
    blocks = []
    current = []
    for line in lines:
        if not line:
            if current:
                blocks.append(' '.join(current))
                current = []
        else:
            current.append(line)
    if current:
        blocks.append(' '.join(current))

    clause_candidates = []
    for block in blocks:
        parts = re.split(r'(?<=\.|:)\s+(?=[A-Z])', block)
        for p in parts:
            p_clean = p.strip()
            if len(p_clean) >= min_length:
                clause_candidates.append(p_clean)

    seen = set()
    clauses = []
    for c in clause_candidates:
        key = c[:120]
        if key in seen:
            continue
        seen.add(key)
        clauses.append({
            'clause_text': c,
            'length': len(c),
        })

    return clauses
