# Три графина / Three Decanters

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

## Лицензия / License

Source code is licensed under the MIT License.

Visual assets and interface artwork are excluded from the MIT License. All applicable rights are reserved.

The game is freely available to play online.

## Авторы / Credits

Concept, mathematical approach and AI-assisted development — Sergey Matyukhin.

Visual Concept & UI Design — [Nadezhda S. (@Nadezhda-S-design)](https://github.com/Nadezhda-S-design)
