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

Исходники: `index.html`, `styles.css`, `game.js`, `assets/`, `README.md`. Логику переливания и победы не меняй без задачи.
