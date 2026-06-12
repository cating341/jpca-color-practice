// Munsell 測驗出題邏輯測試 — node tests/quiz-munsell-data.test.js，無框架
const assert = require("node:assert");
const path = require("path");
const quiz = require(path.join(__dirname, "..", "src", "js", "quiz-munsell-data.js"));

// 種子化 PRNG（mulberry32），供可重現測試
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- 基本結構 ----
for (var s = 1; s <= 50; s++) {
  var q = quiz.generateQuestion(mulberry32(s));
  assert.ok(q.type === "A" || q.type === "B", "type 為 A 或 B（seed " + s + "）");
  assert.strictEqual(q.items.length, 4, "4 個選項（seed " + s + "）");
  assert.ok(q.answerIndex >= 0 && q.answerIndex <= 3, "answerIndex 0–3（seed " + s + "）");
  // 4 個選項相異（以 pccs 記號判定）
  var marks = q.items.map(function (it) { return it.pccs; });
  assert.strictEqual(new Set(marks).size, 4, "4 選項相異（seed " + s + "）");
  // 4 個選項兩兩色差達門檻（含正解；保證每題都可視覺辨別、無重複色卡）
  for (var x = 0; x < q.items.length; x++) {
    for (var y = x + 1; y < q.items.length; y++) {
      assert.ok(
        quiz.colorDist(quiz.colorOf(q.items[x]), quiz.colorOf(q.items[y])) >= quiz.MIN_COLOR_DIST,
        "選項兩兩色差達門檻（seed " + s + "）"
      );
    }
  }
}

// ---- 種子化可重現 ----
var qa = quiz.generateQuestion(mulberry32(123));
var qb = quiz.generateQuestion(mulberry32(123));
assert.deepStrictEqual(qa, qb, "同 seed 產生同一題");

// ---- 病態 rng（常數）仍回傳合法題目 ----
var qc = quiz.generateQuestion(function () { return 0; });
assert.strictEqual(qc.items.length, 4, "常數 rng 仍 4 選項");
assert.ok(qc.answerIndex >= 0 && qc.answerIndex <= 3, "常數 rng answerIndex 合法");
assert.strictEqual(new Set(qc.items.map(function (it) { return it.pccs; })).size, 4, "常數 rng 4 選項相異");
// 保底四元組的顏色須兩兩達色差門檻（鎖定不變量：MUNSELL_REF 若被重排，此測試會提醒）
for (var a = 0; a < qc.items.length; a++) {
  for (var b = a + 1; b < qc.items.length; b++) {
    assert.ok(
      quiz.colorDist(quiz.colorOf(qc.items[a]), quiz.colorOf(qc.items[b])) >= quiz.MIN_COLOR_DIST,
      "保底四元組兩兩色差達門檻"
    );
  }
}

console.log("quiz-munsell-data tests passed");
