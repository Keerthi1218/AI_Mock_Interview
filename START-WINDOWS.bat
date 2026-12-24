@echo off
echo Installing dependencies...
call npm install
if errorlevel 1 goto failed
echo.
echo IMPORTANT: Configure .env.local before database setup.
if not exist .env.local copy .env.example .env.local
echo.
echo Next steps:
echo 1. Edit .env.local and set DATABASE_URL and GEMINI_API_KEY.
echo 2. Run: npx prisma generate
echo 3. Run: npx prisma db push
echo 4. Run: npm run dev
pause
goto end
:failed
echo Dependency installation failed. Check Node.js and internet connection.
pause
:end
