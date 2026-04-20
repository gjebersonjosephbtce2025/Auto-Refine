import aiosqlite
import json
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "..", "autorefine.db")

async def init_db():
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                query TEXT NOT NULL,
                category TEXT NOT NULL,
                category_icon TEXT,
                title TEXT,
                summary TEXT,
                detailed_content TEXT,
                key_points TEXT,
                chart_type TEXT,
                chart_mermaid TEXT,
                chart_title TEXT,
                quiz TEXT,
                video_url TEXT,
                video_status TEXT DEFAULT 'none',
                refined_prompt TEXT,
                created_at TEXT NOT NULL
            )
        """)
        await db.commit()

async def save_session(session_id: str, data: dict):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("""
            INSERT OR REPLACE INTO sessions 
            (id, query, category, category_icon, title, summary, detailed_content,
             key_points, chart_type, chart_mermaid, chart_title, quiz, 
             video_url, video_status, refined_prompt, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            session_id,
            data.get("query"),
            data.get("category"),
            data.get("category_icon"),
            data.get("title"),
            data.get("summary"),
            data.get("detailed_content"),
            json.dumps(data.get("key_points", [])),
            data.get("chart_type"),
            data.get("chart_mermaid"),
            data.get("chart_title"),
            json.dumps(data.get("quiz", [])),
            data.get("video_url"),
            data.get("video_status", "none"),
            data.get("refined_prompt"),
            data.get("created_at")
        ))
        await db.commit()

async def get_session(session_id: str) -> dict | None:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)) as cursor:
            row = await cursor.fetchone()
            if row:
                d = dict(row)
                d["key_points"] = json.loads(d.get("key_points") or "[]")
                d["quiz"] = json.loads(d.get("quiz") or "[]")
                return d
    return None

async def get_history(limit: int = 20) -> list:
    async with aiosqlite.connect(DB_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute(
            "SELECT id, query, category, category_icon, title, created_at FROM sessions ORDER BY created_at DESC LIMIT ?",
            (limit,)
        ) as cursor:
            rows = await cursor.fetchall()
            return [dict(r) for r in rows]

async def update_video_status(session_id: str, status: str, video_url: str = None):
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute(
            "UPDATE sessions SET video_status = ?, video_url = ? WHERE id = ?",
            (status, video_url, session_id)
        )
        await db.commit()
