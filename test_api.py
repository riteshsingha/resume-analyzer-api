# test_openai.py
import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

try:
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": "Say hello"}],
        max_tokens=10
    )
    print("✅ Success:", response.choices[0].message.content)
except Exception as e:
    print("❌ Error Type:", type(e).__name__)
    print("❌ Error Message:", str(e))