# Three Jugs — правила для GitHub Copilot

Рабочая копия: `D:\Three_Jugs`  
Репозиторий: https://github.com/Smaturus/three-jugs  
Система: Windows, PowerShell.

Перед правками:

```powershell
git rev-parse --show-toplevel
git status -sb
```

Если toplevel не `D:/Three_Jugs` — стоп. Не правь worktree из `~\.copilot\repos\...`.

Коммит и push только после явной команды пользователя. Не force-push в `main`/`master`. Секреты и `.env` не коммитить.

Исходники: `index.html`, `styles.css`, `game.js`, `game-core.js`, `test/`, `package.json`, `assets/`, `README.md`.

Переливание, победа, `solve`, сессия и кадр анимации живут в `game-core.js`; `game.js` — интерфейс, анимация, тексты, раскладка; правила хода в обработчиках клика не копировать.
