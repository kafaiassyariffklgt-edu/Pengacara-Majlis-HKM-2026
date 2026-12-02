@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js tidak dijumpai. Pasang dari https://nodejs.org/
  pause
  exit /b 1
)

echo [1/3] Menjana data/skrip.js...
node bina-data.mjs
if errorlevel 1 (pause & exit /b 1)

echo [2/3] Menjana PDF A4 siap sedia...
node bina-pdf.mjs
if errorlevel 1 (pause & exit /b 1)

echo [3/3] Menggabungkan menjadi Skrip-Pengacara.html...
node bina-satu-fail.mjs
if errorlevel 1 (pause & exit /b 1)

echo.
echo Selesai. Fail majlis: Skrip-Pengacara.html
pause
