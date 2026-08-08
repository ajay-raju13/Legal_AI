# Legal Intelligence Copilot

An enterprise-grade, AI-powered legal contract analysis platform designed to ingest, process, and analyze complex legal documents (NDAs, MSAs, DPAs).

## 🚀 Architecture

Our platform leverages a modern split-stack architecture, utilizing a robust FastAPI backend and a responsive, dynamic React frontend.

```mermaid
graph TD
    %% Frontend Layer
    subgraph Frontend [React / Vite Frontend]
        UI[Dashboard UI]
        Chat[LexiAI Chat Interface]
    end

    %% Backend Layer
    subgraph Backend [FastAPI Backend]
        API[API Routers]
        Auth[JWT Authentication]
        Parser[Document Parser - PyMuPDF]
        Extractor[LLM Extraction Pipeline]
    end

    %% Infrastructure Layer
    subgraph Infrastructure [Data & Infrastructure]
        DB[(PostgreSQL / Supabase)]
        VectorDB[(Pinecone Vector Search)]
    end

    %% Connections
    UI <-->|REST API| API
    Chat <-->|Chat Context| API
    
    API --> Auth
    API --> Parser
    Parser --> Extractor
    
    Extractor -->|Entity / Clause Data| DB
    Extractor -->|Embeddings| VectorDB
    API <-->|Query| DB
    API <-->|Semantic Search| VectorDB
```

## 🛠️ Tech Stack

*   **Frontend:** React 19, Vite, Tailwind CSS 4
*   **Backend:** Python, FastAPI, Uvicorn
*   **Database:** PostgreSQL (via Supabase)
*   **Document Parsing:** PyMuPDF, `python-docx`
*   **AI Integration:** HuggingFace Hub (Upcoming v2), Pinecone (Upcoming v2)

## ⚙️ Setup & Installation

### Prerequisites
*   Node.js (v18+)
*   Python (3.9+)
*   Supabase Account (Database)

### 1. Backend Setup
```bash
cd dashboard/backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in `dashboard/backend` with your Supabase credentials:
```env
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
```

Run the backend server:
```bash
cd app
uvicorn main:app --reload --host 0.0.0.0 --port 8001
```

### 2. Frontend Setup
```bash
cd dashboard/frontend
npm install
npm run dev
```

## 📚 API Documentation

Once the backend is running, FastAPI automatically generates interactive documentation accessible at:
*   **Swagger UI:** `http://localhost:8001/docs`

### Core Endpoints
*   `POST /documents/upload` - Uploads a PDF/DOCX and triggers the analysis pipeline.
*   `GET /documents` - Retrieves a list of all analyzed documents.
*   `GET /documents/{id}/analysis` - Retrieves extracted clauses, entities, risks, and compliance scores.
*   `POST /chat` - Interfaces with the LexiAI legal assistant contextually aware of uploaded documents.
