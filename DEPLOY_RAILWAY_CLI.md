# 🚀 Деплой на Railway через CLI (без Git)

Инструкция по развертыванию игры "No Logout" на Railway напрямую через CLI, без использования GitHub.

## 📋 Требования

1. Установите Railway CLI:
```bash
npm install -g @railway/cli
```

Или через другие пакетные менеджеры:
```bash
# Windows (Scoop)
scoop install railway

# macOS (Homebrew)
brew install railway

# Linux (curl)
curl -fsSL https://railway.app/install.sh | sh
```

## 🚀 Шаги деплоя

### 1. Войдите в Railway

```bash
railway login
```

Откроется браузер для авторизации. Войдите через ваш аккаунт Railway.

### 2. Создайте новый проект

```bash
railway init
```

Выберите:
- **Create a new project** (создать новый проект)
- Введите название проекта (например: `no-logout-game`)

### 3. Задеплойте проект

```bash
railway up
```

Railway автоматически:
- Определит Node.js проект
- Установит зависимости из `api/package.json`
- Запустит сервер

### 4. Получите публичный URL

```bash
railway domain
```

Или создайте кастомный домен:

```bash
railway domain generate
```

### 5. Проверьте статус

```bash
railway status
```

Просмотрите логи:

```bash
railway logs
```

## 🔄 Обновление проекта

После изменений в коде:

```bash
railway up
```

Railway автоматически перезапустит сервис с новыми изменениями.

## 📊 Полезные команды

```bash
# Просмотр всех переменных
railway variables

# Просмотр логов в реальном времени
railway logs --follow

# Открыть проект в браузере
railway open

# Просмотр статуса
railway status

# Отключиться от проекта
railway unlink
```

## 🎯 Быстрая команда (всё сразу)

Если вы уже в папке проекта:

```bash
# 1. Войти
railway login

# 2. Создать проект
railway init

# 3. Задеплоить
railway up

# 4. Получить URL
railway domain
```

## ⚙️ Конфигурация

Проект уже настроен через:
- `railway.json` - конфигурация Railway
- `nixpacks.toml` - конфигурация сборки

Railway автоматически:
1. Определит Node.js проект
2. Установит зависимости: `cd api && npm install`
3. Запустит сервер: `cd api && npm start`

## 🔧 Решение проблем

### Ошибка при установке CLI
```bash
# Попробуйте с правами администратора
sudo npm install -g @railway/cli
```

### Проект не деплоится
```bash
# Проверьте логи
railway logs

# Проверьте переменные окружения
railway variables

# Проверьте статус
railway status
```

### Порт не работает
Railway автоматически устанавливает переменную `PORT`. Сервер настроен на использование `process.env.PORT || 3001`.

### Статические файлы не загружаются
Убедитесь, что `index.html`, `game.js`, `style.css` находятся в корне проекта.

## 📝 Структура проекта для Railway

```
.
├── api/
│   ├── server.js      # Сервер (API + статика)
│   ├── package.json
│   └── .env.example
├── index.html         # Frontend
├── game.js            # Игровая логика
├── style.css          # Стили
├── railway.json       # Конфигурация Railway
└── nixpacks.toml     # Конфигурация сборки
```

## 🎉 Готово!

После успешного деплоя ваша игра будет доступна по публичному URL Railway. Поделитесь ссылкой с друзьями!

---

**Примечание:** Railway CLI автоматически создаёт временный Git репозиторий для деплоя, но вам не нужно управлять им вручную. Всё происходит автоматически через CLI.
