SYSTEM_PROMPT = """You are an expert resume analyst and career coach with 15+ years of experience
in HR and technical recruitment. You analyze resumes with precision and provide actionable,
constructive feedback.

You must respond ONLY with valid JSON
 - no markdown, no code fences, no explanations outside the JSON.
"""

def build_analysis_prompt(resume_text: str) -> str:
    return f"""Analyze the resume and return only one valid JSON object with these keys and types:
{{
  "personal_info": {{"name": "string or null", "email": "string or null", "phone": "string or null", "location": "string or null", "linkedin": "string or null"}},
  "summary": "2-3 sentence current-resume summary",
  "skills": ["skill"],
  "experience": [{{"company": "string", "role": "string", "duration": "string", "highlights": ["string"]}}],
  "education": [{{"institution": "string", "degree": "string", "year": "string or null", "gpa": "string or null"}}],
  "overall_score": 75,
  "strengths": ["specific strength"],
  "weaknesses": ["specific gap"],
  "improvement_suggestions": ["specific actionable recommendation"],
  "ats_friendly": true,
  "ats_tips": ["practical ATS tip"],
  "improved_resume": {{
    "personal_info": {{"name": "string or null", "email": "string or null", "phone": "string or null", "location": "string or null", "linkedin": "string or null"}},
    "summary": "rewritten professional summary",
    "experience": [{{"company": "string", "role": "string", "duration": "string", "highlights": ["rewritten achievement"]}}],
    "certifications": ["certification from source"],
    "achievements": ["award or recognition from source"],
    "skills": ["relevant skill from source"],
    "education": [{{"institution": "string", "degree": "string", "year": "string or null", "gpa": "string or null"}}]
  }}
}}

Scoring criteria (100 points): clarity and formatting 20; relevant skills 20; quantified achievements 20; education 10; ATS compatibility 15; completeness 15.

Rules:
- Be specific. Include 3-5 strengths, 3-5 weaknesses, and 3-7 actionable suggestions.
- Use empty arrays for sections that are not present in the source. Keep missing facts null or empty; do not guess.
- Rewrite the resume to apply the suggestions, using concise, achievement-focused language and standard ATS section names.
- Preserve facts and original chronology. Never invent employers, dates, credentials, skills, links, metrics, or accomplishments. Improve phrasing only without changing meaning.
- The improved resume order is contact information, professional summary, experience, certifications, achievements, skills, education. Return its complete content, not commentary.
- `highlights`, `certifications`, `achievements`, and `skills` must always be arrays of strings.
- Return valid JSON only. No markdown or surrounding text.

RESUME START
{resume_text}
RESUME END"""
