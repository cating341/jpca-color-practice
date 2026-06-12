# 配色・色彩調和論測驗（M1/M2 標籤）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增單一測驗頁，題庫涵蓋 M1 配色（haishoku）與 M2 調和論（harmony），雙向題型（看配色選名稱／看名稱選配色），每題標 M1/M2 tag，可切換出題範圍（全部／只 M1／只 M2）。

**Architecture:** 沿用「資料邏輯層（可 Node 測試）＋ DOM 層」。`quiz-haishoku-data.js` 把 haishoku/harmony 兩份既有資料攤平成統一題庫 `SCHEME_POOL` 並提供 `generateQuestion(range, rng)`；干擾項一律與正解同級。色塊以既有 `getSchemeColor` 解析。

**Tech Stack:** 原生 HTML/CSS/JS（無框架、無 build）；測試 `node tests/x.test.js` + `node:assert`。

**Spec:** `docs/superpowers/specs/2026-06-12-haishoku-harmony-quiz-design.md`

---

## File Structure

- Create `src/js/quiz-haishoku-data.js` — 題庫攤平 + 出題純邏輯（require haishoku-data.js、harmony-data.js）。
- Create `tests/quiz-haishoku-data.test.js` — 資料/出題測試。
- Create `src/quiz-haishoku.html`、`src/css/quiz-haishoku.css`、`src/js/quiz-haishoku.js` — 測驗頁。
- Modify `src/index.html` — 新增 1 張入口卡。

依賴與載入順序（瀏覽器）：`pccs-data.js → haishoku-data.js → harmony-data.js → quiz-haishoku-data.js → quiz-haishoku.js`。

---

## Task 1: quiz-haishoku-data.js（題庫 + 出題邏輯）

**Files:**
- Create: `src/js/quiz-haishoku-data.js`
- Test: `tests/quiz-haishoku-data.test.js`

- [ ] **Step 1: 撰寫失敗測試**

Create `tests/quiz-haishoku-data.test.js`:

```javascript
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

// 病態 rng（常數）仍回傳合法題目
checkQ(quiz.generateQuestion("all", function () { return 0; }));

console.log("quiz-haishoku-data tests passed");
```

- [ ] **Step 2: 執行測試確認失敗**

Run: `node tests/quiz-haishoku-data.test.js`
Expected: FAIL — `Cannot find module '../src/js/quiz-haishoku-data.js'`

- [ ] **Step 3: 撰寫最小實作**

Create `src/js/quiz-haishoku-data.js`:

```javascript
// 配色・色彩調和論測驗出題 — 純邏輯，不碰 DOM
// 題庫攤平自 haishoku-data.js（M1）與 harmony-data.js（M2）；顏色解析由渲染層/測試以 pccs-data.js 處理。
// 瀏覽器：以 <script> 載入（需先載入 pccs-data.js、haishoku-data.js、harmony-data.js）
// Node：可 require（測試用）

var _hai = (typeof module !== "undefined" && module.exports)
  ? require("./haishoku-data.js")
  : { HAISHOKU_CATEGORIES: HAISHOKU_CATEGORIES };
var _harm = (typeof module !== "undefined" && module.exports)
  ? require("./harmony-data.js")
  : { HARMONY_SECTIONS: HARMONY_SECTIONS };

// scheme 名稱（同級內唯一）：title 後附 titleEn（如「三色配色（Triad）」）
function buildName(scheme) {
  return scheme.title + (scheme.titleEn ? "（" + scheme.titleEn + "）" : "");
}

// description 第一句（以「。」切分取首段；無「。」則取整串）
function firstSentence(desc) {
  if (!desc) return "";
  var i = desc.indexOf("。");
  return i >= 0 ? desc.slice(0, i) : desc;
}

// ---- 建構統一題庫 ----
function buildPool() {
  var pool = [];
  // M1：HAISHOKU_CATEGORIES（accent／separation 的子項合併為一筆）
  _hai.HAISHOKU_CATEGORIES.forEach(function (cat) {
    if (cat.id === "accent" || cat.id === "separation") {
      var examples = [];
      cat.schemes.forEach(function (s) { examples = examples.concat(s.examples); });
      pool.push({ level: "M1", name: cat.title, examples: examples, desc: firstSentence(cat.description) });
    } else {
      cat.schemes.forEach(function (s) {
        pool.push({ level: "M1", name: buildName(s), examples: s.examples, desc: firstSentence(s.description) });
      });
    }
  });
  // M2：HARMONY_SECTIONS（每個 scheme 一筆）
  _harm.HARMONY_SECTIONS.forEach(function (sec) {
    sec.schemes.forEach(function (s) {
      pool.push({ level: "M2", name: buildName(s), examples: s.examples, desc: firstSentence(s.description) });
    });
  });
  return pool;
}

var SCHEME_POOL = buildPool();

// ---- 出題 ----
// range ∈ {"all","M1","M2"}；rng 預設 Math.random，可注入種子 PRNG
// 回傳 { type:"A"|"B", level, schemeName, desc, answerIndex, displayExample, options }
function generateQuestion(range, rng) {
  range = range || "all";
  rng = rng || Math.random;
  function randInt(n) { return Math.min(Math.floor(rng() * n), n - 1); }
  function pickOne(arr) { return arr[randInt(arr.length)]; }

  var candidates = SCHEME_POOL.filter(function (e) {
    return range === "all" || e.level === range;
  });

  var answer = pickOne(candidates);
  var level = answer.level;
  var displayExample = pickOne(answer.examples);
  var type = rng() < 0.5 ? "A" : "B";

  // 同級干擾池（排除正解 name）
  var sameLevel = SCHEME_POOL.filter(function (e) {
    return e.level === level && e.name !== answer.name;
  });

  // 抽 3 個相異干擾 scheme
  var distractors = [], seen = {}, guard = 0;
  seen[answer.name] = true;
  while (distractors.length < 3 && guard++ < 100) {
    var d = pickOne(sameLevel);
    if (seen[d.name]) continue;
    seen[d.name] = true;
    distractors.push(d);
  }
  // 保底：同級不足（理論上 ≥14 不會發生）→ 依序補
  for (var fi = 0; fi < sameLevel.length && distractors.length < 3; fi++) {
    if (!seen[sameLevel[fi].name]) { seen[sameLevel[fi].name] = true; distractors.push(sameLevel[fi]); }
  }

  var options;
  if (type === "A") {
    options = [answer.name].concat(distractors.map(function (d) { return d.name; }));
  } else {
    // 每個干擾 scheme 取一組與已用配色不重複的 example（保證 4 組可辨）
    var used = {};
    used[displayExample.colors.join(",")] = true;
    options = [displayExample];
    distractors.forEach(function (d) {
      var chosen = null, start = randInt(d.examples.length);
      for (var a = 0; a < d.examples.length; a++) {
        var ex = d.examples[(start + a) % d.examples.length];
        var key = ex.colors.join(",");
        if (!used[key]) { chosen = ex; used[key] = true; break; }
      }
      if (!chosen) { chosen = d.examples[0]; used[d.examples[0].colors.join(",")] = true; }
      options.push(chosen);
    });
  }

  // 洗牌（Fisher–Yates）
  for (var k = options.length - 1; k > 0; k--) {
    var j = randInt(k + 1);
    var t = options[k]; options[k] = options[j]; options[j] = t;
  }
  var answerIndex = type === "A"
    ? options.indexOf(answer.name)
    : options.indexOf(displayExample);

  return {
    type: type, level: level, schemeName: answer.name, desc: answer.desc,
    answerIndex: answerIndex, displayExample: displayExample, options: options
  };
}

// ---- Node 匯出（測試用） ----
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    SCHEME_POOL: SCHEME_POOL,
    buildName: buildName,
    firstSentence: firstSentence,
    generateQuestion: generateQuestion
  };
}
```

- [ ] **Step 4: 執行測試確認通過**

Run: `node tests/quiz-haishoku-data.test.js`
Expected: PASS — 印出 `quiz-haishoku-data tests passed`

- [ ] **Step 5: Commit**

```bash
git add src/js/quiz-haishoku-data.js tests/quiz-haishoku-data.test.js
git commit -m "feat: add 配色/調和論 quiz pool + question generation (M1/M2, same-level distractors)"
```

---

## Task 2: 測驗頁（quiz-haishoku.html / quiz-haishoku.css / quiz-haishoku.js）

**Files:**
- Create: `src/quiz-haishoku.html`
- Create: `src/css/quiz-haishoku.css`
- Create: `src/js/quiz-haishoku.js`

無單元測試（DOM 頁面），以瀏覽器載入驗證。

- [ ] **Step 1: 建立 quiz-haishoku.html**

Create `src/quiz-haishoku.html`:

```html
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>配色・色彩調和論測驗 | JPCA Practice</title>
  <link rel="stylesheet" href="./css/style.css" />
  <link rel="stylesheet" href="./css/quiz-haishoku.css" />
</head>
<body>
  <header class="quiz-header">
    <h1>配色・色彩調和論測驗</h1>
    <a href="./index.html" class="back-link">← 回到首頁</a>
  </header>

  <main class="quiz-main">
    <section class="quiz-section">
      <p class="quiz-intro">涵蓋 M1 配色基礎與 M2 色彩調和論；每題標註程度。</p>

      <div class="range-switch" id="range-switch">
        <button type="button" class="range-btn active" data-range="all">全部</button>
        <button type="button" class="range-btn" data-range="M1">只 M1</button>
        <button type="button" class="range-btn" data-range="M2">只 M2</button>
      </div>

      <p class="quiz-question">
        <span id="level-tag" class="level-tag"></span>
        <span id="quiz-question-text"></span>
      </p>
      <div id="quiz-prompt" class="quiz-prompt"></div>
      <p class="quiz-streak">連續答對：<b id="streak-count">0</b></p>

      <div id="choices" class="quiz-choices"></div>

      <p id="quiz-explanation" class="quiz-explanation hidden"></p>

      <button id="quiz-submit" class="quiz-button" disabled>送出答案</button>
    </section>
  </main>

  <script src="./js/pccs-data.js"></script>
  <script src="./js/haishoku-data.js"></script>
  <script src="./js/harmony-data.js"></script>
  <script src="./js/quiz-haishoku-data.js"></script>
  <script src="./js/quiz-haishoku.js"></script>
</body>
</html>
```

- [ ] **Step 2: 建立 quiz-haishoku.css**

Create `src/css/quiz-haishoku.css`:

```css
/* 配色・色彩調和論測驗頁面樣式 */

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
.quiz-intro { color: #555; font-size: 0.9rem; }
.quiz-question { font-size: 1.05rem; }
.quiz-streak { color: #555; font-size: 0.9rem; }
.quiz-streak b { color: var(--accent); font-size: 1.1rem; }

/* ---- 範圍切換 ---- */
.range-switch { display: inline-flex; border: 1px solid #d5d5d5; border-radius: 8px; overflow: hidden; margin: 0.5rem 0 1rem; }
.range-btn { padding: 0.4rem 1rem; font-size: 0.9rem; border: none; background: #fff; color: #555; cursor: pointer; }
.range-btn + .range-btn { border-left: 1px solid #d5d5d5; }
.range-btn.active { background: var(--accent); color: #fff; }

/* ---- 程度標籤 ---- */
.level-tag { display: inline-block; font-size: 0.75rem; font-weight: bold; color: #fff; border-radius: 4px; padding: 0.05em 0.5em; margin-right: 0.4em; vertical-align: middle; }
.level-tag.m1 { background: #2563eb; }
.level-tag.m2 { background: #7c3aed; }

/* ---- 題幹提示（配色色塊列 或 名稱） ---- */
.quiz-prompt { margin: 1rem 0; }
.prompt-name { display: inline-block; font-size: 1.4rem; font-weight: bold; padding: 0.4rem 1rem; border: 2px solid var(--accent); border-radius: 8px; color: var(--accent); }

/* 配色色塊列（等寬並排） */
.scheme-swatches { display: flex; height: 64px; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.15); }
.scheme-swatches.prompt-swatches { max-width: 360px; }
.scheme-swatch { flex: 1; }

/* ---- 選項（垂直列表） ---- */
.quiz-choices { display: flex; flex-direction: column; gap: 0.75rem; margin: 1.5rem 0; }
.choice { cursor: pointer; border: 3px solid transparent; border-radius: 10px; padding: 0.4rem; transition: border-color 0.15s; }
.choice:hover { border-color: #c9d6f5; }
.choice.selected { border-color: var(--accent); }
.choice.answered { cursor: default; }
.choice.answered:hover { border-color: transparent; }
.choice.answered.selected { border-color: var(--accent); }

/* type A：名稱選項 */
.choice-name { font-size: 1rem; padding: 0.5rem 0.75rem; }
.choice .mark { font-weight: bold; margin-right: 0.4em; }
.choice .mark.correct { color: #16a34a; }
.choice .mark.wrong { color: #dc2626; }

/* ---- 解說與按鈕 ---- */
.quiz-explanation { background: #f5f7ff; border-left: 4px solid var(--accent); padding: 0.75rem 1rem; font-size: 0.95rem; }
.quiz-explanation .exp-detail { display: block; margin-top: 0.3rem; color: #555; font-size: 0.85rem; }

.quiz-button {
  display: block; margin: 1.5rem auto 0;
  padding: 0.6rem 2.5rem; font-size: 1rem;
  color: #fff; background: var(--accent);
  border: none; border-radius: 8px; cursor: pointer;
}
.quiz-button:hover:not(:disabled) { filter: brightness(1.1); }
.quiz-button:disabled { background: #c5c5c5; cursor: not-allowed; }

.hidden { display: none; }
```

- [ ] **Step 3: 建立 quiz-haishoku.js**

Create `src/js/quiz-haishoku.js`:

```javascript
// 配色・色彩調和論測驗頁面 — DOM 渲染與互動；邏輯來自 quiz-haishoku-data.js
(function () {
  "use strict";

  if (typeof generateQuestion === "undefined" || typeof SCHEME_POOL === "undefined" ||
      typeof getSchemeColor === "undefined") {
    document.body.insertAdjacentHTML(
      "afterbegin",
      '<p style="color:#c00;padding:1rem;">資料載入失敗：請確認 pccs-data.js、haishoku-data.js、harmony-data.js、quiz-haishoku-data.js 已正確載入。</p>'
    );
    return;
  }

  var state = { range: "all", question: null, selectedIndex: null, answered: false, streak: 0 };

  var questionTextEl = document.getElementById("quiz-question-text");
  var levelTagEl = document.getElementById("level-tag");
  var promptEl = document.getElementById("quiz-prompt");
  var choicesEl = document.getElementById("choices");
  var submitBtn = document.getElementById("quiz-submit");
  var streakEl = document.getElementById("streak-count");
  var explanationEl = document.getElementById("quiz-explanation");
  var rangeSwitch = document.getElementById("range-switch");

  // 建一列等寬配色色塊
  function makeSwatches(colors, extraClass) {
    var row = document.createElement("div");
    row.className = "scheme-swatches" + (extraClass ? " " + extraClass : "");
    colors.forEach(function (c) {
      var sw = document.createElement("div");
      sw.className = "scheme-swatch";
      sw.style.backgroundColor = getSchemeColor(c);
      row.appendChild(sw);
    });
    return row;
  }

  function setLevelTag(level) {
    levelTagEl.textContent = level;
    levelTagEl.className = "level-tag " + (level === "M1" ? "m1" : "m2");
  }

  // ---- 出新題 ----
  function newQuestion() {
    state.question = generateQuestion(state.range);
    state.selectedIndex = null;
    state.answered = false;

    var q = state.question;
    setLevelTag(q.level);
    explanationEl.classList.add("hidden");
    explanationEl.innerHTML = "";
    submitBtn.textContent = "送出答案";
    submitBtn.disabled = true;
    promptEl.innerHTML = "";
    choicesEl.innerHTML = "";

    if (q.type === "A") {
      // 看配色選名稱：題幹顯示配色色塊，選項為名稱
      questionTextEl.innerHTML = "下面這組配色，屬於哪一種配色法？";
      promptEl.appendChild(makeSwatches(q.displayExample.colors, "prompt-swatches"));
      q.options.forEach(function (name, i) {
        var choice = document.createElement("div");
        choice.className = "choice";
        choice.id = "choice-" + i;
        var label = document.createElement("div");
        label.className = "choice-name";
        label.textContent = name;
        choice.appendChild(label);
        choice.addEventListener("click", function () { selectChoice(i); });
        choicesEl.appendChild(choice);
      });
    } else {
      // 看名稱選配色：題幹顯示名稱，選項為配色色塊
      questionTextEl.innerHTML = "下面這個配色法，對應的配色是哪一組？";
      promptEl.innerHTML = '<span class="prompt-name">' + q.schemeName + "</span>";
      q.options.forEach(function (ex, i) {
        var choice = document.createElement("div");
        choice.className = "choice";
        choice.id = "choice-" + i;
        choice.appendChild(makeSwatches(ex.colors));
        choice.addEventListener("click", function () { selectChoice(i); });
        choicesEl.appendChild(choice);
      });
    }
  }

  // ---- 選擇 ----
  function selectChoice(index) {
    if (state.answered) return;
    state.selectedIndex = index;
    state.question.options.forEach(function (_, i) {
      document.getElementById("choice-" + i).classList.toggle("selected", i === index);
    });
    submitBtn.disabled = false;
  }

  // ---- 公布 ----
  function revealAnswer() {
    state.answered = true;
    var q = state.question;
    var correct = state.selectedIndex === q.answerIndex;
    state.streak = correct ? state.streak + 1 : 0;
    streakEl.textContent = state.streak;

    q.options.forEach(function (_, i) {
      var choice = document.getElementById("choice-" + i);
      choice.classList.add("answered");
      if (q.type === "A") {
        var mark = "";
        if (i === q.answerIndex) mark = '<span class="mark correct">✓</span>';
        else if (i === state.selectedIndex) mark = '<span class="mark wrong">✗</span>';
        var nameEl = choice.querySelector(".choice-name");
        nameEl.innerHTML = mark + nameEl.textContent;
      } else {
        if (i === q.answerIndex) choice.classList.add("selected");
        else if (i === state.selectedIndex) choice.style.borderColor = "#dc2626";
      }
    });

    explanationEl.innerHTML =
      "<b>" + (correct ? "答對了！" : "答錯了。") + "</b>" +
      "正解：<b>" + q.schemeName + "</b>" +
      '<span class="level-tag ' + (q.level === "M1" ? "m1" : "m2") + '" style="margin-left:0.5em;">' + q.level + "</span>" +
      (q.desc ? '<span class="exp-detail">' + q.desc + "</span>" : "");
    explanationEl.classList.remove("hidden");

    submitBtn.textContent = "下一題";
    submitBtn.disabled = false;
  }

  // ---- 範圍切換 ----
  rangeSwitch.addEventListener("click", function (e) {
    var btn = e.target.closest(".range-btn");
    if (!btn) return;
    var r = btn.getAttribute("data-range");
    if (r === state.range) return;
    state.range = r;
    state.streak = 0;
    streakEl.textContent = "0";
    Array.prototype.forEach.call(rangeSwitch.querySelectorAll(".range-btn"), function (b) {
      b.classList.toggle("active", b === btn);
    });
    newQuestion();
  });

  // ---- 初始化 ----
  submitBtn.addEventListener("click", function () {
    if (state.answered) newQuestion();
    else revealAnswer();
  });

  newQuestion();
})();
```

- [ ] **Step 4: 瀏覽器驗證**

Run: `npx serve src` 後開啟 `quiz-haishoku.html`。
Expected:
- 範圍切換（全部／只 M1／只 M2）可點，切換即出新題、連續答對歸零。
- 兩種題型隨機出現：①看配色色塊選名稱；②看配色法名稱選配色色塊。
- 題幹左側顯示 M1（藍）或 M2（紫）tag；「只 M1／只 M2」時 tag 固定對應級別。
- 選一 → 啟用送出 → 公布標 ✓／✗，解說顯示正解名稱＋tag＋一句說明；連續答對遞增、答錯歸零。無 console 錯誤。

- [ ] **Step 5: Commit**

```bash
git add src/quiz-haishoku.html src/css/quiz-haishoku.css src/js/quiz-haishoku.js
git commit -m "feat: add 配色/調和論 quiz page (bidirectional, M1/M2 tag, range switch)"
```

---

## Task 3: 首頁加入入口卡

**Files:**
- Modify: `src/index.html`

- [ ] **Step 1: 在 topic-nav 末尾（Munsell 標記測驗卡之後）加入卡片**

在 `src/index.html` 的 `</nav>` 之前、`quiz-munsell.html` 的 `</a>` 之後插入：

```html
      <a href="./quiz-haishoku.html" class="topic-card">
        <h2>配色・色彩調和論測驗</h2>
        <p>M1 配色基礎＋M2 調和論 — 看配色選名稱／看名稱選配色，每題標 M1/M2・可切範圍</p>
      </a>
```

- [ ] **Step 2: 瀏覽器驗證**

Run: 開啟 `index.html`。
Expected: 首頁多出「配色・色彩調和論測驗」卡，點擊連到 `quiz-haishoku.html`。

- [ ] **Step 3: Commit**

```bash
git add src/index.html
git commit -m "feat: add 配色/調和論 quiz entry card to home page"
```

---

## Task 4: 全測試與收尾

- [ ] **Step 1: 跑全部資料層測試**

Run:
```bash
node tests/quiz-haishoku-data.test.js
node tests/haishoku-data.test.js
node tests/harmony-data.test.js
```
Expected: 皆 PASS（確認新增未破壞既有 haishoku/harmony 資料）。

- [ ] **Step 2: 最終人工驗證**

開啟 `index.html` → 進入 `quiz-haishoku.html`：切換三種範圍、各出數題，確認兩題型、tag、公布、連續答對皆正常，無 console 錯誤。

---

## Self-Review 紀錄

- **Spec 涵蓋**：題庫攤平＋命名規則（T1 buildPool/buildName）、accent/separation 合併（T1）、generateQuestion 契約與同級干擾（T1）、雙向題型與 tag 與範圍切換（T2）、首頁入口（T3）、測試（T1）、跨級同義詞由「同級干擾」化解（T1 + 測試斷言）— 全部對應。
- **無佔位符**：所有步驟含完整程式碼與指令。
- **型別一致**：`SCHEME_POOL` 條目欄位（level/name/examples/desc）、`generateQuestion` 回傳 `{type,level,schemeName,desc,answerIndex,displayExample,options}`、DOM 層讀取的欄位名稱一致；type A options 為字串、type B options 為 {colors,label}，渲染分支與測試斷言一致。
```
