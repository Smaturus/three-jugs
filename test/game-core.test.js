var test = require("node:test");
var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var game = require("../game-core.js");
var page = require("../game.js");

test("initial capacities and start state", function () {
  assert.equal(game.CAP.a, 8);
  assert.equal(game.CAP.b, 5);
  assert.equal(game.CAP.c, 3);
  assert.deepEqual(game.START, { a: 8, b: 0, c: 0 });
  assert.deepEqual(game.START, { a: game.CAP.a, b: 0, c: 0 });
});

test("valid and invalid pours", function () {
  assert.equal(game.pour(game.START, "a", "a"), null);
  assert.equal(game.pour(game.START, "b", "a"), null);
  assert.deepEqual(game.pour(game.START, "a", "b"), { a: 3, b: 5, c: 0 });
  assert.equal(game.pour({ a: 8, b: 5, c: 0 }, "a", "b"), null);
  assert.deepEqual(game.pour({ a: 3, b: 5, c: 0 }, "b", "c"), { a: 3, b: 2, c: 3 });
});

test("pour preserves total liquid volume", function () {
  var validPour = game.pour(game.START, "a", "b");
  assert.equal(validPour.a + validPour.b + validPour.c, 8);

  var path = game.solve(game.START);
  var state = game.START;
  path.forEach(function (move) {
    state = game.pour(state, move[0], move[1]);
    assert.equal(state.a + state.b + state.c, 8);
  });
});

test("win detection", function () {
  assert.equal(game.isWin({ a: 4, b: 4, c: 0 }), true);
  assert.equal(game.isWin(game.START), false);
  assert.equal(game.isWin({ a: 5, b: 3, c: 0 }), false);
  assert.equal(game.isWin(null), false);
});

test("solve finds a valid path to the win state", function () {
  var path = game.solve(game.START);
  assert.ok(Array.isArray(path));
  assert.ok(path.length > 0);

  var state = game.START;
  path.forEach(function (move) {
    var next = game.pour(state, move[0], move[1]);
    assert.ok(next, "solve returned an invalid pour");
    state = next;
  });
  assert.equal(game.isWin(state), true);
});

test("solve returns empty path for an already won state", function () {
  assert.deepEqual(game.solve({ a: 4, b: 4, c: 0 }), []);
});

test("pour rejects invalid parameters", function () {
  assert.equal(game.pour(null, "a", "b"), null);
  assert.equal(game.pour(game.START, "x", "b"), null);
  assert.equal(game.pour(game.START, "a", "z"), null);
  assert.equal(game.pour({ a: "8", b: 0, c: 0 }, "a", "b"), null);
  assert.equal(game.pour(game.START, undefined, "b"), null);
});

test("toXY maps start and goal to finite coordinates", function () {
  var startPoint = game.toXY(game.START);
  var goalPoint = game.toXY({ a: 4, b: 4, c: 0 });
  assert.equal(typeof startPoint.x, "number");
  assert.equal(typeof startPoint.y, "number");
  assert.ok(Number.isFinite(startPoint.x));
  assert.ok(Number.isFinite(goalPoint.y));
  assert.deepEqual(startPoint, game.CORNER.a);
});

test("clone returns an independent copy", function () {
  var original = { a: 1, b: 2, c: 5 };
  var copy = game.clone(original);
  assert.deepEqual(copy, original);
  copy.a = 9;
  assert.equal(original.a, 1);
});

test("resolveLang prefers query, then stored, then Russian default", function () {
  assert.equal(game.resolveLang("en", "ru"), "en");
  assert.equal(game.resolveLang("ru", "en"), "ru");
  assert.equal(game.resolveLang(null, "en"), "en");
  assert.equal(game.resolveLang("de", "ru"), "ru");
  assert.equal(game.resolveLang(null, null), "ru");
  assert.equal(game.resolveLang("fr", "es"), "ru");
});

test("normalizeLang accepts only en and ru", function () {
  assert.equal(game.normalizeLang("en"), "en");
  assert.equal(game.normalizeLang("ru"), "ru");
  assert.equal(game.normalizeLang("de"), null);
  assert.equal(game.normalizeLang(null), null);
});

test("session applies valid moves and rejects invalid ones", function () {
  var session = game.createSession();
  assert.deepEqual(session.getState(), game.START);
  assert.equal(session.moveCount(), 0);

  var bad = session.tryPour("a", "a");
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, "invalid");
  assert.equal(session.moveCount(), 0);

  var good = session.tryPour("a", "b");
  assert.equal(good.ok, true);
  assert.deepEqual(good.state, { a: 3, b: 5, c: 0 });
  assert.equal(session.moveCount(), 1);
  assert.deepEqual(session.getState(), { a: 3, b: 5, c: 0 });
});

test("session selectJug handles source toggle and pour", function () {
  var session = game.createSession();
  var picked = session.selectJug("a");
  assert.equal(picked.source, "a");
  assert.deepEqual(picked.state, game.START);
  picked.state.a = 0;
  assert.deepEqual(session.getState(), game.START);

  var cleared = session.selectJug("a");
  assert.equal(cleared.source, null);
  assert.deepEqual(cleared.state, game.START);

  session.selectJug("a");
  var poured = session.selectJug("b");
  assert.equal(poured.ok, true);
  assert.equal(poured.poured, true);
  assert.deepEqual(poured.state, { a: 3, b: 5, c: 0 });
  assert.deepEqual(session.getState(), { a: 3, b: 5, c: 0 });
  assert.deepEqual(session.getHistory(), [{ a: 8, b: 0, c: 0 }]);

  session.setSource("a");
  var invalid = session.selectJug("b");
  assert.equal(invalid.ok, false);
  assert.equal(invalid.reason, "invalid");
  assert.deepEqual(invalid.state, { a: 3, b: 5, c: 0 });

  var badKey = session.selectJug("x");
  assert.equal(badKey.ok, false);
  assert.deepEqual(badKey.state, { a: 3, b: 5, c: 0 });
  assert.equal(session.setSource("z"), "a");
  assert.equal(session.setSource(null), null);
});

test("session undo and reset restore state", function () {
  var session = game.createSession();
  session.tryPour("a", "b");
  session.tryPour("b", "c");
  assert.equal(session.moveCount(), 2);

  var undone = session.undo();
  assert.equal(undone.ok, true);
  assert.deepEqual(undone.state, { a: 3, b: 5, c: 0 });
  assert.equal(session.moveCount(), 1);

  var reset = session.reset();
  assert.deepEqual(reset.state, game.START);
  assert.equal(session.moveCount(), 0);
  assert.equal(session.getSource(), null);
  assert.equal(session.undo().ok, false);
});

test("session language switching", function () {
  var session = game.createSession();
  assert.equal(session.getLang(), "ru");
  assert.equal(session.setLang("en"), "en");
  assert.equal(session.getLang(), "en");
  assert.equal(session.setLang("de"), "en");
  assert.equal(session.setLang("ru"), "ru");
});

test("session blocks moves after win and reports completion", function () {
  var session = game.createSession({ a: 4, b: 4, c: 0 });
  assert.equal(session.isWon(), true);

  var blocked = session.tryPour("a", "c");
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "won");
  assert.equal(session.moveCount(), 0);

  var selectBlocked = session.selectJug("a");
  assert.equal(selectBlocked.ok, false);
  assert.equal(selectBlocked.reason, "won");
  assert.deepEqual(selectBlocked.state, { a: 4, b: 4, c: 0 });
});

test("session can reach win through solve path", function () {
  var session = game.createSession();
  var path = game.solve(session.getState());
  path.forEach(function (move) {
    var result = session.tryPour(move[0], move[1]);
    assert.equal(result.ok, true);
  });
  assert.equal(session.isWon(), true);
  assert.ok(session.moveCount() > 0);
  assert.equal(session.tryPour("a", "b").reason, "won");
});

test("solve returns null when no solution exists from a broken state", function () {
  assert.equal(game.solve({ a: 7, b: 0, c: 0 }), null);
});

test("frameState shows whole liters that still sum to 8", function () {
  var from = { a: 8, b: 0, c: 0 };
  var to = { a: 3, b: 5, c: 0 };
  assert.deepEqual(game.frameState(from, to, 0), { a: 8, b: 0, c: 0 });
  assert.deepEqual(game.frameState(from, to, 0.1), { a: 7, b: 1, c: 0 });
  assert.deepEqual(game.frameState(from, to, 0.5), { a: 5, b: 3, c: 0 });
  assert.deepEqual(game.frameState(from, to, 1), { a: 3, b: 5, c: 0 });

  var path = game.solve(game.START);
  assert.equal(path.length, 7);

  var state = game.START;
  path.forEach(function (move) {
    var next = game.pour(state, move[0], move[1]);
    assert.ok(next);
    var step;
    for (step = 0; step <= 20; step++) {
      var t = step / 20;
      var frame = game.frameState(state, next, t);
      assert.ok(frame);
      assert.equal(frame.a + frame.b + frame.c, 8);
      ["a", "b", "c"].forEach(function (key) {
        assert.equal(Number.isInteger(frame[key]), true);
        assert.ok(frame[key] >= 0);
        assert.ok(frame[key] <= game.CAP[key]);
      });
      if (t === 0) assert.deepEqual(frame, state);
      if (t === 1) assert.deepEqual(frame, next);
    }
    state = next;
  });
});

test("solve returns an optimal 7-move path from START", function () {
  var path = game.solve(game.START);
  assert.equal(path.length, 7);

  var state = game.START;
  path.forEach(function (move) {
    var next = game.pour(state, move[0], move[1]);
    assert.ok(next, "each optimal move must be a successful pour");
    state = next;
  });
  assert.equal(game.isWin(state), true);

  var invalidPath = [
    ["a", "b"],
    ["a", "c"],
    ["b", "a"],
    ["c", "b"],
    ["a", "c"],
    ["b", "a"],
    ["c", "b"]
  ];
  assert.equal(invalidPath.length, 7);
  var broken = game.START;
  var finished = true;
  invalidPath.forEach(function (move) {
    var next = game.pour(broken, move[0], move[1]);
    if (!next) {
      finished = false;
      return;
    }
    broken = next;
  });
  assert.equal(finished && game.isWin(broken), false);
});

test("reachable states from START and solve coverage", function () {
  var total = game.START.a + game.START.b + game.START.c;
  assert.equal(total, 8);

  var legal = [];
  var b;
  var c;
  for (c = 0; c <= game.CAP.c; c += 1) {
    for (b = 0; b <= game.CAP.b; b += 1) {
      var a = total - b - c;
      if (a >= 0 && a <= game.CAP.a) {
        legal.push({ a: a, b: b, c: c });
      }
    }
  }
  assert.equal(legal.length, 24);

  function stateKey(item) {
    return item.a + "," + item.b + "," + item.c;
  }

  var keys = ["a", "b", "c"];
  var queue = [game.START];
  var reachable = {};
  reachable[stateKey(game.START)] = game.START;
  while (queue.length) {
    var current = queue.shift();
    keys.forEach(function (fromJug) {
      keys.forEach(function (toJug) {
        var next = game.pour(current, fromJug, toJug);
        if (!next) return;
        var key = stateKey(next);
        if (reachable[key]) return;
        reachable[key] = next;
        queue.push(next);
      });
    });
  }

  var reachableList = Object.keys(reachable).map(function (key) {
    return reachable[key];
  });
  assert.equal(reachableList.length, 16);

  reachableList.forEach(function (state) {
    assert.equal(state.a + state.b + state.c, 8);
    assert.ok(state.a >= 0 && state.a <= game.CAP.a);
    assert.ok(state.b >= 0 && state.b <= game.CAP.b);
    assert.ok(state.c >= 0 && state.c <= game.CAP.c);
  });

  var expectedUnreachable = [
    { a: 2, b: 4, c: 2 },
    { a: 3, b: 3, c: 2 },
    { a: 3, b: 4, c: 1 },
    { a: 4, b: 2, c: 2 },
    { a: 4, b: 3, c: 1 },
    { a: 5, b: 1, c: 2 },
    { a: 5, b: 2, c: 1 },
    { a: 6, b: 1, c: 1 }
  ];
  var unreachable = legal.filter(function (state) {
    return !reachable[stateKey(state)];
  });
  assert.equal(unreachable.length, 8);
  assert.deepEqual(
    unreachable.map(stateKey).sort(),
    expectedUnreachable.map(stateKey).sort()
  );

  reachableList.forEach(function (state) {
    var path = game.solve(state);
    assert.notEqual(path, null);
    if (game.isWin(state)) {
      assert.deepEqual(path, []);
      return;
    }
    assert.ok(path.length > 0);
    var walk = { a: state.a, b: state.b, c: state.c };
    path.forEach(function (move) {
      walk = game.pour(walk, move[0], move[1]);
      assert.ok(walk);
    });
    assert.equal(game.isWin(walk), true);
  });
});

test("jugImagePath points to existing WebP files while PNG sources remain", function () {
  var checked = 0;
  ["a", "b", "c"].forEach(function (key) {
    var amount;
    for (amount = 0; amount <= game.CAP[key]; amount += 1) {
      var relative = game.jugImagePath(key, amount);
      assert.equal(relative.slice(-5), ".webp", relative);
      var absolute = path.join(__dirname, "..", relative);
      assert.equal(fs.existsSync(absolute), true, relative);
      var pngAbsolute = path.join(__dirname, "..", relative.replace(/\.webp$/, ".png"));
      assert.equal(fs.existsSync(pngAbsolute), true, pngAbsolute);
      checked += 1;
    }
  });
  assert.equal(checked, 19);
});

test("urgent jug images from the start follow one pour and its frames", function () {
  var paths = page.urgentJugImagePaths(game.START).slice().sort();
  assert.deepEqual(paths, [
    "assets/english-club/jug3_0.webp",
    "assets/english-club/jug3_1.webp",
    "assets/english-club/jug3_2.webp",
    "assets/english-club/jug3_3.webp",
    "assets/english-club/jug5_0.webp",
    "assets/english-club/jug5_1.webp",
    "assets/english-club/jug5_2.webp",
    "assets/english-club/jug5_3.webp",
    "assets/english-club/jug5_4.webp",
    "assets/english-club/jug5_5.webp",
    "assets/english-club/jug8_3.webp",
    "assets/english-club/jug8_4.webp",
    "assets/english-club/jug8_5.webp",
    "assets/english-club/jug8_6.webp",
    "assets/english-club/jug8_7.webp",
    "assets/english-club/jug8_8.webp"
  ]);
  var state = game.START;
  var sawColdJug = false;
  game.solve(game.START).forEach(function (move) {
    state = game.pour(state, move[0], move[1]);
    if (page.urgentJugImagePaths(state).indexOf("assets/english-club/jug8_1.webp") !== -1) {
      sawColdJug = true;
    }
  });
  assert.equal(sawColdJug, true);
});
