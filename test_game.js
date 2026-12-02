var assert = require('assert');
var game = require('./game.js');

assert.strictEqual(game.CAP.a, 8);
assert.strictEqual(game.CAP.b, 5);
assert.strictEqual(game.CAP.c, 3);
assert.deepStrictEqual(game.START, { a: game.CAP.a, b: 0, c: 0 });

assert.strictEqual(game.pour(game.START, 'a', 'a'), null);
assert.strictEqual(game.pour(game.START, 'b', 'a'), null);
assert.deepStrictEqual(game.pour(game.START, 'a', 'b'), { a: 3, b: 5, c: 0 });
var validPour = game.pour(game.START, 'a', 'b');
assert.strictEqual(validPour.a + validPour.b + validPour.c, 8);
assert.strictEqual(game.pour({ a: 8, b: 5, c: 0 }, 'a', 'b'), null);
assert.deepStrictEqual(game.pour({ a: 3, b: 5, c: 0 }, 'b', 'c'), { a: 3, b: 2, c: 3 });    
assert.strictEqual(game.isWin({ a: 4, b: 4, c: 0 }), true);
assert.strictEqual(game.isWin(game.START), false);

var path = game.solve(game.START);
assert(Array.isArray(path));
assert(path.length > 0);
var state = game.START;
path.forEach(function (move) {
  var next = game.pour(state, move[0], move[1]);
  assert(next, 'solve returned an invalid pour');
  state = next;
});
assert.strictEqual(game.isWin(state), true);
assert.strictEqual(game.solve({ a: 4, b: 4, c: 0 }).length, 0);