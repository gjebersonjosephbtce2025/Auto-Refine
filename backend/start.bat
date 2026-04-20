@echo off
echo.
echo ========================================
echo   Auto Refine — Start Backend
echo ========================================
echo.

cd /d "%~dp0"

REM Check if venv exists
if not exist venv (
    echo [Setup] Creating Python 3.11 virtual environment...
    py -3.11 -m venv venv
    if errorlevel 1 (
        echo [ERROR] Could not create venv with Python 3.11.
        echo         Run: py install 3.11
        pause
        exit /b 1
    )
    echo [Setup] Installing dependencies...
    .\venv\Scripts\pip install -r requirements.txt
)

REM Create .env if missing
if not exist .env (
    copy .env.example .env
    echo [Setup] Created .env file. You can add your AI engine URL here.
)

echo.
echo  Starting Auto Refine Backend...
echo  API:  http://localhost:8000
echo  Docs: http://localhost:8000/docs
echo.
echo  Press CTRL+C to stop.
echo.

.\venv\Scripts\uvicorn main:app --host 0.0.0.0 --port 8000 --reload
