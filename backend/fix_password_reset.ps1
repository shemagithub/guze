Write-Host "🔧 Fixing Password Reset Functionality" -ForegroundColor Green
Write-Host ""

Write-Host "1️⃣ Running database fix..." -ForegroundColor Yellow
node check_and_fix_database.js

Write-Host ""
Write-Host "2️⃣ Testing password reset endpoint..." -ForegroundColor Yellow
node test_forgot_password.js

Write-Host ""
Write-Host "🎉 Password reset functionality should now be working!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Next steps:" -ForegroundColor Cyan
Write-Host "1. Make sure your backend server is running" -ForegroundColor White
Write-Host "2. Test the password reset from the frontend" -ForegroundColor White
Write-Host "3. Check your email for reset links" -ForegroundColor White

Read-Host "Press Enter to continue"
