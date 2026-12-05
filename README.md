# AI-SHORTS

Навык OpenHands для вертикальных ИИ-роликов (TikTok / Shorts / Reels): 60 секунд, 1080×1920, 30 fps.

Скилл лежит по стандартному пути Agent Skills:

```
.agents/skills/experemenosion-shorts/
├── SKILL.md
├── references/
├── assets/
└── scripts/
```

## Как использовать

**Автоматически.** Открой новый чат OpenHands на этом репозитории — навык подхватится при старте, ничего дополнительно делать не нужно.

**В любом другом чате.** Установи навык командой:

```
/add-skill https://github.com/southpecha/AI-SHORTS/tree/main/.agents/skills/experemenosion-shorts
```

**Вручную.** Скопируй папку `experemenosion-shorts` в `<репозиторий>/.agents/skills/`.

## Что внутри

- `SKILL.md` — режимы работы (медицинский и `FACTS_CARTOON`), жёсткие правила: хук в первые секунды, плотная динамика, ровно 60 с, обязательная превью-картинка, финальный вопрос + CTA.
- `references/` — сценарий, раскадровка, стиль, движение, музыка, чек-листы.
- `assets/` — шаблоны Remotion + Three.js, заготовка для познавательных роликов, пример.
- `scripts/` — сборка ролика, QA видео и музыки.
