from pydantic import BaseModel, Field
from typing import Optional

class PersonalInfo(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    linkedin: Optional[str] = None

class ExperienceItem(BaseModel):
    company: str
    role: str
    duration: str
    highlights: list[str]

class EducationItem(BaseModel):
    institution: str
    degree: str
    year: Optional[str] = None
    gpa: Optional[str] = None    

class ResumeDraft(BaseModel):
    """Editable, ATS-oriented resume content generated from the uploaded resume."""
    personal_info: PersonalInfo
    summary: str
    experience: list[ExperienceItem]
    certifications: list[str] = Field(default_factory=list)
    achievements: list[str] = Field(default_factory=list)
    skills: list[str]
    education: list[EducationItem]

class ResumeAnalysis(BaseModel):
    personal_info: PersonalInfo
    summary: str
    skills: list[str]
    experience: list[ExperienceItem]
    education: list[EducationItem]
    overall_score: int
    strengths: list[str]
    weaknesses: list[str]
    improvement_suggestions: list[str]
    ats_friendly: bool
    ats_tips: list[str]

class AnalyzeResponse(BaseModel):
    success: bool
    filename: str
    analysis: Optional[ResumeAnalysis] = None
    improved_resume: Optional[ResumeDraft] = None
    error: Optional[str] = None
