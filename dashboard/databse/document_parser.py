import fitz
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

    for page in pdf:
        text = page.get_text()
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
    else:
        raise ValueError("Unsupported file type. Only PDF and DOCX are supported.")


def _tokenize_sentences(text: str):
    # naive sentence splitter
    sentences = re.split(r'(?<=[.!?])\s+', text.replace('\r', ' '))
    return [s.strip() for s in sentences if s.strip()]


def summarize_text(text: str, max_sentences: int = 5):
    """Extractive summarizer: score sentences by word frequency and return top sentences."""
    if not text or not text.strip():
        return ''

    # normalize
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

    # pick top sentences by score while preserving order
    top_n = heapq.nlargest(max_sentences, sentence_scores, key=lambda i: sentence_scores[i])
    top_n_sorted = sorted(top_n)
    summary = ' '.join([sentences[i] for i in top_n_sorted])
    return summary


def extract_clauses(text: str, min_length: int = 30):
    """Naive clause segmentation: split by line breaks and headings, filter short lines, and group lines into clause-like blocks."""
    if not text or not text.strip():
        return []

    lines = [l.strip() for l in text.splitlines()]
    # group contiguous non-empty lines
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

    # further split blocks by clause-like headings (e.g., '1.1', 'Section', 'Clause', all-caps headings)
    clause_candidates = []
    heading_re = re.compile(r'(^\d+\.|^section\b|^clause\b|^[A-Z\s]{3,}$)', re.IGNORECASE)
    for block in blocks:
        # split by common separators
        parts = re.split(r'(?<=\.|:)\s+(?=[A-Z])', block)
        for p in parts:
            p_clean = p.strip()
            if len(p_clean) >= min_length:
                clause_candidates.append(p_clean)

    # filter duplicates and short items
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
