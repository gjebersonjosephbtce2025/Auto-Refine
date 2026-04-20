import os
import httpx
from database.session import update_video_status
from prompt_engine.lengthener import build_video_script_prompt

AI_ENGINE_URL = os.getenv("AI_ENGINE_URL", "").rstrip("/")

def get_ai_url(override_url: str = None) -> str:
    return str(override_url or AI_ENGINE_URL).strip().rstrip("/")

async def request_video_generation(
    session_id: str,
    content: dict,
    category: str,
    ai_url: str = None
):
    """
    Send video generation request to the Kaggle/Colab AI engine.
    The same notebook that generates text also generates video.
    Runs as a background task.
    """
    url = get_ai_url(ai_url)

    if not url:
        await update_video_status(session_id, "failed")
        return

    try:
        await update_video_status(session_id, "generating")

        script_prompt = build_video_script_prompt(content, category)

        payload = {
            "session_id": session_id,
            "script_prompt": script_prompt,
            "title": content.get("title", ""),
            "key_points": content.get("key_points", [])[:5],
            "category": category,
            "summary": content.get("summary", "")
        }

        async with httpx.AsyncClient(timeout=180.0) as client:
            response = await client.post(
                f"{url}/generate-video",
                json=payload
            )

            if response.status_code == 200:
                data = response.json()
                if data.get("status") in ["generating", "already_generating"]:
                    import asyncio
                    while True:
                        await asyncio.sleep(3)
                        status_data = await get_video_status_from_engine(session_id, ai_url)
                        status = status_data.get("status")
                        if status == "ready":
                            await update_video_status(session_id, "ready", status_data.get("video_url"))
                            break
                        elif status == "failed":
                            await update_video_status(session_id, "failed")
                            break
                elif data.get("video_url"):
                    await update_video_status(session_id, "ready", data.get("video_url"))
                else:
                    await update_video_status(session_id, "failed")
            else:
                print(f"[Video Error] Status {response.status_code}: {response.text[:200]}")
                await update_video_status(session_id, "failed")

    except httpx.TimeoutException:
        print(f"[Video Timeout] Session {session_id}")
        await update_video_status(session_id, "failed")
    except Exception as e:
        print(f"[Video Error] {e}")
        await update_video_status(session_id, "failed")


async def get_video_status_from_engine(session_id: str, ai_url: str = None) -> dict:
    """Poll the AI engine for video generation status."""
    url = get_ai_url(ai_url)
    if not url:
        return {"status": "unavailable"}

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(f"{url}/video-status/{session_id}")
            return response.json()
    except Exception:
        return {"status": "unknown"}
