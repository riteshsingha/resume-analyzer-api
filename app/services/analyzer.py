import json
import os
from openai import OpenAI
from dotenv import load_dotenv

from app.prompts.resume_prompt import SYSTEM_PROMPT, build_analysis_prompt
from app.models.schemas import ResumeAnalysis, ResumeDraft

load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

SUPPORTED_MODELS = (
    "gpt-4o-mini",
    "gpt-4.1-mini",
    "gpt-5-mini",
    "gpt-5.4-mini",
    "gpt-5.4",
    "gpt-5.4-nano",
)


def analyze_resume(resume_text: str, model: str = "gpt-4o-mini") -> tuple[ResumeAnalysis, ResumeDraft]:
    """Send resume text to selected GPT model and return structured analysis."""

    max_chars = 15000
    if len(resume_text) > max_chars:
        resume_text = resume_text[:max_chars] + "\n\n[....truncated for length.....]"

    user_prompt = build_analysis_prompt(resume_text)

    if model not in SUPPORTED_MODELS:
        raise ValueError(f"Unsupported model '{model}'.")

    try:
        response = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ],
            max_completion_tokens=5000,
            response_format={"type": "json_object"}
        )

        raw_content = response.choices[0].message.content

        parsed = json.loads(raw_content)
        draft_data = parsed.pop("improved_resume")
        analysis = ResumeAnalysis(**parsed)
        improved_resume = ResumeDraft(**draft_data)

        return analysis, improved_resume
    
    except json.JSONDecodeError as e:
        raise ValueError(f"LLM returned invalid JSON: {str(e)}\nRaw: {raw_content[:500]}")
    except Exception as e:
        raise ValueError(f"LLM analysis failed: {str(e)}")
