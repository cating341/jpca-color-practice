// 明度辨別測驗資料層測試 — node tests/quiz-meido-data.test.js，無框架
const assert = require("node:assert");
const path = require("path");
const pccs = require(path.join(__dirname, "..", "src", "js", "pccs-data.js"));
const quiz = require(path.join(__dirname, "..", "src", "js", "quiz-meido-data.js"));

// ---- 明度函式 ----
// 同色相（hue 8）：加白越多越亮、加黑越多越暗 → p > lt > v > dk > dkg
assert.ok(quiz.meidoOf("p", 8) > quiz.meidoOf("lt", 8), "p8 比 lt8 亮");
assert.ok(quiz.meidoOf("lt", 8) > quiz.meidoOf("v", 8), "lt8 比 v8 亮");
// 中段色調也檢查：b（明清）> v（純）> d（濁，加灰偏暗）
assert.ok(quiz.meidoOf("b", 8) > quiz.meidoOf("v", 8), "b8 比 v8 亮");
assert.ok(quiz.meidoOf("v", 8) > quiz.meidoOf("d", 8), "v8 比 d8 亮");
assert.ok(quiz.meidoOf("v", 8) > quiz.meidoOf("dk", 8), "v8 比 dk8 亮");
assert.ok(quiz.meidoOf("dk", 8) > quiz.meidoOf("dkg", 8), "dk8 比 dkg8 亮");
// 不同色相：黃比藍亮（同 v 色調）
assert.ok(quiz.meidoOf("v", 8) > quiz.meidoOf("v", 18), "v8 黃 比 v18 藍 亮");
// meidoScale10 落在 0–10
[0, 128, 255].forEach(function (l) {
  var s = quiz.meidoScale10(l);
  assert.ok(s >= 0 && s <= 10, "meidoScale10(" + l + ")=" + s + " 在 0–10");
});
assert.strictEqual(quiz.meidoScale10(255), 10, "255 → 10.0");
assert.strictEqual(quiz.meidoScale10(0), 0, "0 → 0.0");
// 環狀色相差
assert.strictEqual(quiz.hueDiff(1, 24), 1, "1↔24 環狀差 1");
assert.strictEqual(quiz.hueDiff(2, 14), 12, "2↔14 差 12");

console.log("Task 1 tests passed");
