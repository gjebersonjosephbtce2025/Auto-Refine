from prompt_engine.templates import PROMPT_TEMPLATES

def lengthen_prompt(query: str, category: str) -> str:
    """Expand a short user query into a rich, structured prompt."""
    template = PROMPT_TEMPLATES.get(category, PROMPT_TEMPLATES["general"])
    return template.format(query=query)

def build_video_script_prompt(content: dict, category: str) -> str:
    """Build a prompt to generate a 90-second video narration script."""
    summary = content.get("summary", "")
    key_points = content.get("key_points", [])
    points_text = "\n".join(f"- {p}" for p in key_points[:5])

    return f"""Create a compelling 90-second video narration script about: "{content.get('title', '')}"

Summary: {summary}

Key Points:
{points_text}

Rules:
- Exactly 200-220 words (matches 90 seconds at normal speaking pace)
- Engaging, clear, educational tone
- Start with a hook sentence
- Cover 4-5 key points
- End with a memorable conclusion
- Do NOT include stage directions or [PAUSE] markers
- Plain text only, no markdown

Return ONLY the narration script text."""
