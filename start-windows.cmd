@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo GolfFX requires Node.js 22 or newer.
  pause
  exit /b 1
)
set "HOST=127.0.0.1"
set "PORT=3000"
echo Open http://127.0.0.1:3000 in Edge or Chrome. Keep this window open.
node server.mjs
if errorlevel 1 pause
