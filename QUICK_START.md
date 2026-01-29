# ⚡ Быстрый старт - Деплой на Railway через GitHub

## ✅ Что уже готово

Все файлы настроены и готовы к деплою:
- ✅ Сервер настроен для раздачи frontend и API
- ✅ Автоматическое определение URL API при деплое
- ✅ Конфигурация Railway (`railway.json`, `nixpacks.toml`)
- ✅ `.gitignore` настроен правильно
- ✅ Документация создана

## 🚀 3 простых шага

### Шаг 1: Настройте Git (если ещё не сделано)

**Windows (PowerShell):**
```powershell
.\setup-git.ps1
```

**Linux/Mac:**
```bash
bash setup-git.sh
```

**Или вручную:**
```bash
git init
git add .
git commit -m "Готово к деплою на Railway"
```

### Шаг 2: Создайте репозиторий на GitHub

1. Зайдите на https://github.com/new
2. Создайте новый репозиторий (например, `no-logout-game`)
3. **НЕ** добавляйте README, .gitignore или лицензию (они уже есть)
4. Скопируйте URL репозитория

### Шаг 3: Подключите к Railway

1. **Зайдите на [railway.app](https://railway.app)** и войдите через GitHub

2. **Создайте проект:**
   - Нажмите "New Project"
   - Выберите "Deploy from GitHub repo"
   - Выберите ваш репозиторий
   - Railway начнёт деплой автоматически

3. **Добавьте переменные окружения:**
   - В проекте Railway → "Variables"
   - Добавьте ваши API ключи:
     ```
     OPENAI_API_KEY=ваш_ключ
     XAI_API_KEY=ваш_ключ
     GEMINI_API_KEY=ваш_ключ
     ANTHROPIC_API_KEY=ваш_ключ
     ```

4. **Получите URL:**
   - Settings → Networking → "Generate Domain"
   - Скопируйте URL и откройте в браузере

## 🎉 Готово!

Игра доступна по публичному URL. Поделитесь ссылкой с друзьями!

## 📚 Подробные инструкции

- **Полная инструкция по деплою:** [DEPLOY_GITHUB.md](./DEPLOY_GITHUB.md)
- **Детальная документация:** [RAILWAY_DEPLOY.md](./RAILWAY_DEPLOY.md)
- **Общая информация:** [README.md](./README.md)

## 🔄 Обновление игры

После изменений просто:
```bash
git add .
git commit -m "Обновление"
git push
```

Railway автоматически задеплоит новую версию!

---

**Вопросы?** Проверьте документацию или логи в Railway Dashboard.
