import json
import os
from openai import OpenAI
from dotenv import load_dotenv

from app.prompts.resume_prompt import SYSTEM_PROMPT, build_analysis_prompt
from app.models.schemas import ResumeAnalysis

load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

def analyze_resume(resume_text: str) -> ResumeAnalysis:
    """Send resume text to GPT-4o-mini and return structured analysis."""

    max_chars = 15000
    if len(resume_text) > max_chars:
        resume_text = resume_text[:max_chars] + "\n\n[....truncated for length.....]"

    user_prompt = build_analysis_prompt(resume_text)

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.3,
            max_tokens=3000,
            response_format={"type": "json_object"}
        )

        raw_content = response.choices[0].message.content

        parsed = json.loads(raw_content)
        analysis = ResumeAnalysis(**parsed)

        return analysis
    
    except json.JSONDecodeError as e:
        raise ValueError(f"LLM returned invalid JSON: {str(e)}\nRaw: {raw_content[:500]}")
    except Exception as e:
        raise ValueError(f"LLM analysis failed: {str(e)}")