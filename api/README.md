# AI‑прокси для живого мира (OpenAI, Grok, Gemini, Claude)

Прокси для чата НПС: OpenAI (GPT), Grok (xAI), Gemini, Claude. НПС отвечают через модели, учитывают историю, знания и недавние события. Все включённые провайдеры работают одновременно (пассивный режим, без выбора).

## Запуск

1. `npm install`
2. Создай `.env` из `.env.example`, укажи нужные ключи:
   - **OpenAI:** [API Keys](https://platform.openai.com/api-keys)
   - **xAI (Grok):** [Console](https://console.x.ai) → API Keys
   - **Gemini:** [AI Studio](https://aistudio.google.com/app/apikey)
   - **Claude:** [Anthropic Console](https://console.anthropic.com) → API Keys
3. `npm start` — сервер на `http://localhost:3001`

## API

- **GET /config** — `{ "providers": ["openai", "grok", ...] }` — список провайдеров с заданными ключами.
- **POST /chat** — тело как раньше, обязательно поле `provider`: `"openai"` | `"grok"` | `"gemini"` | `"claude"`.

## Модели

- OpenAI: `gpt-3.5-turbo` (по умолчанию), через `OPENAI_CHAT_MODEL`
- Grok: `grok-2-latest`, через `XAI_CHAT_MODEL`
- Gemini: `gemini-2.0-flash`, через `GEMINI_CHAT_MODEL`
- Claude: `claude-3-5-haiku-latest`, через `ANTHROPIC_CHAT_MODEL`

## В игре

В чате **URL прокси** — адрес этого сервера (например `http://localhost:3001`). Режим диалогов не выбирается: все AI с настроенными ключами включены и работают параллельно при ответах игроку и в диалогах НПС. Если ключей нет — используются только шаблоны.
