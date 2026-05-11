# Resume Analyzer API

A small [FastAPI](https://fastapi.tiangolo.com/) service that accepts a resume as **PDF** or **plain text**, extracts the text, and returns a structured analysis from **OpenAI** (`gpt-4o-mini`), including ATS-oriented feedback and an overall score.

## Features

- **POST `/api/v1/analyze`** — multipart upload of `.pdf` or `.txt` (max **5 MB**)
- Text extraction via **PyMuPDF** for PDFs; UTF-8 / Latin-1 decoding for `.txt`
- Structured JSON response validated with **Pydantic** (`ResumeAnalysis`)
- Interactive docs at **`/docs`** (Swagger UI)

## Requirements

- **Python 3.10+** (recommended)
- An **OpenAI API key** with access to `gpt-4o-mini`

## Setup

### 1. Clone and create a virtual environment

From a terminal, go to the project folder (adjust the path if yours differs):

```bash
cd resume_analyzer
```

Create the virtual environment. On **macOS** and many **Linux** systems the command is `python3`; on **Windows** it is often `python`:

```bash
python3 -m venv venv
```

If `python3` is not found on macOS, install **Python 3.10+** first—for example from [python.org/downloads/macos](https://www.python.org/downloads/macos/), or with [Homebrew](https://brew.sh/):

```bash
brew install python
```

Then run `python3 -m venv venv` again.

**Activate the virtual environment**

**Windows (PowerShell):**

```powershell
.\venv\Scripts\Activate.ps1
```

**macOS (Terminal.app, iTerm, or integrated terminal in VS Code / Cursor):**

```bash
source venv/bin/activate
```

Your prompt should show `(venv)` when the environment is active. To leave it later, run `deactivate`.

**Linux:**

```bash
source venv/bin/activate
```

### 2. Install dependencies

The checked-in `requirements.txt` lists core file-handling packages. The app also needs FastAPI, Uvicorn, the OpenAI SDK, python-dotenv, and Pydantic. Install everything in one step:

With the venv **activated**, install packages (same command on Windows, macOS, and Linux):

```bash
pip install --upgrade pip
pip install fastapi "uvicorn[standard]" python-multipart PyMuPDF openai python-dotenv pydantic
```

Or install from `requirements.txt` and add the rest:

```bash
pip install -r requirements.txt
pip install fastapi "uvicorn[standard]" openai python-dotenv pydantic
```

### 3. Environment variables

Create a `.env` file in the project root (same folder as `main.py`).

**macOS / Linux** (from the project root, after activating `venv`):

```bash
nano .env
```

Add a single line, save, and exit (`Ctrl+O`, Enter, `Ctrl+X` in nano):

```env
OPENAI_API_KEY=sk-...
```

Alternatively:

```bash
echo 'OPENAI_API_KEY=sk-your-key-here' > .env
```

On **Windows**, create `.env` in File Explorer or your editor and paste the same `OPENAI_API_KEY=...` line.

Never commit `.env` or real keys; `.gitignore` already excludes `.env`.

## Run the server

From the project root, with the virtual environment **activated**:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Then open [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) to try the API (Safari, Chrome, or Firefox on macOS).

Optional connectivity check (after `.env` is set):

```bash
python test_api.py
```

On macOS, if `python` is not on your PATH inside the venv, use `python3 test_api.py`.

## API overview

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | Short usage message and links |
| GET | `/health` | Health check |
| GET | `/debug/key` | Whether `OPENAI_API_KEY` is loaded (shows only a short prefix — still treat keys as secret) |
| POST | `/api/v1/analyze` | Upload `file` (PDF or TXT) and receive analysis JSON |

### Example: analyze a resume with `curl`

**Windows (cmd / PowerShell)** — line continuation uses `^`:

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/analyze" ^
  -H "accept: application/json" ^
  -F "file=@C:\path\to\resume.pdf"
```

**macOS / Linux (bash or zsh)** — use `\` at the end of each line (paths are typical macOS user folders):

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/analyze" \
  -H "accept: application/json" \
  -F "file=@/Users/yourname/Documents/resume.pdf"
```

One line works everywhere:

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/analyze" -H "accept: application/json" -F "file=@/Users/yourname/Documents/resume.pdf"
```

### Success response shape

The handler returns an `AnalyzeResponse`:

- `success` — `true` on success
- `filename` — original upload name
- `analysis` — structured fields such as `personal_info`, `summary`, `skills`, `experience`, `education`, `overall_score`, `strength`, `weakness`, `improvement_suggestions`, `ats_friendly`, `ats_tips`

On some failures (for example LLM errors), `success` may be `false` and `error` will contain a message.

## Project layout

```
resume_analyzer/
├── main.py                 # FastAPI app entrypoint
├── requirements.txt
├── app/
│   ├── routes/analyze.py   # /analyze endpoint
│   ├── services/
│   │   ├── extractor.py    # PDF / TXT text extraction
│   │   └── analyzer.py     # OpenAI call + JSON parsing
│   ├── prompts/resume_prompt.py
│   └── models/schemas.py   # Request/response models
└── test_api.py             # Quick OpenAI connectivity check (optional)
```

## Notes

- Resume text sent to the model is **truncated** around **15,000 characters** to stay within reasonable context limits.
- **`test_api.py`** sends a minimal chat to OpenAI to verify your key and network; run with `python test_api.py` (or `python3 test_api.py` on macOS if needed) after activating the venv and configuring `.env`.
