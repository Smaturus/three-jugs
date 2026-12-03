/* Три графина: UI поверх чистой логики из game-core.js. */
(function () {
  var core = typeof globalThis !== "undefined" && globalThis.ThreeJugsCore
    ? globalThis.ThreeJugsCore
    : (typeof require === "function" ? require("./game-core.js") : null);
  if (!core) {
    throw new Error("ThreeJugsCore is missing; load game-core.js before game.js");
  }

  var session = core.createSession();

  var CAP = core.CAP;
  var START = core.START;
  var CORNER = core.CORNER;
  var clone = core.clone;
  var pour = core.pour;
  var isWin = core.isWin;
  var solve = core.solve;
  var toXY = core.toXY;
  var frameState = core.frameState;
  var resolveLang = core.resolveLang;
  var normalizeLang = core.normalizeLang;
  var jugImagePath = core.jugImagePath;

  // Срочные кадры: текущее состояние, один успешный pour и целые литры frameState.
  function urgentJugImagePaths(current) {
    var bucket = {};
    function addState(item) {
      if (!item) return;
      ["a", "b", "c"].forEach(function (key) {
        bucket[jugImagePath(key, item[key])] = true;
      });
    }
    addState(current);
    ["a", "b", "c"].forEach(function (fromKey) {
      ["a", "b", "c"].forEach(function (toKey) {
        var next = pour(current, fromKey, toKey);
        if (!next) return;
        var volume = 0;
        ["a", "b", "c"].forEach(function (key) {
          if (next[key] > current[key]) volume = next[key] - current[key];
        });
        var step;
        for (step = 0; step <= volume; step += 1) {
          addState(frameState(current, next, step / volume));
        }
      });
    });
    return Object.keys(bucket);
  }

  var api = {
    CAP: CAP,
    START: START,
    pour: pour,
    isWin: isWin,
    toXY: toXY,
    solve: solve,
    resolveLang: resolveLang,
    createSession: core.createSession,
    urgentJugImagePaths: urgentJugImagePaths
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;

  var busy = false;
  var autoOn = false;
  var autoTimer = null;
  var AUTO_DELAY = 3000;
  var shown = session.getState();
  var jugImages = {
    a: document.getElementById("jug-image-a"),
    b: document.getElementById("jug-image-b"),
    c: document.getElementById("jug-image-c")
  };
  var preloadedJugImages = [];
  var requestedJugUrls = {};
  var idleJugPreloadScheduled = false;

  var status = document.getElementById("status");
  var moves = document.getElementById("moves");
  var undo = document.getElementById("undo");
  var autoButton = document.getElementById("auto");
  var win = document.getElementById("win");
  var winMoves = document.getElementById("win-moves");
  var againButton = document.getElementById("again");
  var gameMain = document.querySelector("main");
  var winReturnFocus = null;
  var token = document.getElementById("token");
  var moveLine = document.getElementById("move");
  var buttons = {
    a: document.querySelector('[data-jug="a"]'),
    b: document.querySelector('[data-jug="b"]'),
    c: document.querySelector('[data-jug="c"]')
  };
  var jugArea = document.querySelector(".jugs");
  var coasterRow = document.getElementById("coaster-row");
  // The 8 L jug's glass foot ends at y=672 in the 720px artwork.
  var JUG_BASE_BOTTOM_RATIO = 672 / 720;

  /* Visible copy only. Russian is the default; ?lang= wins over the saved choice. */
  var TEXT = {
    ru: {
      title: "Три графина",
      rule: "В большом графине 8 литров жидкости. Перелейте её так, чтобы в двух больших графинах оказалось по 4 литра. Переливайте до опустошения одного графина или заполнения другого. Доливать и выливать жидкость нельзя.",
      ariaJugs: "Графины",
      ariaCoasters: "Объём и вместимость графинов",
      ariaBoard: "Треугольные координаты",
      svgTitle: "Состояние на треугольнике",
      chooseFrom: "Выберите графин, из которого перелить.",
      chooseTo: "Теперь выберите, куда перелить.",
      invalid: "Так перелить нельзя.",
      autoWait: "Авто. Следующий ход через 3 секунды.",
      autoNone: "Отсюда автоматом не дойти.",
      auto: "Авто",
      stop: "Стоп",
      winStatus: "В большом графине и в среднем графине — по 4 литра.",
      winTitle: "Получилось: 4 и 4 литра",
      undo: "Отменить ход",
      reset: "Новая партия",
      again: "Ещё раз",
      moves: "Ходов:",
      capA: " / 8 л",
      capB: " / 5 л",
      capC: " / 3 л",
      langLabel: "Язык",
      names: { a: "8 л", b: "5 л", c: "3 л" },
      alt: function (cap, amount) {
        return "Графин " + cap + " л, " + amount + " л";
      }
    },
    en: {
      title: "Three Decanters",
      rule: "The largest decanter contains 8 liters of liquid. Divide it equally between the two largest decanters. Pour until the source is empty or the destination is full. Do not add or discard any liquid.",
      ariaJugs: "Decanters",
      ariaCoasters: "Decanter volume and capacity",
      ariaBoard: "Triangle coordinates",
      svgTitle: "State on the triangle",
      chooseFrom: "Choose a decanter to pour from.",
      chooseTo: "Choose a decanter to pour into.",
      invalid: "This move is not possible.",
      autoWait: "Auto mode. Next move in 3 seconds.",
      autoNone: "No solution from the current state.",
      auto: "Auto",
      stop: "Stop",
      winStatus: "Both the 8-liter and 5-liter decanters now hold 4 liters each.",
      winTitle: "Solved: 4 L each!",
      undo: "Undo",
      reset: "New game",
      again: "Play again",
      moves: "Moves:",
      capA: " / 8 L",
      capB: " / 5 L",
      capC: " / 3 L",
      langLabel: "Language",
      names: { a: "8 L", b: "5 L", c: "3 L" },
      alt: function (cap, amount) {
        var unit = amount === 1 ? "liter" : "liters";
        return cap + "-liter decanter containing " + amount + " " + unit + " of liquid";
      }
    }
  };

  function queryLang() {
    var match = /(?:\?|&)lang=(en|ru)(?:&|$)/.exec(window.location.search);
    return match ? match[1] : null;
  }

  function storedLang() {
    try {
      var value = window.localStorage.getItem("three-jugs-lang");
      return normalizeLang(value);
    } catch (err) {
      return null;
    }
  }

  var lang = resolveLang(queryLang(), storedLang());
  var statusKey = "chooseFrom";

  function ui() {
    return TEXT[lang];
  }

  function setStatus(key) {
    statusKey = key;
    status.textContent = ui()[key];
  }

  function renderLanguage() {
    var pack = ui();
    document.documentElement.lang = lang;
    document.title = pack.title;
    document.querySelectorAll("[data-i18n]").forEach(function (node) {
      node.textContent = pack[node.getAttribute("data-i18n")];
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (node) {
      node.setAttribute("aria-label", pack[node.getAttribute("data-i18n-aria")]);
    });
    document.getElementById("lang-ru").setAttribute("aria-pressed", lang === "ru" ? "true" : "false");
    document.getElementById("lang-en").setAttribute("aria-pressed", lang === "en" ? "true" : "false");
    autoButton.textContent = autoOn ? pack.stop : pack.auto;
    status.textContent = pack[statusKey];
    var corners = document.querySelectorAll("#triangle text.corner");
    ["a", "b", "c"].forEach(function (key, index) {
      if (corners[index]) corners[index].textContent = pack.names[key];
    });
    var amounts = session.getState();
    ["a", "b", "c"].forEach(function (key) {
      jugImages[key].alt = pack.alt(CAP[key], amounts[key]);
    });
  }

  function chooseLanguage(next) {
    var chosen = normalizeLang(next);
    if (!chosen) return;
    lang = chosen;
    try {
      window.localStorage.setItem("three-jugs-lang", lang);
    } catch (err) {}
    var params = new URLSearchParams(window.location.search);
    params.set("lang", lang);
    try {
      window.history.replaceState(null, "", window.location.pathname + "?" + params.toString() + window.location.hash);
    } catch (err) {}
    renderLanguage();
    // Rule text height changes with language; wait for reflow then pin coasters to jug bases.
    scheduleCoasterLayout();
  }

  function positionCoasters() {
    var imageRect = jugImages.a.getBoundingClientRect();
    if (!imageRect.height) return;
    var areaRect = jugArea.getBoundingClientRect();
    var jugBase = imageRect.top + imageRect.height * JUG_BASE_BOTTOM_RATIO;
    coasterRow.style.top = (jugBase + 12 - areaRect.top) + "px";
  }

  function scheduleCoasterLayout() {
    positionCoasters();
    window.requestAnimationFrame(function () {
      positionCoasters();
    });
  }

  function rememberJugImage(url) {
    if (requestedJugUrls[url]) return;
    requestedJugUrls[url] = true;
    var image = new Image();
    image.src = url;
    preloadedJugImages.push(image);
  }

  function everyJugImagePath() {
    var paths = [];
    ["a", "b", "c"].forEach(function (key) {
      var amount;
      for (amount = 0; amount <= CAP[key]; amount += 1) {
        paths.push(jugImagePath(key, amount));
      }
    });
    return paths;
  }

  function loadRemainingJugImages() {
    idleJugPreloadScheduled = false;
    everyJugImagePath().forEach(rememberJugImage);
  }

  // Срочный набор для устаканившегося состояния. Хвост — один idle callback, иначе один setTimeout.
  function preloadJugImages(current) {
    urgentJugImagePaths(current).forEach(rememberJugImage);
    var pending = everyJugImagePath().some(function (url) {
      return !requestedJugUrls[url];
    });
    if (!pending || idleJugPreloadScheduled) return;
    idleJugPreloadScheduled = true;
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(loadRemainingJugImages);
    } else {
      setTimeout(loadRemainingJugImages, 0);
    }
  }

  function drawGrid() {
    var grid = document.getElementById("grid");
    var fragment = document.createDocumentFragment();
    ["a", "b", "c"].forEach(function (key) {
      var other = ["a", "b", "c"].filter(function (item) { return item !== key; });
      for (var liter = 0; liter <= 8; liter += 1) {
        var from = { a: 0, b: 0, c: 0 };
        var to = { a: 0, b: 0, c: 0 };
        from[key] = liter;
        from[other[0]] = 8 - liter;
        to[key] = liter;
        to[other[1]] = 8 - liter;
        var p1 = toXY(from);
        var p2 = toXY(to);
        var line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", p1.x);
        line.setAttribute("y1", p1.y);
        line.setAttribute("x2", p2.x);
        line.setAttribute("y2", p2.y);
        fragment.appendChild(line);
      }
    });
    grid.appendChild(fragment);
  }

  function drawRegion() {
    var polygon = document.getElementById("region");
    var points = [
      { a: 8, b: 0, c: 0 },
      { a: 3, b: 5, c: 0 },
      { a: 0, b: 5, c: 3 },
      { a: 5, b: 0, c: 3 }
    ].map(toXY).map(function (point) { return point.x + "," + point.y; });
    polygon.setAttribute("points", points.join(" "));
    var goal = document.getElementById("goal");
    var goalPoint = toXY({ a: 4, b: 4, c: 0 });
    goal.setAttribute("cx", goalPoint.x);
    goal.setAttribute("cy", goalPoint.y);
    var board = document.getElementById("triangle");
    Object.keys(CORNER).forEach(function (key) {
      var label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("class", "corner");
      label.setAttribute("x", CORNER[key].x);
      label.setAttribute("y", key === "a" ? CORNER[key].y - 10 : CORNER[key].y + 18);
      label.setAttribute("text-anchor", "middle");
      label.textContent = ui().names[key];
      board.appendChild(label);
    });
  }

  function paintAmounts(displayed, pointState) {
    ["a", "b", "c"].forEach(function (key) {
      var amount = displayed[key];
      document.getElementById("amount-" + key).textContent = String(amount);
      var imagePath = jugImagePath(key, amount);
      if (jugImages[key].getAttribute("src") !== imagePath) {
        jugImages[key].src = imagePath;
      }
      jugImages[key].alt = ui().alt(CAP[key], amount);
    });
    var point = toXY(pointState || displayed);
    token.setAttribute("cx", point.x);
    token.setAttribute("cy", point.y);
  }

  // Подсветка и aria-pressed. Текст статуса задают обработчики отдельно.
  function paintSource(key) {
    Object.keys(buttons).forEach(function (name) {
      var pressed = name === key;
      buttons[name].classList.toggle("is-source", pressed);
      buttons[name].setAttribute("aria-pressed", pressed ? "true" : "false");
    });
  }

  function stopAuto() {
    autoOn = false;
    if (autoTimer) clearTimeout(autoTimer);
    autoTimer = null;
    autoButton.textContent = ui().auto;
  }

  function runAuto(path, index) {
    if (!autoOn) return;
    if (index >= path.length || session.isWon()) {
      stopAuto();
      return;
    }
    setStatus("autoWait");
    autoTimer = setTimeout(function () {
      autoTimer = null;
      if (!autoOn || busy) return;
      var step = path[index];
      var before = session.getState();
      var result = session.tryPour(step[0], step[1]);
      if (!result.ok) {
        stopAuto();
        return;
      }
      showWin(false);
      animate(before, result.state);
      function waitDone() {
        if (!autoOn) return;
        if (busy) {
          requestAnimationFrame(waitDone);
          return;
        }
        runAuto(path, index + 1);
      }
      waitDone();
    }, AUTO_DELAY);
  }

  function canRestoreFocus(el) {
    if (!el || el === againButton) return false;
    if (!el.isConnected || typeof el.focus !== "function") return false;
    if (el.closest("[hidden], [inert]")) return false;
    if (el.disabled || el.getAttribute("aria-disabled") === "true") return false;
    return el.tabIndex >= 0;
  }

  function focusJugA() {
    buttons.a.focus();
  }

  function restoreWinFocus() {
    var saved = winReturnFocus;
    winReturnFocus = null;
    if (canRestoreFocus(saved)) {
      saved.focus();
      return;
    }
    focusJugA();
  }

  function onWinKeydown(event) {
    if (event.key === "Escape" || event.key === "Esc") {
      event.preventDefault();
      reset();
      return;
    }
    if (event.key !== "Tab") return;
    var active = document.activeElement;
    if (!active || !win.contains(active)) {
      event.preventDefault();
      againButton.focus();
      return;
    }
    // inert keeps the rest of the page out, but one button does not hold Tab on itself.
    event.preventDefault();
  }

  function showWin(show) {
    if (show) {
      if (win.hidden) {
        winReturnFocus = document.activeElement;
        gameMain.inert = true;
        document.addEventListener("keydown", onWinKeydown);
      }
      win.hidden = false;
      winMoves.textContent = String(session.moveCount());
      againButton.focus();
      return;
    }
    if (win.hidden) return;
    win.hidden = true;
    gameMain.inert = false;
    document.removeEventListener("keydown", onWinKeydown);
    restoreWinFocus();
  }

  function finishFrame(current) {
    shown = clone(current);
    paintAmounts(shown);
    moves.textContent = String(session.moveCount());
    undo.disabled = session.moveCount() === 0;
    busy = false;
    preloadJugImages(current);
    paintSource(session.getSource());
    if (session.isWon()) {
      setStatus("winStatus");
      showWin(true);
      return;
    }
    // Кадр закрывает удачный ход: источник уже сброшен. invalid сюда не доходит.
    if (!autoOn && session.getSource() === null) setStatus("chooseFrom");
  }

  function hideMove() {
    moveLine.setAttribute("visibility", "hidden");
  }

  function showMove(from, to) {
    var startPoint = toXY(from);
    var endPoint = toXY(to);
    moveLine.setAttribute("x1", startPoint.x);
    moveLine.setAttribute("y1", startPoint.y);
    moveLine.setAttribute("x2", endPoint.x);
    moveLine.setAttribute("y2", endPoint.y);
    moveLine.setAttribute("visibility", "visible");
  }

  function animate(from, to) {
    busy = true;
    var began = performance.now();
    showMove(from, to);
    function frame(now) {
      var t = Math.min(1, (now - began) / 360);
      var pointState = {
        a: from.a + (to.a - from.a) * t,
        b: from.b + (to.b - from.b) * t,
        c: from.c + (to.c - from.c) * t
      };
      paintAmounts(frameState(from, to, t), pointState);
      if (t < 1) requestAnimationFrame(frame);
      else {
        if (session.moveCount() === 0) hideMove();
        finishFrame(to);
      }
    }
    requestAnimationFrame(frame);
  }

  document.querySelector(".jugs").addEventListener("click", function (event) {
    var button = event.target.closest("[data-jug]");
    if (!button || busy) return;
    if (autoOn) stopAuto();
    var key = button.getAttribute("data-jug");
    var before = session.getState();
    var result = session.selectJug(key);
    if (result.poured) {
      showWin(false);
      animate(before, result.state);
      return;
    }
    if (result.ok && !result.poured) {
      paintSource(session.getSource());
      setStatus(session.getSource() ? "chooseTo" : "chooseFrom");
      return;
    }
    if (result.reason === "invalid") setStatus("invalid");
  });

  undo.addEventListener("click", function () {
    if (busy) return;
    var before = session.getState();
    var result = session.undo();
    if (!result.ok) return;
    if (autoOn) stopAuto();
    showWin(false);
    animate(before, result.state);
  });

  function reset() {
    if (busy) return;
    var fromDialog = !win.hidden;
    stopAuto();
    session.reset();
    if (fromDialog) winReturnFocus = null;
    showWin(false);
    hideMove();
    finishFrame(session.getState());
    setStatus("chooseFrom");
    if (fromDialog) focusJugA();
  }

  autoButton.addEventListener("click", function () {
    if (autoOn) {
      stopAuto();
      if (!session.isWon()) setStatus("chooseFrom");
      return;
    }
    if (busy || session.isWon()) return;
    var path = solve(session.getState());
    if (!path || !path.length) {
      setStatus("autoNone");
      return;
    }
    autoOn = true;
    autoButton.textContent = ui().stop;
    var picked = session.getSource();
    if (picked) session.selectJug(picked);
    paintSource(session.getSource());
    runAuto(path, 0);
  });

  document.getElementById("reset").addEventListener("click", reset);
  document.getElementById("again").addEventListener("click", reset);
  document.getElementById("lang-ru").addEventListener("click", function () {
    chooseLanguage("ru");
  });
  document.getElementById("lang-en").addEventListener("click", function () {
    chooseLanguage("en");
  });

  drawGrid();
  drawRegion();
  hideMove();
  finishFrame(session.getState());
  renderLanguage();
  scheduleCoasterLayout();
  window.addEventListener("resize", scheduleCoasterLayout);
  window.addEventListener("load", scheduleCoasterLayout);
  ["a", "b", "c"].forEach(function (key) {
    if (jugImages[key].complete) return;
    jugImages[key].addEventListener("load", scheduleCoasterLayout);
  });
})();
