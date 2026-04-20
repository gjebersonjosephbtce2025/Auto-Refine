import os
import json
import re
import httpx
from dotenv import load_dotenv
from prompt_engine.lengthener import lengthen_prompt
from prompt_engine.templates import CATEGORIES

load_dotenv()

AI_ENGINE_URL = os.getenv("AI_ENGINE_URL", "").rstrip("/")

def get_ai_url(override_url: str = None) -> str:
    """Return the active AI engine URL (override or from env)."""
    return str(override_url or AI_ENGINE_URL).strip().rstrip("/")

def parse_json_response(text: str) -> dict:
    """Extract and parse JSON from LLM response."""
    text = re.sub(r"```(?:json)?\n?", "", text).strip().rstrip("`").strip()
    start = text.find("{")
    end = text.rfind("}") + 1
    if start != -1 and end > start:
        text = text[start:end]
    return json.loads(text)

def build_fallback_mermaid(category: str, query: str) -> str:
    """Fallback Mermaid chart if LLM fails to produce one."""
    q = query.title()[:30]
    if category == "travel":
        return f"""flowchart TD
    A[🔍 Research {q}] --> B[📋 Plan Itinerary]
    B --> C[✈️ Bookings & Visa]
    D[🏨 Accommodation] --> E[📦 Pack Essentials]
    C --> D
    E --> F[🌍 Explore {q}]"""
    elif category == "science":
        return f"""flowchart TD
    A[🧪 Observe {q}] --> B[🧐 Form Hypothesis]
    B --> C[⚗️ Experimentation]
    C --> D[📊 Data Analysis]
    D --> E[💡 Conclusion]
    E --> F[📝 Report Findings]"""
    elif category == "history":
        return f"""timeline
    title Timeline of {q}
    section Phase 1
        Origin : Historical context
        Growth : Major developments
    section Phase 2
        Peak : Significant events
        Legacy : Modern impact"""
    elif category == "technology":
        return f"""flowchart TD
    A[💻 {q} Core] --> B[⚙️ Architecture]
    B --> C[🛠️ Implementation]
    C --> D[🚀 Deployment]
    D --> E[🔄 Maintenance]"""
    else:
        return f"""flowchart TD
    A[📌 {q}] --> B[🔍 Key Concepts]
    B --> C[📊 Analysis]
    C --> D[💡 Insights]
    D --> E[✅ Conclusion]"""

CONTENT_SCHEMA = """
You MUST return a valid JSON object with EXACTLY this structure. No extra text, no markdown wrapper:
{
  "title": "Full descriptive title of the topic",
  "summary": "2-3 sentence overview paragraph",
  "detailed_content": "Expert-level explanation using markdown (## headers, **bold**, bullet points). Aim for 400-500 words of high-quality information. Divide into 4-5 detailed sections.",
  "key_points": ["6-8 concise key points as strings"],
  "chart": {
    "title": "Topic Process Map",
    "mermaid_code": "Valid Mermaid.js flowchart TD diagram. Use 5-8 nodes explaining the core process of the topic."
  },
  "quiz": [
    {
      "question": "Deep conceptual question?",
      "options": ["A", "B", "C", "D"],
      "correct_index": 0,
      "explanation": "Detailed explanation"
    }
  ],
  "learning_objectives": ["Specific Objective 1", "Specific Objective 2", "Specific Objective 3"],
  "learning_outcomes": ["Specific Outcome 1", "Specific Outcome 2", "Specific Outcome 3"]
}
RULES:
- quiz must have EXACTLY 5 questions
- detailed_content must be professional and academic
- mermaid_code must be valid Mermaid syntax
- Return ONLY the raw JSON object.
"""

async def generate_content(query: str, category: str, ai_url: str = None) -> dict:
    """
    Generate full content by calling the Kaggle/Colab AI engine.
    Falls back gracefully if the engine is unavailable.
    """
    url = get_ai_url(ai_url)

    if not url:
        raise RuntimeError(
            "No AI engine URL configured. Please start your Kaggle/Colab notebook "
            "and paste the ngrok URL into the settings."
        )

    refined_prompt = lengthen_prompt(query, category)
    # Strengthen the prompt to enforce JSON and high quality
    full_prompt = (
        f"Generate a comprehensive, expert-level report on '{query}' categorized as '{category}'.\n"
        f"Context: {refined_prompt}\n\n"
        f"{CONTENT_SCHEMA}\n\n"
        f"Crucial: The detailed_content must be very long and informative. The quiz must have 5 questions."
    )

    try:
        async with httpx.AsyncClient(timeout=150.0) as client:
            response = await client.post(
                f"{url}/generate-text",
                json={
                    "prompt": full_prompt,
                    "max_tokens": 2048,
                    "temperature": 0.4, # Lower temperature for better JSON
                    "task": "content_generation",
                    "query": query,
                    "category": category
                }
            )
            response.raise_for_status()
            data = response.json()
            raw_text = data.get("text") or data.get("response") or data.get("output") or ""
    except httpx.ConnectError:
        raise RuntimeError(
            "Cannot connect to AI engine. Make sure your Kaggle/Colab notebook is running "
            "and the ngrok URL is correct."
        )
    except httpx.TimeoutException:
        raise RuntimeError("AI engine timed out (over 2.5 min). Try a smaller model like qwen-1.5b or phi-3.5.")
    except Exception as e:
        raise RuntimeError(f"AI engine error: {str(e)}")

    # Parse the JSON response from the LLM
    try:
        content = parse_json_response(raw_text)
    except (json.JSONDecodeError, ValueError) as e:
        print(f"[JSON Parse Error] {e}\nRaw (first 600 chars): {raw_text[:600]}")
        # Structured fallback with more descriptive content
        content = {
            "title": f"The Essence of {query.title()}",
            "summary": f"{query.title()} is a multifaceted subject involving core principles of {category}. This report explores its fundamental mechanics, historical evolution, and modern applications.",
            "detailed_content": (
                f"## Understanding {query.title()}\n\n"
                f"{query.title()} represents a critical area of study within the field of {category}. It encompasses a wide range of theoretical and practical concepts that have shaped our understanding of the world.\n\n"
                f"### Core Principles\n\nAt its heart, {query} is governed by several fundamental laws and processes. These include the primary interactions between its components and the external factors that influence its behavior. Researchers and practitioners focus on optimizing these interactions to achieve better outcomes.\n\n"
                f"### Historical Evolution\n\nThe development of {query} can be traced back to early discoveries that laid the groundwork for modern interpretations. Over time, significant breakthroughs in technology and methodology have allowed us to delve deeper into its complexities, revealing layers of information previously inaccessible.\n\n"
                f"### Practical Applications\n\nToday, {query} is applied across various industries, from scientific research to industrial production. Its impact is felt in daily life, providing solutions to complex problems and driving innovation in fields such as engineering, medicine, and social sciences."
            ),
            "key_points": [
                f"Fundamental understanding of {query} and its role in {category}.",
                f"Analysis of the primary mechanisms that drive {query}.",
                f"Exploration of the historical milestones in the field.",
                f"Practical implementation of {query} in modern contexts.",
                f"Future trends and potential advancements related to {query}.",
                f"Ethical and societal implications of {query} development."
            ],
            "chart": {
                "title": f"{query.title()} Structural Overview",
                "mermaid_code": build_fallback_mermaid(category, query)
            },
            "quiz": [
                {
                    "question": f"What is the primary objective when studying {query}?",
                    "options": ["To understand its core mechanics", "To ignore its historical context", "To simplify it too much", "To avoid practical application"],
                    "correct_index": 0,
                    "explanation": f"The main goal of studying {query} is to gain a deep understanding of how it functions at a fundamental level."
                },
                {
                    "question": f"Which field is {query} most closely associated with?",
                    "options": [category.capitalize(), "Unrelated fields", "Abstract theory only", "None of the above"],
                    "correct_index": 0,
                    "explanation": f"{query} is a key component of {category}."
                }
            ],
            "learning_objectives": [
                f"Define the core concepts and scope of {query}",
                f"Trace the historical development of {query} principles",
                f"Analyze the relationship between {query} and {category}"
            ],
            "learning_outcomes": [
                f"Explain the primary functions of {query} systems",
                f"Critically evaluate the impact of {query} on modern society",
                f"Design basic models incorporating {query} fundamentals"
            ]
        }

    # Validate and fix chart
    chart = content.get("chart", {})
    mermaid = chart.get("mermaid_code", "")
    if not mermaid or len(mermaid) < 30:
        chart["mermaid_code"] = build_fallback_mermaid(category, query)
        chart["title"] = f"{query.title()} Overview"
        content["chart"] = chart

    content["refined_prompt"] = refined_prompt
    return content
