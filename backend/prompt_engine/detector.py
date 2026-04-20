from prompt_engine.templates import CATEGORIES

def detect_category(query: str) -> str:
    """Detect the category of a user query using keyword matching."""
    query_lower = query.lower()
    scores = {}
    
    for category, config in CATEGORIES.items():
        if category == "general":
            continue
        score = sum(1 for kw in config["keywords"] if kw in query_lower)
        if score > 0:
            scores[category] = score
    
    if not scores:
        return "general"
    
    return max(scores, key=scores.get)

def get_category_config(category: str) -> dict:
    return CATEGORIES.get(category, CATEGORIES["general"])
