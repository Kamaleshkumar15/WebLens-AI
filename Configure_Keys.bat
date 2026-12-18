@echo off
cd /d "%~dp0"
if not exist .env copy .env.example .env
notepad.exe "%CD%\.env"
