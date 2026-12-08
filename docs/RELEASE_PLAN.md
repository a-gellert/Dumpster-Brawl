# Dumpster Brawl — план релиза

## Текущий билд

- Debug: 3.77 MB.
- Release: 3.3 MB.
- Zip: `dist/dumpster-brawl-web.zip` — 1.38 MB.
- Цель Poki: initial < 5 MB, zip < 3.5 MB. Выполнено.

## Pre-flight

- [x] Сборка release проходит.
- [x] Юнит-тесты: lean, weapons, meta, content.
- [x] Smoke 1600×900 и 844×390 без ошибок Lua/JS.
- [x] Нет отладочных клавиш оружия/арены.
- [x] Прогресс сохраняется через `sys.save`.
- [x] Poki SDK: `gameplay_start/stop`, `commercial_break`, `rewarded_break`.
- [x] Реклама: rewarded x2 монет, interstitial на «дальше».
- [x] Тач-кнопки меню и боя.
- [ ] Poki Inspector: свежий сейв, возврат, реклама.
- [ ] Thumbnail 628×628+ и animated thumbnail.
- [ ] Метаданные и локализации EN/RU/PT/TR.
- [ ] Финальный плейтест 5 человек.

## Submission Poki

1. Собрать release из чистого коммита.
2. Прогнать Poki Inspector: загрузка, первый бой, результат, rewarded, interstitial, возврат из рекламы, перезагрузка.
3. Загрузить zip и thumbnails в консоль.
4. Заполнить title, short/full description, категории, теги.
5. Отправить review.
6. Soft release 2–3 недели: смотреть conversion, длину сессии, D1, ошибки.
7. Global release после правок.

## Playgama

- `playgama-bridge-config.json` рядом с `index.html`.
- Bridge 2.2+, `game_ready` после первого интерактивного кадра.
- Storage для прогресса, облачный round-trip проверить.
- Обложки 800×800, 1080×1920, 1920×1080.
- Sandbox → QA → moderation.

## Что не делаем в v1

- Онлайн-мультиплеер.
- IAP.
- 3D.
- Озвучка.
- Ежедневные события и сезоны.

## Метрики после релиза

- Conversion to play.
- Бои за сессию.
- Длина боя и win rate.
- D1/D7.
- Opt-in rewarded.
- Ошибки и краши.
