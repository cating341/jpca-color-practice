# 明度辨別測驗（亮度辨別）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增一個明度辨別測驗頁 `quiz-meido.html`，四選一選出明度最高／最低，含混合色相與類似色系兩種題型、連續答對計數。

**Architecture:** 鏡像清濁度測驗的三層——`quiz-meido-data.js`（明度函式＋出題邏輯，Node 測試保護）→ `quiz-meido.js`（DOM 渲染互動）→ `quiz-meido.html`／`quiz-meido.css`。明度真值＝色塊顯示色的 Rec.601 luma。

**Tech Stack:** Vanilla HTML/CSS/JS（無框架、無 build step）、Node 內建 `assert`。

設計來源：`docs/superpowers/specs/2026-06-11-meido-quiz-design.md`。

---

## File Structure

| 檔案 | 責任 |
|---|---|
| `src/js/quiz-meido-data.js`（新增） | 明度函式 `meidoOf`/`meidoScale10`、出題 `generateQuestion`、參數常數；Node 匯出供測試。 |
| `tests/quiz-meido-data.test.js`（新增） | 明度函式合理性、出題合法性、可重現、兩題型分佈、門檻達成率。 |
| `src/quiz-meido.html`（新增） | 頁面骨架，載入 pccs-data → quiz-meido-data → quiz-meido.js。 |
| `src/js/quiz-meido.js`（新增） | 渲染與互動：出題、選取、公布、連續答對。 |
| `src/css/quiz-meido.css`（新增） | 測驗版面（比照 quiz-seidaku.css，標籤改 `.meido-tag`）。 |
| `src/index.html`（修改） | 新增第 5 張卡片「明度辨別測驗」。 |

---

## Task 1: 明度函式與出題參數

**Files:**
- Create: `src/js/quiz-meido-data.js`
- Test: `tests/quiz-meido-data.test.js`

- [ ] **Step 1: 建立 `tests/quiz-meido-data.test.js`（明度函式測試）**

```javascript
// 明度辨別測驗資料層測試 — node tests/quiz-meido-data.test.js，無框架
const assert = require("node:assert");
const path = require("path");
const pccs = require(path.join(__dirname, "..", "src", "js", "pccs-data.js"));
const quiz = require(path.join(__dirname, "..", "src", "js", "quiz-meido-data.js"));

// ---- 明度函式 ----
// 同色相（hue 8）：加白越多越亮、加黑越多越暗 → p > lt > v > dk > dkg
assert.ok(quiz.meidoOf("p", 8) > quiz.meidoOf("lt", 8), "p8 比 lt8 亮");
assert.ok(quiz.meidoOf("lt", 8) > quiz.meidoOf("v", 8), "lt8 比 v8 亮");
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
```

- [ ] **Step 2: 執行測試確認失敗**

Run: `node tests/quiz-meido-data.test.js`
Expected: FAIL — `Cannot find module '.../quiz-meido-data.js'`

- [ ] **Step 3: 建立 `src/js/quiz-meido-data.js`（明度函式＋參數＋匯出）**

```javascript
// 明度辨別測驗 — 純邏輯，不碰 DOM
// 瀏覽器：以 <script> 載入（需先載入 pccs-data.js）；Node：可 require（測試用）

// 取得 PCCS 資料（Node：require；瀏覽器：pccs-data.js 已定義全域變數）
var _pccs = (typeof module !== "undefined" && module.exports)
  ? require("./pccs-data.js")
  : { PCCS_TONES: PCCS_TONES, hexToRgb: hexToRgb, getColor: getColor };

// ---- 明度（感知亮度）----

// 色塊顯示色的 Rec.601 luma（0–255）作為明度真值
function meidoOf(toneId, hueNum) {
  var rgb = _pccs.hexToRgb(_pccs.getColor(toneId, hueNum));
  return 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
}

// 換算為 0–10 明度值（公布時顯示，保留 1 位小數）
function meidoScale10(luma) {
  return Math.round(luma / 255 * 10 * 10) / 10;
}

// ---- 出題參數 ----
var ALL_TONE_IDS = _pccs.PCCS_TONES.map(function (t) { return t.id; }); // 12 色調
var SIMILAR_HUE_WINDOW = 2;   // 類似色系：色相落在基準 ±2 環狀窗
var MIXED_MIN_HUE_DIFF = 4;   // 混合色相：兩兩色相環狀差 ≥4
var MIN_MEIDO_GAP = 24;       // 答案與第二名明度差下限（0–255）
var MAX_RESAMPLE = 200;       // 單題重抽上限（防禦）

// 環狀色相差（1–24）
function hueDiff(a, b) {
  var d = Math.abs(a - b);
  return Math.min(d, 24 - d);
}

// ---- Node 匯出（測試用；瀏覽器中此區塊不執行） ----
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    meidoOf: meidoOf,
    meidoScale10: meidoScale10,
    hueDiff: hueDiff,
    SIMILAR_HUE_WINDOW: SIMILAR_HUE_WINDOW,
    MIXED_MIN_HUE_DIFF: MIXED_MIN_HUE_DIFF,
    MIN_MEIDO_GAP: MIN_MEIDO_GAP
  };
}
```

- [ ] **Step 4: 執行測試確認通過**

Run: `node tests/quiz-meido-data.test.js`
Expected: PASS（輸出 `Task 1 tests passed`）

- [ ] **Step 5: Commit**

```bash
git add src/js/quiz-meido-data.js tests/quiz-meido-data.test.js
git commit -m "feat: add meido (lightness) functions and quiz params"
```

---

## Task 2: 出題 generateQuestion

**Files:**
- Modify: `src/js/quiz-meido-data.js`（在 Node 匯出區塊之前插入 `generateQuestion`，並加入匯出）
- Test: `tests/quiz-meido-data.test.js`（檔尾新增出題測試）

- [ ] **Step 1: 在 `tests/quiz-meido-data.test.js` 檔尾新增出題測試**

在 `console.log("Task 1 tests passed");` 之後加入：

```javascript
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

console.log("Task 2 tests passed");
```

- [ ] **Step 2: 執行測試確認失敗**

Run: `node tests/quiz-meido-data.test.js`
Expected: FAIL — `quiz.generateQuestion is not a function`

- [ ] **Step 3: 在 `src/js/quiz-meido-data.js` 插入 `generateQuestion`**

在 `// ---- Node 匯出` 註解之前插入：

```javascript

// ---- 出題 ----

// 產生一題：隨機題型（mixed／similar）× 隨機問最高/最低 × 抽 4 色 × 保證可作答
// rng：回傳 [0,1) 的隨機函式（預設 Math.random；測試可注入種子 PRNG 重現結果）
// 注意：rng 需回傳變化值（Math.random 即可）；常數 rng 為病態輸入。
// 回傳：{ mode, ask, colors:[{toneId,hueNum}×4], answerIndex }
function generateQuestion(rng) {
  rng = rng || Math.random;
  function randInt(n) { return Math.min(Math.floor(rng() * n), n - 1); } // 0..n-1
  function randHue() { return randInt(24) + 1; }                         // 1..24
  function randTone() { return ALL_TONE_IDS[randInt(ALL_TONE_IDS.length)]; }
  function wrapHue(h) { return ((h - 1 + 24) % 24) + 1; }                // 正規化 1..24

  var mode = rng() < 0.5 ? "mixed" : "similar";
  var ask = rng() < 0.5 ? "highest" : "lowest";

  // 依 mode 抽 4 個相異 (toneId,hueNum)；失敗回傳 null
  function sampleColors() {
    var colors = [], seen = {}, guard = 0;
    if (mode === "similar") {
      var h0 = randHue();
      while (colors.length < 4 && guard++ < 100) {
        var off = randInt(2 * SIMILAR_HUE_WINDOW + 1) - SIMILAR_HUE_WINDOW; // -W..W
        var hue = wrapHue(h0 + off);
        var tone = randTone();
        var key = tone + ":" + hue;
        if (!seen[key]) { seen[key] = true; colors.push({ toneId: tone, hueNum: hue }); }
      }
    } else {
      var hues = [];
      while (hues.length < 4 && guard++ < 200) {
        var cand = randHue();
        var ok = hues.every(function (h) { return hueDiff(h, cand) >= MIXED_MIN_HUE_DIFF; });
        if (ok) hues.push(cand);
      }
      if (hues.length < 4) return null;
      hues.forEach(function (h) { colors.push({ toneId: randTone(), hueNum: h }); });
    }
    return colors.length === 4 ? colors : null;
  }

  // 找 ask 對應的極值索引
  function extremeIndex(lumas) {
    var idx = 0;
    for (var i = 1; i < lumas.length; i++) {
      if (ask === "highest" ? lumas[i] > lumas[idx] : lumas[i] < lumas[idx]) idx = i;
    }
    return idx;
  }
  // 極值以外、與極值最接近者
  function secondIndex(lumas, idx) {
    var second = null;
    for (var j = 0; j < lumas.length; j++) {
      if (j === idx) continue;
      if (second === null ||
          (ask === "highest" ? lumas[j] > lumas[second] : lumas[j] < lumas[second])) second = j;
    }
    return second;
  }

  var colors = null, answerIndex = -1, fallback = null, fallbackIdx = -1;
  for (var attempt = 0; attempt < MAX_RESAMPLE && colors === null; attempt++) {
    var c = sampleColors();
    if (!c) continue;
    var lumas = c.map(function (x) { return meidoOf(x.toneId, x.hueNum); });
    var idx = extremeIndex(lumas);
    fallback = c; fallbackIdx = idx;                          // 記住最近一次合法抽樣
    var second = secondIndex(lumas, idx);
    if (Math.abs(lumas[idx] - lumas[second]) >= MIN_MEIDO_GAP) { colors = c; answerIndex = idx; }
  }
  // 保底一：門檻未達但有合法抽樣 → 用最後一次
  if (colors === null && fallback !== null) { colors = fallback; answerIndex = fallbackIdx; }
  // 保底二：病態 rng 連合法抽樣都拿不到 → 固定 4 色，確保永不回傳 null
  if (colors === null) {
    colors = [
      { toneId: "p", hueNum: 8 }, { toneId: "lt", hueNum: 8 },
      { toneId: "d", hueNum: 8 }, { toneId: "dkg", hueNum: 8 }
    ];
    var ls = colors.map(function (x) { return meidoOf(x.toneId, x.hueNum); });
    answerIndex = extremeIndex(ls);
  }

  return { mode: mode, ask: ask, colors: colors, answerIndex: answerIndex };
}
```

並把 Node 匯出物件加入 `generateQuestion`（在 `MIN_MEIDO_GAP: MIN_MEIDO_GAP` 後加逗號續行）：

```javascript
    MIN_MEIDO_GAP: MIN_MEIDO_GAP,
    generateQuestion: generateQuestion
```

- [ ] **Step 4: 執行測試確認通過**

Run: `node tests/quiz-meido-data.test.js`
Expected: PASS（`Task 1 tests passed` 與 `Task 2 tests passed`）

- [ ] **Step 5: Commit**

```bash
git add src/js/quiz-meido-data.js tests/quiz-meido-data.test.js
git commit -m "feat: add meido quiz question generation (mixed / similar hue modes)"
```

---

## Task 3: 頁面、CSS 與渲染互動

> 本專案 DOM 渲染無自動測試，沿用既有慣例：實作後 `node --check` 並以瀏覽器人工驗證。

**Files:**
- Create: `src/quiz-meido.html`
- Create: `src/css/quiz-meido.css`
- Create: `src/js/quiz-meido.js`

- [ ] **Step 1: 建立 `src/quiz-meido.html`**

```html
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>明度辨別測驗 | JPCA Practice</title>
  <link rel="stylesheet" href="./css/style.css" />
  <link rel="stylesheet" href="./css/quiz-meido.css" />
</head>
<body>
  <header class="quiz-header">
    <h1>明度辨別測驗</h1>
    <a href="./index.html" class="back-link">← 回到首頁</a>
  </header>

  <main class="quiz-main">
    <section class="quiz-section">
      <p id="quiz-question" class="quiz-question"></p>
      <p class="quiz-streak">連續答對：<b id="streak-count">0</b></p>

      <div id="choices" class="quiz-choices"></div>

      <p id="quiz-explanation" class="quiz-explanation hidden"></p>

      <button id="quiz-submit" class="quiz-button" disabled>送出答案</button>
    </section>
  </main>

  <script src="./js/pccs-data.js"></script>
  <script src="./js/quiz-meido-data.js"></script>
  <script src="./js/quiz-meido.js"></script>
</body>
</html>
```

- [ ] **Step 2: 建立 `src/css/quiz-meido.css`（比照清濁測驗版面）**

```css
/* 明度辨別測驗頁面樣式 */

/* ---- 版面（沿用 PCCS 頁面 header pattern） ---- */
.quiz-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  max-width: 768px;
  margin: 0 auto;
  padding: 1.5rem;
}

.back-link { color: var(--accent); text-decoration: none; font-size: 0.9rem; }
.back-link:hover { text-decoration: underline; }

.quiz-main { max-width: 768px; margin: 0 auto; padding: 0 1.5rem 3rem; }

.quiz-question { font-size: 1.05rem; }
.quiz-streak { color: #555; font-size: 0.9rem; }
.quiz-streak b { color: var(--accent); font-size: 1.1rem; }

/* ---- 選項色塊 ---- */
.quiz-choices {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
  margin: 1.5rem 0;
}

.choice { cursor: pointer; text-align: center; }

.choice-swatch {
  width: 100%;
  aspect-ratio: 1 / 1;
  min-height: 120px;
  border-radius: 8px;
  border: 4px solid transparent;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
  transition: transform 0.15s, border-color 0.15s;
}
.choice:hover .choice-swatch { transform: scale(1.03); }
.choice.selected .choice-swatch { border-color: var(--accent); }
.choice.answered { cursor: default; }
.choice.answered:hover .choice-swatch { transform: none; }

/* ---- 公布答案後的標籤 ---- */
.choice-label { font-size: 0.8rem; margin-top: 0.5rem; min-height: 3.2em; line-height: 1.5; }
.choice-label .meido-tag {
  display: block;
  font-size: 0.75rem;
  color: #555;
}
.choice-label .mark { font-weight: bold; margin-right: 0.2em; }
.choice-label .mark.correct { color: #16a34a; }
.choice-label .mark.wrong { color: #dc2626; }

/* ---- 解說與按鈕 ---- */
.quiz-explanation {
  background: #f5f7ff;
  border-left: 4px solid var(--accent);
  padding: 0.75rem 1rem;
  font-size: 0.95rem;
}

.quiz-button {
  display: block;
  margin: 1.5rem auto 0;
  padding: 0.6rem 2.5rem;
  font-size: 1rem;
  color: #fff;
  background: var(--accent);
  border: none;
  border-radius: 8px;
  cursor: pointer;
}
.quiz-button:hover:not(:disabled) { filter: brightness(1.1); }
.quiz-button:disabled { background: #c5c5c5; cursor: not-allowed; }

.hidden { display: none; }

/* ---- 窄螢幕：色塊 2×2 ---- */
@media (max-width: 600px) {
  .quiz-choices { grid-template-columns: repeat(2, 1fr); }
}
```

- [ ] **Step 3: 建立 `src/js/quiz-meido.js`**

```javascript
// 明度辨別測驗頁面 — DOM 渲染與互動，邏輯來自 quiz-meido-data.js
(function () {
  "use strict";

  // 防禦：資料載入檢查
  if (typeof generateQuestion === "undefined" || typeof getColor === "undefined" ||
      typeof findTone === "undefined" || typeof meidoOf === "undefined" ||
      typeof meidoScale10 === "undefined") {
    document.body.insertAdjacentHTML(
      "afterbegin",
      '<p style="color:#c00;padding:1rem;">資料載入失敗：請確認 pccs-data.js 與 quiz-meido-data.js 已正確載入。</p>'
    );
    return;
  }

  var state = {
    question: null,
    selectedIndex: null,
    answered: false,
    streak: 0
  };

  var questionEl = document.getElementById("quiz-question");
  var choicesEl = document.getElementById("choices");
  var submitBtn = document.getElementById("quiz-submit");
  var streakEl = document.getElementById("streak-count");
  var explanationEl = document.getElementById("quiz-explanation");

  function askText(ask) {
    return ask === "highest" ? "明度最高（最亮）" : "明度最低（最暗）";
  }

  // ---- 出新題 ----

  function newQuestion() {
    state.question = generateQuestion();
    state.selectedIndex = null;
    state.answered = false;

    questionEl.innerHTML = "下面四個顏色中，哪一個的<b>" + askText(state.question.ask) + "</b>？";
    explanationEl.classList.add("hidden");
    explanationEl.innerHTML = "";
    submitBtn.textContent = "送出答案";
    submitBtn.disabled = true;

    choicesEl.innerHTML = "";
    state.question.colors.forEach(function (color, i) {
      var item = document.createElement("div");
      item.className = "choice";
      item.id = "choice-" + i;

      var swatch = document.createElement("div");
      swatch.className = "choice-swatch";
      swatch.style.backgroundColor = getColor(color.toneId, color.hueNum);
      item.appendChild(swatch);

      var label = document.createElement("div");
      label.className = "choice-label";
      item.appendChild(label);

      item.addEventListener("click", function () { selectChoice(i); });
      choicesEl.appendChild(item);
    });
  }

  // ---- 選擇色塊 ----

  function selectChoice(index) {
    if (state.answered) return;
    state.selectedIndex = index;
    state.question.colors.forEach(function (_, i) {
      document.getElementById("choice-" + i).classList.toggle("selected", i === index);
    });
    submitBtn.disabled = false;
  }

  // ---- 送出答案 → 公布 ----

  function revealAnswer() {
    state.answered = true;
    var q = state.question;
    var correct = state.selectedIndex === q.answerIndex;
    state.streak = correct ? state.streak + 1 : 0;
    streakEl.textContent = state.streak;

    // 每個色塊下方顯示 PCCS 記號、色調名、明度值、✓／✗
    q.colors.forEach(function (color, i) {
      var tone = findTone(color.toneId);
      var meido = meidoScale10(meidoOf(color.toneId, color.hueNum));
      var item = document.getElementById("choice-" + i);
      item.classList.add("answered");
      var mark = "";
      if (i === q.answerIndex) mark = '<span class="mark correct">✓</span>';
      else if (i === state.selectedIndex) mark = '<span class="mark wrong">✗</span>';
      item.querySelector(".choice-label").innerHTML =
        mark + "<b>" + color.toneId + color.hueNum + "</b>　" + tone.jpName + "　" + tone.zhName +
        '<span class="meido-tag">明度 ' + meido + "</span>";
    });

    // 總結解說
    var ans = q.colors[q.answerIndex];
    var ansMeido = meidoScale10(meidoOf(ans.toneId, ans.hueNum));
    explanationEl.innerHTML =
      "<b>" + (correct ? "答對了！" : "答錯了。") + "</b>" +
      "<b>" + askText(q.ask) + "</b>的是 <b>" + ans.toneId + ans.hueNum + "</b>（明度 " + ansMeido + "）。";
    explanationEl.classList.remove("hidden");

    submitBtn.textContent = "下一題";
    submitBtn.disabled = false;
  }

  // ---- 初始化 ----

  submitBtn.addEventListener("click", function () {
    if (state.answered) newQuestion();
    else revealAnswer();
  });

  newQuestion();
})();
```

- [ ] **Step 4: 語法檢查與瀏覽器人工驗證**

Run: `node --check src/js/quiz-meido.js`（須 exit 0）
然後 `node server/index.js`，瀏覽 `http://localhost:8080/quiz-meido.html`，確認：
- 題目提示隨「最高／最低」變動
- 4 個色塊正確上色、可選取（藍框）
- 送出後公布：每色塊顯示 PCCS 記號、色調名、明度值、✓／✗；正確答案標 ✓
- 連續答對計數正確（答對 +1、答錯歸 0）
- 多按幾次「下一題」會看到混合色相與類似色系兩種題型
- 375px／窄螢幕色塊變 2×2

- [ ] **Step 5: Commit**

```bash
git add src/quiz-meido.html src/css/quiz-meido.css src/js/quiz-meido.js
git commit -m "feat: render meido quiz page (dynamic prompt, reveal with meido value)"
```

---

## Task 4: 首頁新增卡片

**Files:**
- Modify: `src/index.html`（在 harmony 卡片之後新增）

- [ ] **Step 1: 在 `src/index.html` 的色彩調和論卡片之後新增第 5 張卡片**

在 `<a href="./harmony.html" class="topic-card">...</a>` 之後、`</nav>` 之前插入：

```html
      <a href="./quiz-meido.html" class="topic-card">
        <h2>明度辨別測驗</h2>
        <p>目視判斷明度（亮度）高低 — 四選一・混合色相／類似色系・連續答對計數</p>
      </a>
```

- [ ] **Step 2: 瀏覽器人工驗證**

Run: `node server/index.js`，瀏覽 `http://localhost:8080/index.html`
確認首頁出現第 5 張卡片，點擊連到 quiz-meido.html。

- [ ] **Step 3: Commit**

```bash
git add src/index.html
git commit -m "feat: add meido quiz entry card to home page"
```

---

## Task 5: 全套驗證收尾

- [ ] **Step 1: 跑全部資料層測試**

Run:
```bash
node tests/quiz-meido-data.test.js && node tests/quiz-seidaku-data.test.js && node tests/pccs-data.test.js && node tests/haishoku-data.test.js && node tests/harmony-data.test.js
```
Expected: 全部 PASS（meido 含 `Task 1 tests passed`、`Task 2 tests passed`）

- [ ] **Step 2: 瀏覽器整體人工驗收**

對照 spec「驗收」：兩題型出題、提示動態、選取與公布、明度值顯示、連續答對、375px 響應式、首頁第 5 張卡片連結。

- [ ] **Step 3: 更新記憶**

更新 `memory/pccs-page-status.md`：記錄新增明度辨別測驗（檔案、測試、spec/plan 路徑、明度真值＝顯示亮度 luminance、兩題型）。

---

## Self-Review 紀錄

- **Spec 覆蓋**：明度函式（Task 1）、兩題型出題＋門檻＋可重現（Task 2）、HTML/CSS/渲染/動態提示/公布（Task 3）、首頁卡片（Task 4）、全套驗證＋記憶（Task 5）。皆有對應任務。
- **Placeholder**：無 TBD；所有程式碼步驟均附完整碼。
- **型別一致**：資料層匯出鍵 `meidoOf/meidoScale10/hueDiff/SIMILAR_HUE_WINDOW/MIXED_MIN_HUE_DIFF/MIN_MEIDO_GAP/generateQuestion`；題目物件 `{mode, ask, colors:[{toneId,hueNum}], answerIndex}` 於 Task 2 定義並於 Task 3 渲染一致引用；`askText`/`meidoScale10` 命名一致。
- **可重現與保底**：generateQuestion 以注入 rng 重現；雙層保底確保永不回傳 null colors；測試用種子 PRNG（非常數 rng）避免混合色相題在病態輸入下無解。
