

from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from io import BytesIO
import re
from app.services.extractor import extract_text
from app.services.analyzer import analyze_resume, SUPPORTED_MODELS
from app.models.schemas import AnalyzeResponse, ResumeDraft
from app.services.docx_builder import build_resume_docx

router = APIRouter()

ALLOWED_EXTENSIONS = {"pdf","txt","docx"}
MAX_FILE_SIZE = 5 * 1024 * 1024 #5MB

@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_resume_endpoint(
    file: UploadFile = File(...),
    model: str = Form("gpt-4o-mini")
):
    """
    Upload a resume (PDF or TXT) and get a detailed AI-powered analysis.

    """

    #Validate file extension
    ext = file.filename.lower().rsplit(".", 1)[-1] if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: .{ext}. Please upload a PDF or TXT or DOCX file.")

    #Read file bytes
    file_bytes = await file.read()

    #Validate file size
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail=f"File size exceeds the 5MB limit. Please upload a smaller file.")

    #Extract text
    try:
        resume_text = extract_text(file_bytes, file.filename)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if model not in SUPPORTED_MODELS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported model '{model}'. Choose one of: {', '.join(SUPPORTED_MODELS)}"
        )
    
    #Analyze resume with LLM
    try:
        analysis, improved_resume = analyze_resume(resume_text, model)
    except ValueError as e:
        return AnalyzeResponse(success=False, filename=file.filename, error=str(e))
    
    #Return structured response
    return AnalyzeResponse(success=True, filename=file.filename, analysis=analysis, improved_resume=improved_resume)


class ResumeDownloadRequest(BaseModel):
    resume: ResumeDraft


@router.post("/resume-docx")
async def download_resume_docx(payload: ResumeDownloadRequest):
    """Build an editable, single-column DOCX from the user's reviewed draft."""
    content = build_resume_docx(payload.resume)
    name = payload.resume.personal_info.name or "improved-resume"
    safe_name = re.sub(r"[^A-Za-z0-9_-]+", "-", name).strip("-") or "improved-resume"
    return StreamingResponse(
        BytesIO(content),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}-resume.docx"'},
    )
