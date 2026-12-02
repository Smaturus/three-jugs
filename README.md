# Три графина / Three Decanters

[![Tests](https://github.com/Smaturus/three-jugs/workflows/Tests/badge.svg)](https://github.com/Smaturus/three-jugs/actions/workflows/test.yml)

![Three Decanters gameplay preview](assets/preview.jpg)

Интерактивная головоломка: графины на 8, 5 и 3 литра. Старт `(8, 0, 0)`, цель `(4, 4, 0)`. Переливание только между графинами; доливать и выливать нельзя.

Состояние показано и на графинах, и на треугольнике (барицентрические координаты). Есть отмена хода, новая партия и авто-режим с паузой 3 секунды.

**English.** Three Decanters is an interactive puzzle: decanters of 8, 5, and 3 liters. Start `(8, 0, 0)`, goal `(4, 4, 0)`. Pour only from one decanter to another; you cannot add or discard liquid.

The state is shown both on the decanters and on the triangle (barycentric coordinates). You can undo a move, start a new game, and use auto mode with a 3-second pause. Switch languages with RU | EN, or open the page with `?lang=en`.

## Запуск / Run

Откройте `index.html` в браузере или поднимите локальный сервер из этой папки:

```powershell
python -m http.server 8766 --bind 127.0.0.1
```

Затем откройте http://127.0.0.1:8766/

Open `index.html` in a browser, or start a local server from this folder with the command above. Then open http://127.0.0.1:8766/

## Стек / Stack

Статическая страница: HTML, CSS, JavaScript. Без сборки и без бэкенда.

A static page: HTML, CSS, and JavaScript. No build step and no backend.

## Тесты / Tests

Чистая логика вынесена в `game-core.js`. Покрыто: вместимость и старт, валидные/невалидные переливания, сохранение объёма, win/`solve`, session (ходы, undo/reset, язык, блокировка после победы), граничные параметры. Порог coverage для `game-core.js`: ≥80% lines/branches/functions.

```powershell
npm test
npm run test:coverage
```

CI: [Actions](https://github.com/Smaturus/three-jugs/actions) — те же команды на каждый push и pull request.

Pure game logic lives in `game-core.js`. Coverage includes capacities/start, valid/invalid pours, volume invariant, win/`solve`, session (moves, undo/reset, language, post-win lock), and edge-case parameters. CI runs on every push and pull request.


## Лицензия / License

Source code is licensed under the MIT License.

Visual assets and interface artwork are excluded from the MIT License. All applicable rights are reserved.

The game is freely available to play online.

## Авторы / Credits

Concept, mathematical approach and AI-assisted development — Sergey Matyukhin.

Visual Concept & UI Design — [Nadezhda S. (@Nadezhda-S-design)](https://github.com/Nadezhda-S-design)
