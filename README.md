# Three Decanters / Три графина

[![Tests](https://github.com/Smaturus/three-jugs/workflows/Tests/badge.svg)](https://github.com/Smaturus/three-jugs/actions/workflows/test.yml)
![Three Decanters gameplay preview](assets/preview.jpg)

Demo / Демо: https://smaturus.github.io/three-jugs/ — English UI via `?lang=en` / английский интерфейс: `?lang=en`. The root without query is the default entry: Russian, but only until a language is saved / корень без query — вход по умолчанию: русский, но только пока язык ещё не сохраняли. Clicking RU or EN writes `?lang=ru` or `?lang=en` to the address, so the link matches the language on screen and does not depend on someone else's localStorage / клик RU или EN ставит в адрес `?lang=ru` или `?lang=en`, так ссылка совпадает с языком на экране и не зависит от чужого localStorage. The canonical page address remains the root without query / канонический адрес страницы по-прежнему корень без query.

Code (HTML, CSS, JavaScript) — MIT ([LICENSE](LICENSE)); graphics and interface design — all rights reserved ([LICENSE-ASSETS.md](LICENSE-ASSETS.md)). / Код (HTML, CSS, JavaScript) — MIT ([LICENSE](LICENSE)); графика и дизайн интерфейса — all rights reserved ([LICENSE-ASSETS.md](LICENSE-ASSETS.md)).

**English.** Interactive puzzle (8, 5, 3 liters; start `(8, 0, 0)`, goal `(4, 4, 0)`) with live state visualization in barycentric coordinates (cf. M.C.K. Tweedie, 1939; Coxeter/Greitzer *Geometry Revisited*, 1967). Features undo, auto-mode (3s), and RU | EN / `?lang=en` language switch.

**Русский.** Интерактивная головоломка (графины 8, 5 и 3 л; старт `(8, 0, 0)`, цель `(4, 4, 0)`) с визуализацией состояний в барицентрических координатах (ср. М. Твиди, 1939; Х. Коксетер и С. Грейтцер, «Новые встречи с геометрией», 1967). Есть отмена хода, авто-режим и переключение RU | EN / `?lang=en`.

## Run / Запуск

Open `index.html` or run a local server:
```text
python -m http.server 8766 --bind 127.0.0.1
```
(http://127.0.0.1:8766/) / Откройте `index.html` или запустите локальный сервер выше.

## Stack / Стек

Static page (HTML, CSS, JavaScript), no build or backend. / Статическая страница без сборки и бэкенда.

## Tests / Тесты

Core logic in `game-core.js` (coverage gates: 100% lines, 88% branches, 100% functions — capacities, pours, win/solve, session state, edge cases).
```powershell
npm test
npm run test:coverage
```
CI via [Actions](https://github.com/Smaturus/three-jugs/actions). / Логика в `game-core.js` (порог: 100% строк, 88% ветвей, 100% функций). Командами выше и в CI.

## License / Лицензия

Source code (HTML, CSS, JavaScript) under [MIT](LICENSE); visual assets and interface design under [LICENSE-ASSETS.md](LICENSE-ASSETS.md). / Исходный код (HTML, CSS, JavaScript) — [MIT](LICENSE); визуальные ассеты и дизайн интерфейса — [LICENSE-ASSETS.md](LICENSE-ASSETS.md).

## Credits / Авторы

Concept, Mathematical Modeling & AI-Assisted Development — Sergey Matyukhin  
Visual Concept & Interface Design — [Nadezhda S. (@Nadezhda-S-design)](https://github.com/Nadezhda-S-design)
