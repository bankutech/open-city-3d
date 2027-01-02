@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -File "%~dp0scripts\start-compact-region.ps1" -Mode preview -Port 4179
if errorlevel 1 (
  echo FreeCity stopped or could not start. Check the message above.
  pause
)
endlocal
