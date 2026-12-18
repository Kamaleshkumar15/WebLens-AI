@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  py -3.11 -m venv .venv || py -3.12 -m venv .venv || goto failed
)
if not exist ".venv\installed" (
  ".venv\Scripts\python.exe" -m pip install -r requirements.txt || goto failed
  echo ready > ".venv\installed"
)
if not exist .env copy .env.example .env
echo Settings file is "%CD%\.env"
".venv\Scripts\python.exe" check_providers.py
if errorlevel 1 goto failed
pause
exit /b
:failed
echo Setup failed. Check Python 3.11 or 3.12, your internet connection and the error above.
pause
