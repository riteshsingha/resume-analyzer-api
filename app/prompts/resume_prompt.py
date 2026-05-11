SYSTEM_PROMPT = """You are an expert resume analyst and career coach with 15+ years of experience
in HR and technical recruitment. You analyze resumes with precision and provide actionable,
constructive feedback.

You must respond ONLY with valid JSON
 - no markdown, no code fences, no explanations outside the JSON.
"""

def build_analysis_prompt(resume_text: str) -> str:
    return f"""Analyze the following resume throroughly and return a JSON object with EXACTLY
     this structure:

     {{
        "personal_info": {{
            "name": "full name or null",
            "email": "email or null",
            "phone": "phone or null",
            "location": "City/location or null",
            "linkedin": "linkedin url or null",
        }},
        "summary": "A 2-3 sentences professional summary of the candidate based on the resume",
        "skills": ["skil1","skill2", ....],
        "experience": [
            {{
                "company": "Company Name",
                "role": "job title",
                "duration": "Start - End/Present"
                "highlights": ["bullet point 1", "bullet point 2"]   // must be an array of strings, never a plain string
            }}
        ],
        "education: [
            {{
                "institution": "University/College Name",
                "degree": "Degree or Major",
                "year": "Graduation Year or null",
                "gpa": "GPA if mentioned or null"
            }}
        ],
        "overall_score": 75,
        "strengths": ["strength1", "strength2", ...],
        "weaknesses": ["weakness1", "weakness2", ...],
        "improvement_suggestions": [
            "Specific, actionable suggestion 1",
            "Specific, actionable suggestion 2"
        ],
        "ats_friendly": True,
        "ats_tips": ["tip1", "tip2"]
     }}

   
SCORING CRITERIA (overall_score out of 100):
- Clarity & formatting: 20 points
- Relevant skills listed: 20 points  
- Quantified achievements in experience: 20 points
- Education details: 10 points
- ATS compatibility: 15 points
- Overall completeness: 15 points

RULES:
1. Be specific in suggestions — avoid generic advice like "add more details".
2. If a section is missing from the resume, still include the key but note it's missing.
3. Strengths and weaknesses should each have 3-5 items.
4. Improvement suggestions should have 3-7 actionable items.
5. Return ONLY the JSON object, nothing else.

--- RESUME START ---
{resume_text}
--- RESUME END ---  
"""