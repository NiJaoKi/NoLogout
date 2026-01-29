# Скрипт для настройки Git репозитория
# Запустите: .\setup-git.ps1

Write-Host "🚀 Настройка Git репозитория для деплоя на Railway" -ForegroundColor Green
Write-Host ""

# Проверка, инициализирован ли git
if (Test-Path .git) {
    Write-Host "✅ Git репозиторий уже инициализирован" -ForegroundColor Yellow
} else {
    Write-Host "📦 Инициализация Git репозитория..." -ForegroundColor Cyan
    git init
    Write-Host "✅ Git репозиторий инициализирован" -ForegroundColor Green
}

# Добавление всех файлов
Write-Host ""
Write-Host "📝 Добавление файлов..." -ForegroundColor Cyan
git add .

# Проверка статуса
Write-Host ""
Write-Host "📊 Статус репозитория:" -ForegroundColor Cyan
git status

Write-Host ""
Write-Host "✅ Готово! Теперь выполните:" -ForegroundColor Green
Write-Host ""
Write-Host "1. Создайте репозиторий на GitHub:" -ForegroundColor Yellow
Write-Host "   https://github.com/new" -ForegroundColor White
Write-Host ""
Write-Host "2. Подключите remote (замените YOUR_USERNAME и YOUR_REPO):" -ForegroundColor Yellow
Write-Host "   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git" -ForegroundColor White
Write-Host ""
Write-Host "3. Закоммитьте и запушьте:" -ForegroundColor Yellow
Write-Host "   git commit -m 'Готово к деплою на Railway'" -ForegroundColor White
Write-Host "   git branch -M main" -ForegroundColor White
Write-Host "   git push -u origin main" -ForegroundColor White
Write-Host ""
Write-Host "4. Затем следуйте инструкциям в DEPLOY_GITHUB.md" -ForegroundColor Yellow
Write-Host ""
