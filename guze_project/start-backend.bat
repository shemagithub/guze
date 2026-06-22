@echo off
echo Starting Guze Backend...
echo.

echo Installing dependencies...
cd backend
npm install

echo.
echo Creating .env file...
if not exist ".env" (
  copy "env.example" ".env"
  echo .env file created from env.example
) else (
  echo .env file already exists
)

echo.
echo Starting the server on port 5000...
npm run dev

echo.
echo Backend will be available at: http://localhost:5000
echo Health check: http://localhost:5000/health
echo.

pause
