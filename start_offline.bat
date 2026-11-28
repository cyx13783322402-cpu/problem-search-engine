@echo off
cd /d "%~dp0"
where powershell >nul 2>nul
if errorlevel 1 goto no_ps
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\bootstrap_env.ps1" -Mode start
set "EXIT_CODE=%errorlevel%"
pause
exit /b %EXIT_CODE%
:no_ps
echo [ERROR] PowerShell was not found. Checking fallback node...
where node >nul 2>nul
if errorlevel 1 goto no_node
node scripts/launcher.mjs start
set "EXIT_CODE=%errorlevel%"
pause
exit /b %EXIT_CODE%
:no_node
echo [ERROR] Neither PowerShell nor Node.js 22.18+ was found.
echo Please install Node.js 22.18+ (24 LTS recommended) from: https://nodejs.org/
pause
exit /b 1
