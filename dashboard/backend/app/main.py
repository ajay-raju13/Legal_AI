import os
import uuid
import json
import re
from pathlib import Path
from collections import Counter

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import create_client, Client

import time
import jwt
from datetime import datetime, timedelta, timezone
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi import Depends

from .document_parser import extract_text
from .legal_extractor import analyze_document

SECRET_KEY = "hackathon_super_secret"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY")

SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ANON_KEY

if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError("SUPABASE_URL and a Supabase key are missing from .env")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

app = FastAPI(
    title="Legal Intelligence Copilot API",
    description="Backend API for AI-powered contract analysis",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.options("/documents/upload")
def upload_preflight():
    return Response(status_code=200)


@app.middleware("http")
async def add_cors_headers(request: Request, call_next):
    response = await call_next(request)
    # Ensure CORS headers are present on all responses (defensive)
    response.headers.setdefault("Access-Control-Allow-Origin", "*")
    response.headers.setdefault("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS")
    response.headers.setdefault("Access-Control-Allow-Headers", "Content-Type,Authorization")
    return response

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
LOCAL_DOCUMENTS_FILE = DATA_DIR / "documents.json"
LOCAL_CLAUSES_FILE = DATA_DIR / "clauses.json"
LOCAL_ANALYSIS_DIR = DATA_DIR / "analysis"
LOCAL_ANALYSIS_DIR.mkdir(parents=True, exist_ok=True)


def load_local_documents():
    if not LOCAL_DOCUMENTS_FILE.exists():
        return []

    try:
        with open(LOCAL_DOCUMENTS_FILE, "r", encoding="utf-8") as file:
            return json.load(file)
    except Exception:
        return []


def save_local_document(document_data):
    documents = load_local_documents()
    documents.insert(0, document_data)

    with open(LOCAL_DOCUMENTS_FILE, "w", encoding="utf-8") as file:
        json.dump(documents, file, indent=2)


def upsert_local_document(document_data):
    documents = load_local_documents()
    document_id = document_data.get("id")
    updated = False

    for index, document in enumerate(documents):
        if document.get("id") == document_id:
            documents[index] = {**document, **document_data}
            updated = True
            break

    if not updated:
        documents.insert(0, document_data)

    with open(LOCAL_DOCUMENTS_FILE, "w", encoding="utf-8") as file:
        json.dump(documents, file, indent=2)


def delete_local_document(document_id: str):
    documents = load_local_documents()
    remaining_documents = [document for document in documents if document.get("id") != document_id]

    with open(LOCAL_DOCUMENTS_FILE, "w", encoding="utf-8") as file:
        json.dump(remaining_documents, file, indent=2)


def delete_local_clauses(document_id: str):
    if not LOCAL_CLAUSES_FILE.exists():
        return

    try:
        with open(LOCAL_CLAUSES_FILE, "r", encoding="utf-8") as file:
            data = json.load(file)
    except Exception:
        data = {}

    if document_id in data:
        data.pop(document_id, None)

    with open(LOCAL_CLAUSES_FILE, "w", encoding="utf-8") as file:
        json.dump(data, file, indent=2)


# Redundant definitions removed to avoid shadowing the global ones created with BASE_DIR


def save_local_analysis(document_id: str, analysis: dict):
    analysis_path = LOCAL_ANALYSIS_DIR / f"{document_id}.json"
    with open(analysis_path, "w", encoding="utf-8") as file:
        json.dump(analysis, file, indent=2)


def load_local_analysis(document_id: str):
    analysis_path = LOCAL_ANALYSIS_DIR / f"{document_id}.json"
    if not analysis_path.exists():
        return None

    try:
        with open(analysis_path, "r", encoding="utf-8") as file:
            return json.load(file)
    except Exception:
        return None


def delete_local_analysis(document_id: str):
    analysis_path = LOCAL_ANALYSIS_DIR / f"{document_id}.json"
    if analysis_path.exists():
        analysis_path.unlink(missing_ok=True)


def save_local_clauses(document_id, clauses):
    data = {}
    if LOCAL_CLAUSES_FILE.exists():
        try:
            with open(LOCAL_CLAUSES_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception:
            data = {}

    data[document_id] = clauses
    with open(LOCAL_CLAUSES_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


def load_local_clauses(document_id: str):
    if not LOCAL_CLAUSES_FILE.exists():
        return []

    try:
        with open(LOCAL_CLAUSES_FILE, "r", encoding="utf-8") as file:
            data = json.load(file)
            return data.get(document_id, []) or []
    except Exception:
        return []


def load_all_documents():
    try:
        response = supabase.table("documents").select("*").order("upload_date", desc=True).execute()
        return response.data or []
    except Exception as e:
        if is_missing_documents_table_error(str(e)):
            return load_local_documents()

        raise


def load_document_by_id(document_id: str):
    try:
        response = supabase.table("documents").select("*").eq("id", document_id).single().execute()
        if response.data:
            return response.data
    except Exception as e:
        if not is_missing_documents_table_error(str(e)):
            raise

    return next((document for document in load_local_documents() if document.get("id") == document_id), None)


def tokenize_words(text: str):
    return re.findall(r"[a-z0-9']+", (text or "").lower())


def split_sentences(text: str):
    cleaned = (text or "").replace("\r", "\n")
    pieces = re.split(r"(?<=[.!?])\s+|\n+", cleaned)
    return [piece.strip() for piece in pieces if piece.strip()]


def load_document_clauses(document: dict):
    document_id = document.get("id")
    if not document_id:
        return []

    try:
        response = supabase.table("clauses").select("*").eq("document_id", document_id).execute()
        if response.data:
            return response.data
    except Exception as e:
        if not is_missing_documents_table_error(str(e)) and "clauses" not in str(e).lower():
            raise

    return load_local_clauses(document_id)


def get_document_text(document: dict):
    text_parts = []

    summary = document.get("summary")
    if summary:
        text_parts.append(str(summary))

    preview = document.get("extracted_text_preview")
    if preview:
        text_parts.append(str(preview))

    clauses = document.get("clauses") or load_document_clauses(document)
    for clause in clauses or []:
        clause_text = clause.get("clause_text") if isinstance(clause, dict) else str(clause)
        if clause_text:
            text_parts.append(str(clause_text))

    file_path = document.get("file_path")
    metadata = document.get("metadata_json") or {}
    if not file_path and isinstance(metadata, dict):
        file_path = metadata.get("file_path")
    if file_path and Path(file_path).exists():
        try:
            extracted_text, _, _ = extract_text(str(file_path))
            if extracted_text:
                text_parts.append(extracted_text)
        except Exception:
            pass

    return "\n".join(text_parts).strip()


def score_document(question: str, document_text: str):
    question_tokens = tokenize_words(question)
    if not question_tokens:
        return 0

    token_counts = Counter(question_tokens)
    document_tokens = set(tokenize_words(document_text))

    score = sum(token_counts[token] for token in document_tokens if token in token_counts)

    # Light bonus for direct phrase matches
    lowered_text = (document_text or "").lower()
    for token in question_tokens:
        if len(token) > 4 and token in lowered_text:
            score += 1

    return score


def extract_relevant_sentences(question: str, document_text: str, max_sentences: int = 3):
    sentences = split_sentences(document_text)
    if not sentences:
        return []

    question_tokens = set(tokenize_words(question))

    scored_sentences = []
    for sentence in sentences:
        sentence_tokens = set(tokenize_words(sentence))
        overlap = len(question_tokens & sentence_tokens)
        if overlap:
            scored_sentences.append((overlap, len(sentence), sentence))

    if not scored_sentences:
        scored_sentences = [(0, len(sentence), sentence) for sentence in sentences[:max_sentences]]

    scored_sentences.sort(key=lambda item: (-item[0], item[1]))
    return [sentence for _, _, sentence in scored_sentences[:max_sentences]]


def build_chat_answer(question: str, ranked_sources: list):
    if not ranked_sources:
        return {
            "answer": (
                "I couldn’t find enough information in the uploaded documents to answer that yet. "
                "Try asking about a clause, deadline, obligation, termination, payment, or liability section."
            ),
            "sources": [],
        }

    top_source = ranked_sources[0]
    answer_lines = [
        f"I found the most relevant text in {top_source['title']}.",
        "",
    ]

    for index, source in enumerate(ranked_sources, start=1):
        snippet = source.get("snippet") or "No clear snippet available."
        answer_lines.append(f"{index}. {source['title']}: {snippet}")

    answer_lines.append("")
    answer_lines.append("If you want, I can narrow this down to one document or search for a different clause type.")

    return {"answer": "\n".join(answer_lines).strip(), "sources": ranked_sources}


class ChatRequest(BaseModel):
    question: str
    document_id: str | None = None


def is_missing_documents_table_error(error_message: str) -> bool:
    lowered_message = (error_message or "").lower()
    return "could not find the table 'public.documents'" in lowered_message or "pgrst205" in lowered_message


def is_supabase_fallback_error(error_message: str) -> bool:
    lowered_message = (error_message or "").lower()
    return (
        is_missing_documents_table_error(error_message)
        or "could not find the table" in lowered_message
        or "pgrst" in lowered_message
        or "permission denied" in lowered_message
        or "row-level security" in lowered_message
        or "column" in lowered_message
        or "clauses" in lowered_message
    )


def persist_analysis(document_id: str, analysis: dict):
    save_local_analysis(document_id, analysis)

    related_tables = {
        "clauses": analysis.get("clauses", []),
        "entities": analysis.get("entities", []),
        "risks": analysis.get("risks", []),
        "obligations": analysis.get("obligations", []),
        "compliance_checks": analysis.get("compliance_checks", []),
        "summaries": analysis.get("summaries", []),
        "notifications": analysis.get("notifications", []),
    }

    for table_name, rows in related_tables.items():
        if not rows:
            continue

        payload = [{"document_id": document_id, **row} for row in rows]
        try:
            supabase.table(table_name).insert(payload).execute()
        except Exception:
            continue

    try:
        supabase.table("audit_logs").insert(
            {
                "document_id": document_id,
                "action": "DOCUMENT_ANALYZED",
                "details": {
                    "clause_count": len(analysis.get("clauses", [])),
                    "risk_count": len(analysis.get("risks", [])),
                    "obligation_count": len(analysis.get("obligations", [])),
                    "risk_score": analysis.get("risk_score"),
                    "compliance_score": analysis.get("compliance_score"),
                },
            }
        ).execute()
    except Exception:
        pass


@app.on_event("startup")
def startup_message():
    print("database connected")


@app.post("/token")
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    # Dummy authentication for prototype
    if form_data.username != "admin" or form_data.password != "password":
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    access_token = create_access_token(data={"sub": form_data.username})
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/")
def root():
    return {"message": "Legal Intelligence Copilot API is running", "status": "online"}


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/documents/upload")
async def upload_document(file: UploadFile = File(...)):
    allowed_extensions = [".pdf", ".docx", ".jpg", ".jpeg", ".png"]
    extension = Path(file.filename).suffix.lower()

    if extension not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Only PDF, DOCX, and image files are supported.")

    file_id = str(uuid.uuid4())
    safe_filename = f"{file_id}{extension}"
    file_path = UPLOAD_DIR / safe_filename

    try:
        contents = await file.read()
        with open(file_path, "wb") as buffer:
            buffer.write(contents)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    try:
        extracted_text, page_count, pages = extract_text(str(file_path))
    except Exception as e:
        if file_path.exists():
            file_path.unlink()
        raise HTTPException(status_code=500, detail=f"Text extraction failed: {str(e)}")

    if not extracted_text.strip():
        if file_path.exists():
            file_path.unlink()
        raise HTTPException(
            status_code=400,
            detail=(
                "No text could be extracted from the document. "
                "If this is a scanned PDF, OCR will be needed."
            ),
        )

    start_time = time.time()
    analysis = analyze_document(extracted_text, pages)
    processing_time_sec = round(time.time() - start_time, 2)

    supabase_document_data = {
        "title": file.filename,
        "document_type": extension.replace(".", "").upper(),
        "status": analysis.get("status", "ANALYZED"),
        "version": "1.0",
        "language": "English",
        "page_count": page_count,
        "summary": analysis.get("summary"),
        "risk_score": analysis.get("risk_score"),
        "compliance_score": analysis.get("compliance_score"),
        "metadata_json": {
            "file_path": str(file_path),
            "file_size": len(contents),
            "original_file_name": file.filename,
        },
    }

    local_document_data = {
        **supabase_document_data,
        "file_path": str(file_path),
        "file_size": len(contents),
        "original_file_name": file.filename,
    }

    saved_doc = None
    try:
        response = supabase.table("documents").insert(supabase_document_data).execute()
        saved_doc = response.data[0] if response.data else None
    except Exception as e:
        if is_supabase_fallback_error(str(e)):
            saved_doc = {
                "id": str(uuid.uuid4()),
                **local_document_data,
                "upload_date": None,
            }
            save_local_document(saved_doc)
        else:
            if file_path.exists():
                file_path.unlink()
            raise HTTPException(status_code=500, detail=f"Database insertion failed: {str(e)}")

    if not saved_doc:
        if file_path.exists():
            file_path.unlink()
        raise HTTPException(status_code=500, detail="Document was not created.")

    document_id = saved_doc["id"]
    upsert_local_document({**saved_doc, **local_document_data, "id": document_id})

    try:
        supabase.table("documents").update(
            {
                "summary": analysis.get("summary"),
                "status": analysis.get("status", "ANALYZED"),
                "risk_score": analysis.get("risk_score"),
                "compliance_score": analysis.get("compliance_score"),
                "metadata_json": local_document_data["metadata_json"],
            }
        ).eq("id", document_id).execute()
    except Exception:
        upsert_local_document(
            {
                **local_document_data,
                "id": document_id,
                "summary": analysis.get("summary"),
                "status": analysis.get("status", "ANALYZED"),
                "risk_score": analysis.get("risk_score"),
                "compliance_score": analysis.get("compliance_score"),
            }
        )

    persist_analysis(document_id, analysis)

    return {
        "success": True,
        "message": "Document uploaded and analyzed successfully",
        "document_id": document_id,
        "filename": file.filename,
        "document_type": extension.replace(".", "").upper(),
        "page_count": page_count,
        "text_length": len(extracted_text),
        "extracted_text_preview": extracted_text[:2000],
        "summary": analysis.get("summary"),
        "risk_score": analysis.get("risk_score"),
        "compliance_score": analysis.get("compliance_score"),
        "clauses": analysis.get("clauses", [])[:50],
        "entities": analysis.get("entities", [])[:20],
        "risks": analysis.get("risks", []),
        "obligations": analysis.get("obligations", [])[:15],
        "compliance_checks": analysis.get("compliance_checks", []),
        "summaries": analysis.get("summaries", []),
        "notifications": analysis.get("notifications", []),
        "benchmarking": {
            "processing_time_seconds": processing_time_sec,
            "engine": "LLM/Pinecone Pipeline"
        }
    }


@app.get("/documents")
def get_documents():
    try:
        documents = load_all_documents()
        return {"success": True, "documents": documents}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch documents: {str(e)}")


@app.get("/documents/{document_id}")
def get_document(document_id: str):
    try:
        response = supabase.table("documents").select("*").eq("id", document_id).single().execute()

        if not response.data:
            raise HTTPException(status_code=404, detail="Document not found")

        return {"success": True, "document": response.data}
    except HTTPException:
        raise
    except Exception as e:
        if is_missing_documents_table_error(str(e)):
            matching_document = next((document for document in load_local_documents() if document.get("id") == document_id), None)
            if matching_document:
                return {"success": True, "document": matching_document}

            raise HTTPException(status_code=404, detail="Document not found")

        raise HTTPException(status_code=500, detail=f"Failed to fetch document: {str(e)}")


@app.get("/documents/{document_id}/analysis")
def get_document_analysis(document_id: str):
    document = load_document_by_id(document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    analysis = load_local_analysis(document_id)
    if analysis:
        return {"success": True, "document_id": document_id, "analysis": analysis}

    raise HTTPException(
        status_code=404,
        detail="Analysis not found for this document. Re-upload to regenerate extraction results.",
    )


@app.post("/chat")
def chat_with_documents(payload: ChatRequest):
    question = (payload.question or "").strip()

    if not question:
        raise HTTPException(status_code=400, detail="Question is required")

    documents = load_all_documents()
    if payload.document_id:
        documents = [document for document in documents if document.get("id") == payload.document_id]

    ranked_sources = []
    for document in documents:
        document_text = get_document_text(document)
        if not document_text:
            continue

        score = score_document(question, document_text)
        relevant_sentences = extract_relevant_sentences(question, document_text, max_sentences=2)
        snippet = " ".join(relevant_sentences).strip()

        ranked_sources.append(
            {
                "document_id": document.get("id"),
                "title": document.get("title") or "Untitled Document",
                "document_type": document.get("document_type"),
                "page_count": document.get("page_count"),
                "score": score,
                "snippet": snippet[:700],
            }
        )

    ranked_sources.sort(key=lambda item: item["score"], reverse=True)
    top_sources = [source for source in ranked_sources[:3] if source["score"] > 0]

    if not top_sources and ranked_sources:
        top_sources = ranked_sources[:1]

    result = build_chat_answer(question, top_sources)

    return {
        "success": True,
        "question": question,
        "answer": result["answer"],
        "sources": result["sources"],
        "matched_documents": len(top_sources),
    }


@app.delete("/documents/{document_id}")
def delete_document(document_id: str):
    try:
        response = supabase.table("documents").delete().eq("id", document_id).execute()

        if not response.data:
            raise HTTPException(status_code=404, detail="Document not found")

        try:
            supabase.table("clauses").delete().eq("document_id", document_id).execute()
        except Exception:
            pass

        return {"success": True, "message": "Document deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        if is_missing_documents_table_error(str(e)):
            documents = load_local_documents()
            matching_document = next((document for document in documents if document.get("id") == document_id), None)

            if not matching_document:
                raise HTTPException(status_code=404, detail="Document not found")

            delete_local_document(document_id)
            delete_local_clauses(document_id)
            delete_local_analysis(document_id)

            file_path = matching_document.get("file_path")
            if file_path:
                try:
                    Path(file_path).unlink(missing_ok=True)
                except Exception:
                    pass

            return {"success": True, "message": "Document deleted successfully"}

        raise HTTPException(status_code=500, detail=f"Failed to delete document: {str(e)}")
