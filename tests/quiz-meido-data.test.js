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

// ---- 出題 ----
// 種子 PRNG（LCG）：相同種子 → 相同序列（可重現測試；勿用常數 rng，混合色相題需要變化值）
function mkRng(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 四色的環狀色相跨度（涵蓋四色的最小弧寬）
function hueSpan(hues) {
  var sorted = hues.slice().sort(function (a, b) { return a - b; });
  var maxGap = 24 - (sorted[sorted.length - 1] - sorted[0]); // 跨 1↔24 的環狀間隙
  for (var i = 1; i < sorted.length; i++) maxGap = Math.max(maxGap, sorted[i] - sorted[i - 1]);
  return 24 - maxGap;
}

function assertValidQuestion(q, label) {
  assert.ok(q.mode === "mixed" || q.mode === "similar", label + "：mode 合法");
  assert.ok(q.ask === "highest" || q.ask === "lowest", label + "：ask 合法");
  assert.strictEqual(q.colors.length, 4, label + "：4 色");
  var keys = q.colors.map(function (c) { return c.toneId + ":" + c.hueNum; });
  assert.strictEqual(new Set(keys).size, 4, label + "：4 色 (色調,色相) 互異");
  assert.ok(q.answerIndex >= 0 && q.answerIndex <= 3, label + "：answerIndex 0–3");
  // answerIndex 為真正極值（依 ask 重新計算 meidoOf 驗證）
  var lumas = q.colors.map(function (c) { return quiz.meidoOf(c.toneId, c.hueNum); });
  var extreme = lumas[0], xi = 0;
  for (var i = 1; i < 4; i++) {
    var better = q.ask === "highest" ? lumas[i] > extreme : lumas[i] < extreme;
    if (better) { extreme = lumas[i]; xi = i; }
  }
  assert.strictEqual(q.answerIndex, xi, label + "：answerIndex 指向" + (q.ask === "highest" ? "最亮" : "最暗"));
  // 色相條件
  var hues = q.colors.map(function (c) { return c.hueNum; });
  if (q.mode === "similar") {
    assert.ok(hueSpan(hues) <= 2 * quiz.SIMILAR_HUE_WINDOW,
      label + "：similar 色相跨度 ≤ " + (2 * quiz.SIMILAR_HUE_WINDOW));
  } else {
    for (var a = 0; a < 4; a++)
      for (var b = a + 1; b < 4; b++)
        assert.ok(quiz.hueDiff(hues[a], hues[b]) >= quiz.MIXED_MIN_HUE_DIFF,
          label + "：mixed 兩兩色相差 ≥ " + quiz.MIXED_MIN_HUE_DIFF);
  }
}

// 可重現：相同種子 → 相同題目
var qa = quiz.generateQuestion(mkRng(123));
var qb = quiz.generateQuestion(mkRng(123));
assert.deepStrictEqual(qa, qb, "相同種子產生相同題目");
assertValidQuestion(qa, "種子123");

// 大量出題皆合法；統計題型分佈與門檻達成率
var modeCount = { mixed: 0, similar: 0 };
var gapOk = 0, N = 2000;
var rng = mkRng(98765);
for (var t = 0; t < N; t++) {
  var q = quiz.generateQuestion(rng);
  assertValidQuestion(q, "第 " + t + " 題");
  modeCount[q.mode]++;
  var ls = q.colors.map(function (c) { return quiz.meidoOf(c.toneId, c.hueNum); });
  var ai = q.answerIndex, second = null;
  for (var j = 0; j < 4; j++) {
    if (j === ai) continue;
    if (second === null || (q.ask === "highest" ? ls[j] > ls[second] : ls[j] < ls[second])) second = j;
  }
  if (Math.abs(ls[ai] - ls[second]) >= quiz.MIN_MEIDO_GAP) gapOk++;
}
assert.ok(modeCount.mixed > 0 && modeCount.similar > 0,
  "兩種題型都出現（mixed=" + modeCount.mixed + ", similar=" + modeCount.similar + "）");
assert.ok(gapOk / N >= 0.95,
  "≥95% 題目達明度差門檻（實際 " + (gapOk / N * 100).toFixed(1) + "%）");

// 保底二：病態 rng（恆回傳 0）→ 仍回傳非 null、4 色相異、answerIndex 為真正極值
// （此保底僅保證可作答，不保證符合 mode 色相條件，故不套用 assertValidQuestion）
var qFallback = quiz.generateQuestion(function () { return 0; });
assert.strictEqual(qFallback.colors.length, 4, "保底：4 色");
assert.strictEqual(new Set(qFallback.colors.map(function (c) { return c.toneId + ":" + c.hueNum; })).size, 4,
  "保底：4 色互異");
(function () {
  var ls = qFallback.colors.map(function (c) { return quiz.meidoOf(c.toneId, c.hueNum); });
  var xi = 0;
  for (var i = 1; i < 4; i++) {
    if (qFallback.ask === "highest" ? ls[i] > ls[xi] : ls[i] < ls[xi]) xi = i;
  }
  assert.strictEqual(qFallback.answerIndex, xi, "保底：answerIndex 為真正極值");
})();

console.log("Task 2 tests passed");
