@echo off
echo Starting Audio Annotator...

:: Start FastAPI backend
start "Backend" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000"

:: Wait a moment for backend to start
timeout /t 3 /nobreak >nul

:: Start Next.js frontend
start "Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo Both servers are starting...
echo   Backend:  http://localhost:8000
echo   Frontend: http://localhost:3000
echo.
echo Open http://localhost:3000 in your browser.
pause
