@echo off
echo Setting up Guze Backend...
echo.

echo Creating backend directory structure...
if not exist "backend" mkdir backend
if not exist "backend\uploads" mkdir backend\uploads
if not exist "backend\controllers" mkdir backend\controllers

echo.
echo Installing backend dependencies...
cd backend
npm install

echo.
echo Backend setup complete!
echo.
echo Next steps:
echo 1. Create a MySQL database named 'guze_db'
echo 2. Copy 'backend\env.example' to 'backend\.env'
echo 3. Update database credentials in 'backend\.env'
echo 4. Run 'npm run dev' in the backend directory to start the server
echo.
echo The server will be available at http://localhost:3000
echo.
pause
