// 配色・調和論測驗出題邏輯測試 — node tests/quiz-haishoku-data.test.js，無框架
const assert = require("node:assert");
const path = require("path");
const pccs = require(path.join(__dirname, "..", "src", "js", "pccs-data.js"));
const quiz = require(path.join(__dirname, "..", "src", "js", "quiz-haishoku-data.js"));

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- 題庫 ----
var pool = quiz.SCHEME_POOL;
var m1 = pool.filter(function (e) { return e.level === "M1"; });
var m2 = pool.filter(function (e) { return e.level === "M2"; });
assert.ok(m1.length >= 4, "M1 題庫 ≥4（實際 " + m1.length + "）");
assert.ok(m2.length >= 4, "M2 題庫 ≥4（實際 " + m2.length + "）");

pool.forEach(function (e) {
  assert.ok(e.level === "M1" || e.level === "M2", "level 合法");
  assert.ok(typeof e.name === "string" && e.name.length > 0, "name 非空");
  assert.ok(typeof e.desc === "string", e.name + " desc 為字串");
  assert.ok(Array.isArray(e.examples) && e.examples.length > 0, e.name + " examples 非空");
  e.examples.forEach(function (ex) {
    assert.ok(Array.isArray(ex.colors) && ex.colors.length >= 2, e.name + " 範例 colors ≥2");
    ex.colors.forEach(function (c) {
      assert.ok(typeof pccs.getSchemeColor(c) === "string", e.name + " 記號可解析：" + c);
    });
  });
});

// 同級 name 唯一
["M1", "M2"].forEach(function (lv) {
  var names = pool.filter(function (e) { return e.level === lv; }).map(function (e) { return e.name; });
  assert.strictEqual(new Set(names).size, names.length, lv + " 名稱唯一");
});

// ---- generateQuestion ----
function checkQ(q, expectLevel) {
  assert.ok(q.type === "A" || q.type === "B", "type A/B");
  assert.ok(q.level === "M1" || q.level === "M2", "level 合法");
  if (expectLevel) assert.strictEqual(q.level, expectLevel, "level 符合範圍");
  assert.strictEqual(q.options.length, 4, "4 選項");
  assert.ok(q.answerIndex >= 0 && q.answerIndex <= 3, "answerIndex 0–3");
  if (q.type === "A") {
    assert.ok(q.options.every(function (o) { return typeof o === "string"; }), "A 選項為名稱字串");
    assert.strictEqual(new Set(q.options).size, 4, "A 四名稱相異");
    assert.strictEqual(q.options[q.answerIndex], q.schemeName, "A 正解名一致");
    var lvNames = new Set(pool.filter(function (e) { return e.level === q.level; }).map(function (e) { return e.name; }));
    q.options.forEach(function (o) { assert.ok(lvNames.has(o), "A 選項同級：" + o); });
  } else {
    assert.ok(q.options.every(function (o) { return o && Array.isArray(o.colors); }), "B 選項為配色");
    var keys = q.options.map(function (o) { return o.colors.join(","); });
    assert.strictEqual(new Set(keys).size, 4, "B 四配色相異");
    assert.strictEqual(q.options[q.answerIndex], q.displayExample, "B 正解配色一致");
  }
}

for (var s = 1; s <= 60; s++) {
  checkQ(quiz.generateQuestion("all", mulberry32(s)));
  checkQ(quiz.generateQuestion("M1", mulberry32(s + 1000)), "M1");
  checkQ(quiz.generateQuestion("M2", mulberry32(s + 2000)), "M2");
}

// all 模式 M1、M2 皆會出現
var seenLv = {};
for (var s2 = 1; s2 <= 80; s2++) { seenLv[quiz.generateQuestion("all", mulberry32(s2 * 3 + 1)).level] = true; }
assert.ok(seenLv.M1 && seenLv.M2, "all 模式 M1、M2 皆出現");

// 種子化可重現
assert.deepStrictEqual(
  quiz.generateQuestion("all", mulberry32(42)),
  quiz.generateQuestion("all", mulberry32(42)),
  "同 seed 產生同一題"
);

// 病態 rng（常數）仍回傳合法題目 — 0 走 type A、0.6 走 type B，兩條路徑都驗
checkQ(quiz.generateQuestion("all", function () { return 0; }));
checkQ(quiz.generateQuestion("all", function () { return 0.6; }));

console.log("quiz-haishoku-data tests passed");
