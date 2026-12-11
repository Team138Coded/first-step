@echo off
title First Step
rem Double-click to run the First Step app at http://localhost:3001. Close this window to stop it.
cd /d "%~dp0"
if not exist node_modules (
  echo Installing packages, first time only. This takes a few minutes...
  call npm install || goto fail
)
if not exist .next\BUILD_ID (
  echo Building the app, first time only...
  call npm run build || goto fail
)
echo.
echo First Step is starting at http://localhost:3001
echo Keep this window open while you present. Close it to stop the app.
echo.
start "" /min cmd /c "timeout /t 5 /nobreak >nul & start http://localhost:3001"
call npm run start -- -p 3001
goto :eof
:fail
echo.
echo Something went wrong. Read the message above.
pause
