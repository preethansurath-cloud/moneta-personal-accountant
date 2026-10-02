@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 22.13 or newer, then run this file again.
  pause
  exit /b 1
)
node server.js
if errorlevel 1 (
  echo Moneta could not start. Read the error above. If port 3000 is already in use, refresh http://localhost:3000 instead.
  pause
)
