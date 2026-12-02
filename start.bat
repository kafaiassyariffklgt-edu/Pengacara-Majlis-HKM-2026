@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js tidak dijumpai. Pasang dari https://nodejs.org/
  pause
  exit /b 1
)

if not exist "data\skrip.js" (
  echo Membina data/skrip.js...
  node bina-data.mjs
  if errorlevel 1 (pause & exit /b 1)
)

if not exist "Skrip-Pengacara.html" (
  echo Membina Skrip-Pengacara.html...
  node bina-satu-fail.mjs
  if errorlevel 1 (pause & exit /b 1)
)

start "" http://localhost:5173
node serve.mjs
if errorlevel 1 pause
