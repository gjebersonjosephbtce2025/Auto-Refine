# Auto Refine — Complete Setup Guide

## 🚀 Quick Start (3 Steps)

### Step 1: Get a Free Gemini API Key
1. Go to → https://aistudio.google.com/app/apikey
2. Click **"Create API Key"**
3. Copy your key

---

### Step 2: Start the Backend

```bash
cd backend
# Windows:
start.bat

# Or manually:
pip install -r requirements.txt
copy .env.example .env   # then edit .env and add your Gemini API key
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

> The API will be live at **http://localhost:8000**

---

### Step 3: Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

> Open **http://localhost:3000** in your browser

---

## 🎬 Video Generation Setup (Optional — Phase 3)

1. **Create a free ngrok account** → https://ngrok.com/
2. Copy your **Auth Token** from the ngrok dashboard
3. **Upload the notebook** to Kaggle:
   - Go to kaggle.com/code → New Notebook
   - Upload `notebooks/kaggle_video_generator.ipynb`
   - Set Runtime: **GPU T4 x2**
4. In the notebook, set:
   ```python
   NGROK_AUTH_TOKEN = 'your_token_here'
   ```
5. Click **Run All**
6. Copy the ngrok URL printed in the last cell
7. In Auto Refine, click **Generate Video** and paste the URL

---

## 📁 Project Structure

```
auto-refine/
├── backend/               ← FastAPI Python server
│   ├── main.py            ← API entrypoint (port 8000)
│   ├── prompt_engine/     ← Category detection + prompt expansion
│   ├── generators/        ← Content (Gemini/Ollama), video client
│   ├── models/            ← Pydantic schemas
│   ├── database/          ← SQLite session storage
│   ├── .env.example       ← Config template
│   ├── requirements.txt
│   └── start.bat          ← Windows quick-start
│
├── frontend/              ← Next.js web app (port 3000)
│   ├── app/
│   │   ├── page.tsx       ← Home / search page
│   │   ├── result/[id]/   ← Result page (tabs: overview, content, chart, video, quiz)
│   │   └── history/       ← Search history
│   └── components/
│       ├── ChartViewer.tsx   ← Mermaid.js renderer
│       ├── QuizModal.tsx     ← Interactive quiz
│       └── VideoPlayer.tsx   ← Video generation + playback
│
└── notebooks/
    └── kaggle_video_generator.ipynb  ← Kaggle GPU video pipeline
```

---

## ⚙️ Configuration (.env)

| Variable | Description | Required? |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini API key | ✅ Yes (for best quality) |
| `OLLAMA_URL` | Local Ollama URL | Optional (fallback LLM) |
| `OLLAMA_MODEL` | Ollama model name | Optional |
| `VIDEO_API_URL` | Default Kaggle ngrok URL | Optional |

---

## 🔧 Supported Categories

| Category | Icon | Output |
|---|---|---|
| Travel | ✈️ | Itinerary flowchart |
| Science | 🔬 | Process diagram |
| History | 📜 | Timeline |
| Technology | 💻 | Architecture diagram |
| Health | 🏥 | Step-by-step diagram |
| Finance | 💰 | Comparison chart |
| Education | 🎓 | Mind map |
| General | 💡 | Flowchart |

---

## 📋 API Reference

| Endpoint | Method | Description |
|---|---|---|
| `/api/search` | POST | Main: refine query + generate content |
| `/api/session/{id}` | GET | Get a previous session |
| `/api/generate-video` | POST | Trigger video generation |
| `/api/video-status/{id}` | GET | Poll video generation status |
| `/api/history` | GET | Get recent search history |
| `/docs` | GET | Swagger UI |
