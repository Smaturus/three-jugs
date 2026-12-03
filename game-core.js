/* Pure Three Decanters logic: closed system a + b + c = 8, pours, solve, session. */
(function (root) {
  var CAP = { a: 8, b: 5, c: 3 };
  var START = { a: 8, b: 0, c: 0 };
  var CORNER = {
    a: { x: 200, y: 36.7 },
    b: { x: 352, y: 300 },
    c: { x: 48, y: 300 }
  };

  // Путь к WebP графина по ключу a/b/c и текущему объёму в литрах.
  function jugImagePath(key, amount) {
    return "assets/english-club/jug" + CAP[key] + "_" + amount + ".webp";
  }

  function clone(state) {
    return { a: state.a, b: state.b, c: state.c };
  }

  // Pour between jugs. Same jug or zero amount returns null (not a valid move).
  function pour(state, from, to) {
    if (!state || (from !== "a" && from !== "b" && from !== "c")) return null;
    if (to !== "a" && to !== "b" && to !== "c") return null;
    if (from === to) return null;
    if (typeof state[from] !== "number" || typeof state[to] !== "number") return null;
    var amount = Math.min(state[from], CAP[to] - state[to]);
    if (amount <= 0) return null;
    var next = clone(state);
    next[from] -= amount;
    next[to] += amount;
    return next;
  }

  function isWin(state) {
    if (!state) return false;
    return state.a === 4 && state.b === 4 && state.c === 0;
  }

  function solve(from) {
    if (!from) return null;
    function key(item) {
      return item.a + "," + item.b + "," + item.c;
    }
    var queue = [{ state: from, path: [] }];
    var seen = {};
    seen[key(from)] = true;
    var keys = ["a", "b", "c"];
    while (queue.length) {
      var item = queue.shift();
      if (isWin(item.state)) return item.path;
      keys.forEach(function (fromJug) {
        keys.forEach(function (toJug) {
          var next = pour(item.state, fromJug, toJug);
          if (!next || seen[key(next)]) return;
          seen[key(next)] = true;
          queue.push({
            state: next,
            path: item.path.concat([[fromJug, toJug]])
          });
        });
      });
    }
    return null;
  }

  function toXY(state) {
    return {
      x: (state.a * CORNER.a.x + state.b * CORNER.b.x + state.c * CORNER.c.x) / 8,
      y: (state.a * CORNER.a.y + state.b * CORNER.b.y + state.c * CORNER.c.y) / 8
    };
  }

  // Кадр переливания: целые литры между двумя графинами, сумма как у начала.
  function frameState(from, to, t) {
    if (!from || !to) return null;
    if (typeof from.a !== "number" || typeof from.b !== "number" || typeof from.c !== "number") return null;
    if (typeof to.a !== "number" || typeof to.b !== "number" || typeof to.c !== "number") return null;
    if (typeof t !== "number" || t !== t) return null;
    if (t < 0) t = 0;
    if (t > 1) t = 1;

    var keys = ["a", "b", "c"];
    var changed = [];
    keys.forEach(function (key) {
      if (from[key] !== to[key]) changed.push(key);
    });
    if (changed.length !== 2) return null;

    var src = null;
    var dst = null;
    changed.forEach(function (key) {
      if (to[key] < from[key]) src = key;
      else dst = key;
    });
    if (src === null || dst === null || !(to[dst] > from[dst])) return null;
    if (t === 0) return clone(from);
    if (t === 1) return clone(to);

    var volume = to[dst] - from[dst];
    var moved = Math.round(volume * t);
    if (moved < 0) moved = 0;
    if (moved > volume) moved = volume;
    var next = clone(from);
    next[src] -= moved;
    next[dst] += moved;
    return next;
  }

  function resolveLang(queryLang, storedLang) {
    if (queryLang === "en" || queryLang === "ru") return queryLang;
    if (storedLang === "en" || storedLang === "ru") return storedLang;
    return "ru";
  }

  function normalizeLang(next) {
    if (next === "en" || next === "ru") return next;
    return null;
  }

  /**
   * Pure session: moves, undo, reset, win lock — no DOM.
   * Mirrors UI rules: after win, further pours are rejected.
   */
  function createSession(initial) {
    var state = clone(initial || START);
    var history = [];
    var lang = "ru";
    var source = null;

    function getState() {
      return clone(state);
    }

    function getHistory() {
      return history.map(clone);
    }

    function moveCount() {
      return history.length;
    }

    function isWon() {
      return isWin(state);
    }

    function getSource() {
      return source;
    }

    function setSource(next) {
      if (next !== null && next !== "a" && next !== "b" && next !== "c") return source;
      source = next;
      return source;
    }

    function getLang() {
      return lang;
    }

    function setLang(next) {
      var normalized = normalizeLang(next);
      if (!normalized) return lang;
      lang = normalized;
      return lang;
    }

    function tryPour(from, to) {
      if (isWin(state)) {
        return { ok: false, reason: "won", state: clone(state) };
      }
      var next = pour(state, from, to);
      if (!next) {
        return { ok: false, reason: "invalid", state: clone(state) };
      }
      history.push(clone(state));
      state = next;
      source = null;
      return { ok: true, reason: null, state: clone(state) };
    }

    function selectJug(key) {
      if (isWin(state)) {
        return { ok: false, reason: "won", source: source, poured: false, state: clone(state) };
      }
      if (key !== "a" && key !== "b" && key !== "c") {
        return { ok: false, reason: "invalid", source: source, poured: false, state: clone(state) };
      }
      if (!source) {
        source = key;
        return { ok: true, reason: null, source: source, poured: false, state: clone(state) };
      }
      if (source === key) {
        source = null;
        return { ok: true, reason: null, source: null, poured: false, state: clone(state) };
      }
      var result = tryPour(source, key);
      return {
        ok: result.ok,
        reason: result.reason,
        source: source,
        poured: result.ok,
        state: result.state
      };
    }

    function undo() {
      if (!history.length) {
        return { ok: false, reason: "empty", state: clone(state) };
      }
      state = history.pop();
      source = null;
      return { ok: true, reason: null, state: clone(state) };
    }

    function reset() {
      history = [];
      state = clone(START);
      source = null;
      return { ok: true, state: clone(state) };
    }

    return {
      getState: getState,
      getHistory: getHistory,
      moveCount: moveCount,
      isWon: isWon,
      getSource: getSource,
      setSource: setSource,
      getLang: getLang,
      setLang: setLang,
      tryPour: tryPour,
      selectJug: selectJug,
      undo: undo,
      reset: reset
    };
  }

  var api = {
    CAP: CAP,
    START: START,
    CORNER: CORNER,
    jugImagePath: jugImagePath,
    clone: clone,
    pour: pour,
    isWin: isWin,
    solve: solve,
    toXY: toXY,
    frameState: frameState,
    resolveLang: resolveLang,
    normalizeLang: normalizeLang,
    createSession: createSession
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.ThreeJugsCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
