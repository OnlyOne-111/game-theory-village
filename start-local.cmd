@echo off
setlocal
cd /d "%~dp0"
echo Open http://127.0.0.1:8080/ in your browser after the server starts.
where node >nul 2>nul
if not errorlevel 1 goto node
where py >nul 2>nul
if not errorlevel 1 goto py
where python >nul 2>nul
if not errorlevel 1 goto python
echo Install Node.js 18+ or Python 3, then run this file again.
goto end
:node
set PORT=8080
node scripts\serve.mjs
goto end
:py
py -3 -m http.server 8080 --bind 127.0.0.1 --directory dist
goto end
:python
python -m http.server 8080 --bind 127.0.0.1 --directory dist
:end
pause
