import os
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.routes.analyze import router as analyze_router


load_dotenv()



app = FastAPI(
    title ="Resume Analyzer API",
    description = "AI-powered resume analysis using GPT-4o-mini",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

#Register routes
app.include_router(analyze_router, prefix = "/api/v1", tags = ["Resume Analysis"])

# @app.get("/")
# def root():
#     return {
#         "message": "Resume Analyzer API is running",
#         "docs": "/docs",
#         "usage": "POST /api/v1/analyze with a PDF or TXT file"
#     }

@app.get("/health")
def health_check():
    return {"status": "healthy"}

@app.get("/debug/key")
def debug_key():
    key = os.getenv("OPENAI_API_KEY")
    if key:
        return {"key_loaded": True, "starts_with": key[:8] + "..."}
    else:
        return {"key_loaded": False, "hint": "Check your .env file"}

app.mount("/", StaticFiles(directory="ui", html=True), name="ui")