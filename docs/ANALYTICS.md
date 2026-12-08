# Dumpster Brawl — аналитика

Один слой: `game/platform/analytics.lua` → `poki_sdk.measure(category, what, action)`.
Без PII, без дублей, без событий во время рекламы.

## Вопросы

1. Доходит ли игрок до первого боя?
2. Сколько боёв за первую сессию?
3. Где кампания теряет игроков?
4. Окупается ли магазин и HP-апгрейд?
5. Не убивает ли реклама сессию?

## События

| Событие | Когда | Параметры |
|---|---|---|
| `fight:start` | старт боя | mode, fighter, arena |
| `fight:end` | конец боя | mode, result |
| `shop:buy` | покупка | hp/skin id |
| `shop:select` | выбор скина | skin id |
| `ad:offer` | показан оффер | double |
| `ad:complete` | награда выдана | double |
| `ad:decline` | отказ/ошибка | double |
| `ad:interstitial` | запрос межстраничной | result_next |

## Воронки

- Первый день: boot → menu → campaign → fight start → fight end → next.
- Кампания: segment 1..6, fight 1..5, win rate по боям.
- Экономика: coins earned / spent, HP level, skins.
- Реклама: offer → accept → complete → reward.

## Дашборды

- Первый день.
- Кампания и сложность.
- Экономика.
- Реклама.

## Правила

- Не добавлять событие без вопроса.
- Не менять имя без миграции.
- Не сравнивать площадки напрямую.
- Не отправлять события во время рекламы.
