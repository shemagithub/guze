@echo off
echo 🔄 Restarting Backend Server...

REM Kill any existing processes on port 5000
for /f "tokens=5" %%a in ('netstat -aon ^| find ":5000" ^| find "LISTENING"') do (
    echo Killing process %%a
    taskkill /PID %%a /F
)

REM Wait a moment
timeout /t 2 /nobreak > nul

REM Start the server
echo 🚀 Starting Backend Server...
node index.js

pause
