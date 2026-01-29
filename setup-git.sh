#!/bin/bash
# Скрипт для настройки Git репозитория
# Запустите: bash setup-git.sh

echo "🚀 Настройка Git репозитория для деплоя на Railway"
echo ""

# Проверка, инициализирован ли git
if [ -d .git ]; then
    echo "✅ Git репозиторий уже инициализирован"
else
    echo "📦 Инициализация Git репозитория..."
    git init
    echo "✅ Git репозиторий инициализирован"
fi

# Добавление всех файлов
echo ""
echo "📝 Добавление файлов..."
git add .

# Проверка статуса
echo ""
echo "📊 Статус репозитория:"
git status

echo ""
echo "✅ Готово! Теперь выполните:"
echo ""
echo "1. Создайте репозиторий на GitHub:"
echo "   https://github.com/new"
echo ""
echo "2. Подключите remote (замените YOUR_USERNAME и YOUR_REPO):"
echo "   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git"
echo ""
echo "3. Закоммитьте и запушьте:"
echo "   git commit -m 'Готово к деплою на Railway'"
echo "   git branch -M main"
echo "   git push -u origin main"
echo ""
echo "4. Затем следуйте инструкциям в DEPLOY_GITHUB.md"
echo ""
