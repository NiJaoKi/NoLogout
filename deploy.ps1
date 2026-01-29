# Скрипт для автоматического деплоя на Railway через CLI
# Запустите: .\deploy.ps1

Write-Host "🚀 Деплой No Logout на Railway" -ForegroundColor Green
Write-Host ""

# Проверка установки Railway CLI
Write-Host "📦 Проверка Railway CLI..." -ForegroundColor Cyan
$railwayInstalled = Get-Command railway -ErrorAction SilentlyContinue

if (-not $railwayInstalled) {
    Write-Host "❌ Railway CLI не установлен!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Установите Railway CLI:" -ForegroundColor Yellow
    Write-Host "  npm install -g @railway/cli" -ForegroundColor White
    Write-Host ""
    Write-Host "Или через другие менеджеры пакетов:" -ForegroundColor Yellow
    Write-Host "  scoop install railway" -ForegroundColor White
    Write-Host "  brew install railway" -ForegroundColor White
    exit 1
}

Write-Host "✅ Railway CLI установлен" -ForegroundColor Green
Write-Host ""

# Вход в Railway
Write-Host "🔐 Вход в Railway..." -ForegroundColor Cyan
railway login
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Ошибка входа в Railway" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Вход выполнен" -ForegroundColor Green
Write-Host ""

# Создание/подключение проекта
Write-Host "📁 Настройка проекта..." -ForegroundColor Cyan
$projectLinked = Test-Path .railway

if (-not $projectLinked) {
    Write-Host "Создание нового проекта..." -ForegroundColor Yellow
    railway init
} else {
    Write-Host "Проект уже подключен" -ForegroundColor Yellow
}

Write-Host ""

Write-Host ""

# Деплой
Write-Host "🚀 Начало деплоя..." -ForegroundColor Cyan
railway up

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ Деплой завершён успешно!" -ForegroundColor Green
    Write-Host ""
    
    # Получение URL
    Write-Host "🌐 Получение публичного URL..." -ForegroundColor Cyan
    $domain = railway domain 2>&1
    
    if ($domain) {
        Write-Host ""
        Write-Host "🎉 Игра доступна по адресу:" -ForegroundColor Green
        Write-Host $domain -ForegroundColor White
        Write-Host ""
    } else {
        Write-Host ""
        Write-Host "📝 Создайте домен:" -ForegroundColor Yellow
        Write-Host "  railway domain generate" -ForegroundColor White
        Write-Host ""
    }
    
    Write-Host "📊 Просмотр логов:" -ForegroundColor Yellow
    Write-Host "  railway logs" -ForegroundColor White
    Write-Host ""
    Write-Host "🔗 Открыть проект:" -ForegroundColor Yellow
    Write-Host "  railway open" -ForegroundColor White
} else {
    Write-Host ""
    Write-Host "❌ Ошибка при деплое" -ForegroundColor Red
    Write-Host "Проверьте логи: railway logs" -ForegroundColor Yellow
    exit 1
}
