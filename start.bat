@echo off
title AetherMesh Studio // Dev Server
cd /d "%~dp0"

echo ===================================================
echo   AetherMesh Studio - Launch Panel
echo ===================================================
echo.

:: Check environment
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js and npm are not installed or not in your PATH!
    echo Please install Node.js from https://nodejs.org/ before launching.
    echo.
    pause
    exit /b
)

:: Auto-install dependencies if node_modules doesn't exist
if not exist node_modules (
    echo [INFO] node_modules folder is missing. Running automatic setup first...
    echo.
    call npm install
    echo.
)

echo Starting server and launching AetherMesh in your browser...
echo.
call npm run dev -- --open

echo.
echo Server closed.
pause
