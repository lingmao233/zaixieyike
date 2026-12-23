@echo off
setlocal
cd /d "%~dp0"
python -X utf8 scripts\preview.py --lan --show --port 0
if errorlevel 1 pause
