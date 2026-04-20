import uuid
from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import httpx

from models.schemas import (
    SearchRequest, SearchResponse, VideoRequest,
    VideoStatusResponse, ChartData, QuizQuestion, EngineStatusResponse
)
from prompt_engine.detector import detect_category, get_category_config
from generators.content import generate_content, get_ai_url
from generators.video_client import request_video_generation
from database.session import init_db, save_session, get_session, get_history, update_video_status

import os
from dotenv import load_dotenv
load_dotenv()

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield

app = FastAPI(
    title="Auto Refine API",
    description="AI prompt enhancement via local model on Kaggle/Colab",
    version="2.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Auto Refine API v2 — Local AI Engine", "version": "2.0.0"}

@app.get("/health")
async def health():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

@app.get("/api/engine-status", response_model=EngineStatusResponse)
async def engine_status(url: str = ""):
    """Check if the Kaggle/Colab AI engine is reachable."""
    ai_url = get_ai_url(url or None)
    if not ai_url:
        return EngineStatusResponse(
            connected=False,
            url="",
            message="No AI engine URL set. Paste your ngrok URL to connect."
        )
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(f"{ai_url}/health")
            data = resp.json()
            return EngineStatusResponse(
                connected=True,
                url=ai_url,
                message="AI engine connected ✅",
                model_info=data.get("model", data.get("model_info", "Local LLM"))
            )
    except Exception as e:
        return EngineStatusResponse(
            connected=False,
            url=ai_url,
            message=f"Cannot reach engine: {str(e)[:80]}"
        )

@app.post("/api/search", response_model=SearchResponse)
async def search(request: SearchRequest, background_tasks: BackgroundTasks):
    """Main endpoint: detect category → refine prompt → call local LLM → return structured content."""
    if not request.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    category = detect_category(request.query)
    config = get_category_config(category)

    try:
        content = await generate_content(request.query, category, request.ai_engine_url)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Content generation failed: {str(e)}")

    session_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    chart_data = content.get("chart", {})
    quiz_raw = content.get("quiz", [])

    quiz = []
    for q in quiz_raw[:5]:
        try:
            quiz.append(QuizQuestion(
                question=q.get("question", ""),
                options=q.get("options", []),
                correct_index=int(q.get("correct_index", 0)),
                explanation=q.get("explanation", "")
            ))
        except Exception:
            continue

    response = SearchResponse(
        id=session_id,
        query=request.query,
        refined_prompt=content.get("refined_prompt", ""),
        category=category,
        category_icon=config["icon"],
        category_color=config["color"],
        title=content.get("title", request.query.title()),
        summary=content.get("summary", ""),
        detailed_content=content.get("detailed_content", ""),
        key_points=content.get("key_points", []),
        chart=ChartData(
            type=chart_data.get("type", config["chart_type"]),
            mermaid_code=chart_data.get("mermaid_code", ""),
            title=chart_data.get("title", config["chart_label"])
        ),
        quiz=quiz,
        video_url=None,
        video_status="none",
        created_at=now
    )

    await save_session(session_id, {
        "query": request.query,
        "category": category,
        "category_icon": config["icon"],
        "title": content.get("title", request.query.title()),
        "summary": content.get("summary", ""),
        "detailed_content": content.get("detailed_content", ""),
        "key_points": content.get("key_points", []),
        "chart_type": chart_data.get("type", config["chart_type"]),
        "chart_mermaid": chart_data.get("mermaid_code", ""),
        "chart_title": chart_data.get("title", config["chart_label"]),
        "quiz": [q.dict() for q in quiz],
        "refined_prompt": content.get("refined_prompt", ""),
        "video_status": "none",
        "created_at": now
    })

    if request.generate_video:
        response.video_status = "generating"
        background_tasks.add_task(
            request_video_generation,
            session_id, content, category, request.ai_engine_url
        )

    return response

@app.get("/api/session/{session_id}", response_model=SearchResponse)
async def get_session_endpoint(session_id: str):
    session = await get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    config = get_category_config(session["category"])
    return SearchResponse(
        id=session["id"],
        query=session["query"],
        refined_prompt=session.get("refined_prompt", ""),
        category=session["category"],
        category_icon=session.get("category_icon", config["icon"]),
        category_color=config["color"],
        title=session.get("title", ""),
        summary=session.get("summary", ""),
        detailed_content=session.get("detailed_content", ""),
        key_points=session.get("key_points", []),
        chart=ChartData(
            type=session.get("chart_type", "flowchart"),
            mermaid_code=session.get("chart_mermaid", ""),
            title=session.get("chart_title", "")
        ),
        quiz=[QuizQuestion(**q) for q in session.get("quiz", [])],
        video_url=session.get("video_url"),
        video_status=session.get("video_status", "none"),
        created_at=session["created_at"]
    )

@app.post("/api/generate-video")
async def generate_video(request: VideoRequest, background_tasks: BackgroundTasks):
    session = await get_session(request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    await update_video_status(request.session_id, "generating")

    content = {
        "title": session.get("title", ""),
        "summary": session.get("summary", ""),
        "key_points": session.get("key_points", []),
        "detailed_content": session.get("detailed_content", ""),
    }

    background_tasks.add_task(
        request_video_generation,
        request.session_id, content, session["category"],
        request.ai_engine_url
    )

    return {"status": "generating", "session_id": request.session_id}

@app.get("/api/video-status/{session_id}", response_model=VideoStatusResponse)
async def video_status(session_id: str):
    session = await get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    return VideoStatusResponse(
        session_id=session_id,
        status=session.get("video_status", "none"),
        video_url=session.get("video_url"),
        message="Video is being generated" if session.get("video_status") == "generating" else None
    )

@app.get("/api/suggest-prompts")
async def suggest_prompts(q: str = ""):
    """Return 3 smart prompt suggestions based on partial user input."""
    q = q.strip()
    if not q or len(q) < 2:
        return {"suggestions": []}

    category = detect_category(q)
    config = get_category_config(category)

    # Build 3 varied, enriched suggestions from the raw input
    base = q.rstrip("?").strip()
    cap = base.capitalize()

    angle_map = {
        "science": [
            f"Provide a comprehensive and highly detailed explanation of {base}. Include a discussion of its core scientific principles, historical context, and major real-world applications. Elaborate on the most significant experiments or discoveries that have shaped our understanding. Ensure the tone is professional, academic, yet accessible, and conclude with insights into future trends and potential advancements in this field.",
            f"Analyze the underlying mechanisms and theoretical foundations of {base}. Detail how it operates at a fundamental level, outlining any associated formulas, models, or empirical evidence. Structure the response to serve as an in-depth educational resource, highlighting common misconceptions, practical implications, and the role {base} plays within the broader scientific community today.",
            f"Critically examine the impact of {base} on modern technology and daily life. Discuss its evolution over time, the key scientific breakthroughs that enabled it, and the current challenges researchers face. Provide concrete examples of how {base} is applied across different industries, and evaluate its potential long-term consequences on society and the environment.",
        ],
        "history": [
            f"Deliver an exhaustive historical analysis of {base}, detailing its primary causes, major events, and profound long-term effects. Examine the geopolitical, economic, and social climates that led to its occurrence. Provide a nuanced perspective on the key figures involved and how {base} irrevocably altered the trajectory of human history, leaving a lasting legacy.",
            f"Construct a detailed chronological timeline surrounding {base}. Highlight the pivotal moments, crucial decisions, and turning points that defined this historical subject. Contextualize these events within the broader global landscape of the era, explaining how intersecting cultural and political movements influenced the outcome, and summarize the consensus among modern historians.",
            f"Explore the multifaceted consequences of {base} on contemporary society and global development. Investigate how the initial events triggered secondary historical shifts, reshaping borders, economies, and cultural norms. Offer an in-depth review of primary sources or historical interpretations, demonstrating a deep understanding of why {base} remains a critical subject of study today.",
        ],
        "technology": [
            f"Produce a deep technical breakdown explaining exactly how {base} works. Detail the underlying architecture, essential algorithms, and hardware or software components involved. Compare its efficiency and capabilities against alternative technologies. The explanation should be highly professional and structured to educate an advanced audience on the internal mechanics of {base}.",
            f"Investigate the latest advancements, current state-of-the-art developments, and the future trajectory of {base}. Highlight the most innovative research, recent breakthroughs, and the major tech companies or open-source communities driving its progress. Discuss the anticipated challenges, ethical considerations, and how {base} is expected to revolutionize its respective industry over the next decade.",
            f"Conduct a comprehensive comparative analysis of the leading approaches and methodologies within {base}. Objectively evaluate the pros and cons of each strategy, focusing on scalability, security, cost-efficiency, and ease of implementation. Provide industry-standard use cases where {base} excels, offering actionable insights for technology professionals looking to adopt these systems.",
        ],
        "finance": [
            f"Create an in-depth, professional guide explaining {base} to individuals seeking a robust financial education. Break down complex financial jargon into easily digestible concepts using practical, real-world examples. Cover the historical performance, market mechanics, and fundamental economic principles driving {base}, ensuring the reader gains a comprehensive understanding of how it functions in today's economy.",
            f"Perform a rigorous risk-reward analysis of {base}. Identify the primary macroeconomic and microeconomic factors that influence its volatility and potential profitability. Discuss common pitfalls, regulatory challenges, and strategic risk management techniques. This overview must serve as a highly detailed briefing for potential investors looking to understand the intricacies of {base}.",
            f"Formulate a detailed, step-by-step strategic guide on how to navigate and get started with {base}. Outline the necessary prerequisites, initial capital considerations, and best practices for long-term success. Include an analysis of current market trends, essential tools or platforms required, and expert insights into building a sustainable portfolio around {base}.",
        ],
        "health": [
            f"Synthesize the current scientific consensus and evidence-based medical research regarding {base}. Highlight key epidemiological studies, clinical trials, and physiological findings that define our understanding of this topic. Detail the biological mechanisms at play and provide a professional, objective overview of how healthcare professionals currently approach, diagnose, or utilize {base}.",
            f"Formulate a comprehensive, evidence-based strategy for naturally improving or managing {base}. Detail scientifically proven lifestyle interventions, nutritional guidelines, and preventative measures. Address common myths versus factual medical advice, and provide a structured framework that individuals can use to optimize their well-being while consulting with qualified healthcare providers.",
            f"Provide a thorough clinical overview outlining the early warning signs, risk factors, and advanced prevention strategies associated with {base}. Discuss the importance of early detection, screening protocols, and the latest therapeutic interventions available. This response should read like a detailed medical briefing, emphasizing proactive health management and long-term care solutions.",
        ],
        "travel": [
            f"Compile a comprehensive, highly detailed travel guide for {base}. Detail the most culturally significant landmarks, hidden gems, and optimal itineraries for various traveler profiles. Include an in-depth analysis of local customs, culinary highlights, transportation logistics, and practical budgeting advice to ensure a completely immersive and seamless travel experience.",
            f"Draft an extensive cultural and logistical briefing on what to know before visiting {base}. Discuss crucial safety protocols, visa requirements, seasonal weather patterns, and etiquette guidelines. Provide historical context for the region, highlighting how local traditions shape the modern visitor experience, and offer expert tips for respectful and enriching cultural engagement.",
            f"Analyze the optimal times to travel to {base}, taking into account climatic conditions, peak tourist seasons, and major local festivals. Furthermore, explore off-the-beaten-path destinations within {base} that offer authentic experiences away from typical tourist crowds. Detail the unique attractions and historical significance of these hidden gems.",
        ],
        "general": [
            f"Deliver an exhaustive, highly detailed breakdown of {base}, covering its definition, origins, and overarching significance. Structure the response into clear, comprehensive sections that explore its various facets, theoretical underpinnings, and practical applications. The goal is to provide a masterclass-level overview that leaves no aspect of {base} unexplained.",
            f"Construct a tiered educational explanation of {base}, starting with foundational concepts for beginners and progressively advancing to highly complex, expert-level analysis. Include relevant analogies to clarify early points, transitioning into dense technical or theoretical details. This ensures a complete, end-to-end understanding of {base} for learners of all levels.",
            f"Identify and elaborate on the most critical, foundational elements one must know about {base}. Discuss its core mechanisms, historical evolution, and the primary reasons it remains a topic of importance. Provide a highly professional, well-rounded summary that serves as the definitive reference guide for mastering the subject of {base}.",
        ],
    }

    suggestions = angle_map.get(category, angle_map["general"])
    return {"suggestions": suggestions[:3], "category": category, "icon": config["icon"]}


@app.get("/api/history")
async def history():
    items = await get_history(20)
    return {"history": items}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
