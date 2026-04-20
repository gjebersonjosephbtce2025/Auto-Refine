from pydantic import BaseModel
from typing import Optional, List

class SearchRequest(BaseModel):
    query: str
    generate_video: bool = False
    ai_engine_url: Optional[str] = None  # Override from frontend (ngrok URL)

class QuizQuestion(BaseModel):
    question: str
    options: List[str]
    correct_index: int
    explanation: str

class ChartData(BaseModel):
    type: str
    mermaid_code: str
    title: str

class SearchResponse(BaseModel):
    id: str
    query: str
    refined_prompt: str
    category: str
    category_icon: str
    category_color: str
    title: str
    summary: str
    detailed_content: str
    key_points: List[str]
    learning_objectives: List[str] = []
    learning_outcomes: List[str] = []
    chart: ChartData
    quiz: List[QuizQuestion]
    video_url: Optional[str] = None
    video_status: Optional[str] = None
    created_at: str

class VideoRequest(BaseModel):
    session_id: str
    script: str
    title: str
    key_points: List[str]
    category: str
    ai_engine_url: Optional[str] = None  # ngrok URL (changes every session)

class VideoStatusResponse(BaseModel):
    session_id: str
    status: str
    video_url: Optional[str] = None
    progress: Optional[int] = None
    message: Optional[str] = None

class HistoryItem(BaseModel):
    id: str
    query: str
    category: str
    category_icon: str
    title: str
    created_at: str

class EngineStatusResponse(BaseModel):
    connected: bool
    url: str
    message: str
    model_info: Optional[str] = None
