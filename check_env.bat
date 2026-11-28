@echo off
cd /d "%~dp0"
where powershell >nul 2>nul
if errorlevel 1 goto no_ps
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\bootstrap_env.ps1" -Mode check
set "EXIT_CODE=%errorlevel%"
pause
exit /b %EXIT_CODE%
:no_ps
echo [ERROR] PowerShell is required for automatic environment setup.
echo Alternatively, install Node.js 22.18+ manually from: https://nodejs.org/
pause
exit /b 1
