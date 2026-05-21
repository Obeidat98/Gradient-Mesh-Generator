@echo off
title AetherMesh Studio // Installer & Updater
cd /d "%~dp0"

echo ===================================================
echo   AetherMesh Studio - Setup ^& Update
echo ===================================================
echo.
echo [1/2] Checking system environment...
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js and npm are not installed or not in your PATH!
    echo Please install Node.js from https://nodejs.org/ before running this setup.
    echo.
    pause
    exit /b
)

echo [2/2] Running npm install...
echo.
call npm install

echo.
echo ===================================================
echo Setup successfully completed! 
echo Press any key to close this installer.
echo ===================================================
pause >nul
