# 📄 Resume Analyzer API

An AI-powered resume analysis tool built with **FastAPI** and **GPT-4o-mini**. Upload a PDF, DOCX, or TXT resume and get back a structured analysis — including an overall score, skills extraction, experience breakdown, ATS compatibility check, strengths/weaknesses, and actionable improvement suggestions.

---

## ✨ Features

- **Multi-format support** — PDF, DOCX, and TXT resumes
- **Selectable OpenAI models** — GPT-4o mini, GPT-4.1 mini, GPT-5 mini, GPT-5.4 mini, GPT-5.4, and GPT-5.4 nano
- **Structured scoring** — Overall score out of 100 based on clarity, skills, achievements, education, and ATS compatibility
- **ATS compatibility check** — Flags issues that may prevent the resume from passing applicant tracking systems
- **Strengths & weaknesses** — Concise, specific feedback per resume
- **Improvement suggestions** — 3–7 actionable recommendations
- **Editable improved resume** — Generates a fact-preserving rewrite from the review and lets the user edit the draft before download
- **ATS-friendly DOCX export** — Creates an editable single-column Word document with standard section headings
- **Frontend UI** — Clean drag-and-drop interface with results rendered inline
- **Interactive docs** — Auto-generated Swagger UI at `/docs`

---

## 🗂️ Project Structure

```
resume-analyzer-api/
├── app/
│   ├── models/
│   │   └── schemas.py          # Pydantic models (request/response shapes)
│   ├── prompts/
│   │   └── resume_prompt.py    # System prompt + user prompt builder for GPT
│   ├── routes/
│   │   └── analyze.py          # POST /api/v1/analyze endpoint
│   └── services/
│       ├── analyzer.py         # OpenAI API call + response parsing
│       └── extractor.py        # PDF / DOCX / TXT text extraction
├── ui/
│   ├── index.html              # Frontend entry point
│   ├── script.js               # Fetch logic + result rendering
│   └── styles.css              # UI styling
├── main.py                     # FastAPI app setup, CORS, route registration
├── test_api.py                 # Quick OpenAI connectivity test
├── requirements.txt
└── .env                        # API keys (not committed)
```

---

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-username/resume-analyzer-api.git
cd resume-analyzer-api
```

### 2. Create and activate a virtual environment

```bash
python -m venv venv
source venv/bin/activate        # macOS/Linux
venv\Scripts\activate           # Windows
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Set up environment variables

Create a `.env` file in the root directory:

```env
OPENAI_API_KEY=sk-...your-key-here...
```

You can verify the key is loaded correctly by hitting the debug endpoint after starting the server:

```
GET http://localhost:8000/debug/key
```

### 5. Start the server

```bash
uvicorn main:app --reload
```

The API will be available at `http://localhost:8000`.

---

## 🖥️ Using the Frontend

Open `ui/index.html` in your browser (or serve it via a local server like VS Code Live Server on port 5500).

> **Important:** The frontend calls `http://localhost:8000/api/v1/analyze` directly. CORS middleware is configured in `main.py` to allow browser requests from any origin. If you change the API port, update `API_URL` at the top of `ui/script.js`.

---

## 📡 API Reference

### `POST /api/v1/analyze`

Upload a resume file and receive a structured analysis.

The response includes `improved_resume`, a complete resume draft organized into contact information, summary, experience, certifications, achievements, skills, and education. The web UI lets users review and edit these fields before exporting.

**Request** — `multipart/form-data`

| Field | Type   | Required | Description                    |
|-------|--------|----------|--------------------------------|
| file  | File   | ✅       | Resume file (PDF, DOCX, or TXT) |

**Constraints**
- Max file size: **5MB**
- Supported extensions: `.pdf`, `.docx`, `.txt`

**Response — `200 OK`**

```json
{
  "success": true,
  "filename": "ritesh_resume.pdf",
  "analysis": {
    "personal_info": {
      "name": "Ritesh Das",
      "email": "ritesh@example.com",
      "phone": "+91-XXXXXXXXXX",
      "location": "Agartala, India",
      "linkedin": "https://linkedin.com/in/ritesh-das"
    },
    "summary": "Experienced AEM Developer with 4 years...",
    "skills": ["AEM 6.5", "Java", "OSGi", "HTL", "Sling Models"],
    "experience": [
      {
        "company": "Epsilon",
        "role": "AEM Developer",
        "duration": "Jun 2022 - Present",
        "highlights": ["Led EU-AMEA site redesign across 15+ regional sites", "Resolved production security breach independently"]
      }
    ],
    "education": [
      {
        "institution": "XYZ University",
        "degree": "B.Tech Computer Science",
        "year": "2022",
        "gpa": null
      }
    ],
    "overall_score": 78,
    "strengths": ["Strong technical stack", "Quantified achievements"],
    "weaknesses": ["Missing certifications section"],
    "improvement_suggestions": ["Add a dedicated certifications section", "Quantify impact with metrics"],
    "ats_friendly": true,
    "ats_tips": ["Avoid tables in resume layout", "Use standard section headings"]
  }
}
```

**Error Response**

```json
{
  "success": false,
  "filename": "resume.pdf",
  "error": "No text found in the PDF."
}
```

---

### Other Endpoints

| Method | Path          | Description                          |
|--------|---------------|--------------------------------------|
| GET    | `/`           | Root — confirms API is running       |
| GET    | `/health`     | Health check                         |
| GET    | `/debug/key`  | Verifies OpenAI API key is loaded    |
| GET    | `/docs`       | Swagger UI (interactive API docs)    |
| POST   | `/api/v1/resume-docx` | Create an editable DOCX from the reviewed resume draft |

---

## ⚙️ Scoring Criteria

The `overall_score` is out of 100, evaluated across:

| Category                        | Points |
|---------------------------------|--------|
| Clarity & formatting            | 20     |
| Relevant skills listed          | 20     |
| Quantified achievements         | 20     |
| Education details               | 10     |
| ATS compatibility               | 15     |
| Overall completeness            | 15     |

---

## 🐛 Known Issues & Fixes

### Highlights rendering as individual characters

**Symptom:** Experience highlights appear as one character per bullet (`L`, `e`, `d`...).

**Cause:** The `highlights` field in `schemas.py` is typed as `str` instead of `List[str]`, and the GPT prompt returns it as a plain string. JavaScript's `for` loop over a string iterates characters.

**Fix (schemas.py):**
```python
from typing import List

class ExperienceItem(BaseModel):
    highlights: List[str] = []   # was: highlights: str
```

**Fix (resume_prompt.py):** Update the prompt to explicitly specify highlights as an array:
```
"highlights": ["achievement 1", "achievement 2"]
```

**Fix (script.js):** Add a frontend guard as a safety net:
```javascript
var highlightList = Array.isArray(e.highlights)
    ? e.highlights
    : (e.highlights ? [e.highlights] : []);
```

---

### Frontend shows "server is not running" despite API returning 200

**Cause:** Missing CORS middleware. The browser blocks cross-origin responses even when the API succeeds.

**Fix (main.py):**
```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## 🧪 Testing

To verify your OpenAI key and connectivity before running the full app:

```bash
python test_api.py
```

Expected output:
```
✅ Success: Hello! How can I help you?
```

---

## 📦 Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Backend   | FastAPI, Python 3.11+             |
| AI Models | OpenAI GPT-4o mini, GPT-4.1 mini, GPT-5 mini, GPT-5.4 mini, GPT-5.4, GPT-5.4 nano |
| PDF       | PyMuPDF (fitz)                    |
| DOCX      | python-docx                       |
| Validation| Pydantic v2                       |
| Server    | Uvicorn                           |
| Frontend  | Vanilla HTML / CSS / JavaScript   |

---

## 📝 License

MIT License. Feel free to use, modify, and distribute.
