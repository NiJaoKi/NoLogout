#!/bin/bash
# Скрипт для автоматического деплоя на Railway через CLI
# Запустите: bash deploy.sh

echo "🚀 Деплой No Logout на Railway"
echo ""

# Проверка установки Railway CLI
echo "📦 Проверка Railway CLI..."
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI не установлен!"
    echo ""
    echo "Установите Railway CLI:"
    echo "  npm install -g @railway/cli"
    echo ""
    echo "Или через другие менеджеры пакетов:"
    echo "  brew install railway"
    echo "  curl -fsSL https://railway.app/install.sh | sh"
    exit 1
fi

echo "✅ Railway CLI установлен"
echo ""

# Вход в Railway
echo "🔐 Вход в Railway..."
railway login
if [ $? -ne 0 ]; then
    echo "❌ Ошибка входа в Railway"
    exit 1
fi

echo "✅ Вход выполнен"
echo ""

# Создание/подключение проекта
echo "📁 Настройка проекта..."
if [ ! -f .railway ]; then
    echo "Создание нового проекта..."
    railway init
else
    echo "Проект уже подключен"
fi

echo ""

echo ""

# Деплой
echo "🚀 Начало деплоя..."
railway up

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Деплой завершён успешно!"
    echo ""
    
    # Получение URL
    echo "🌐 Получение публичного URL..."
    DOMAIN=$(railway domain 2>&1)
    
    if [ ! -z "$DOMAIN" ]; then
        echo ""
        echo "🎉 Игра доступна по адресу:"
        echo "$DOMAIN"
        echo ""
    else
        echo ""
        echo "📝 Создайте домен:"
        echo "  railway domain generate"
        echo ""
    fi
    
    echo "📊 Просмотр логов:"
    echo "  railway logs"
    echo ""
    echo "🔗 Открыть проект:"
    echo "  railway open"
else
    echo ""
    echo "❌ Ошибка при деплое"
    echo "Проверьте логи: railway logs"
    exit 1
fi
