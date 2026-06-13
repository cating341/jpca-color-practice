# 配色/調和論測驗唯一正解 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 讓配色/調和論測驗每題只有唯一正解——干擾項一律與正解「不可混淆」（可計算結構述詞 + 人工策展），且 type B 選項顏色數一致；湊不足時自動回退 type A。

**Architecture:** 只改 `src/js/quiz-haishoku-data.js`（題庫條目加 `match` 述詞、新增 `confusable()`、改寫 `generateQuestion` 干擾選擇與題型回退）與其測試。頁面層不動。

**Tech Stack:** 原生 JS（ES5、IIFE/全域 + Node 雙模）；測試 `node tests/x.test.js` + `node:assert`。

**Spec:** `docs/superpowers/specs/2026-06-13-quiz-unique-answer-design.md`

---

## File Structure

- Modify `src/js/quiz-haishoku-data.js` — 加 `deriveMatch`、`satisfies`、`EXTRA_CONFUSABLE`、`confusable`；pool 條目加 `match`；改寫 `generateQuestion`；匯出 `satisfies`、`confusable`。
- Modify `tests/quiz-haishoku-data.test.js` — 強化唯一正解、同色數、回退、confusable 對稱與已知重疊案例斷言。

---

## Task 1: 嚴格唯一正解（confusable + 同色數 + 回退）

**Files:**
- Modify: `src/js/quiz-haishoku-data.js`
- Test: `tests/quiz-haishoku-data.test.js`

- [ ] **Step 1: 以強化後的測試取代 `tests/quiz-haishoku-data.test.js`（完整內容如下）**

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
var byName = {};
pool.forEach(function (e) { byName[e.name] = e; });
var m1 = pool.filter(function (e) { return e.level === "M1"; });
var m2 = pool.filter(function (e) { return e.level === "M2"; });
assert.ok(m1.length >= 4, "M1 題庫 ≥4（實際 " + m1.length + "）");
assert.ok(m2.length >= 4, "M2 題庫 ≥4（實際 " + m2.length + "）");

pool.forEach(function (e) {
  assert.ok(e.level === "M1" || e.level === "M2", "level 合法");
  assert.ok(typeof e.name === "string" && e.name.length > 0, "name 非空");
  assert.ok(typeof e.desc === "string", e.name + " desc 為字串");
  assert.ok(Array.isArray(e.examples) && e.examples.length > 0, e.name + " examples 非空");
  assert.ok(e.match === null || typeof e.match === "object", e.name + " match 為物件或 null");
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

// ---- confusable：已知案例 + 對稱性 ----
assert.strictEqual(quiz.confusable("色相漸層（Hue Gradation）", "同一色調配色（Identity Tone）"), true, "色相漸層↔同一色調（同 v 調）");
assert.strictEqual(quiz.confusable("明度漸層（Lightness Gradation）", "同一色相配色（Identity Hue）"), true, "明度漸層↔同一色相（同 hue）");
assert.strictEqual(quiz.confusable("中間色調配色（Tonal）", "二色配色（Dyad）"), true, "Tonal g4,d16↔Dyad（差12）");
assert.strictEqual(quiz.confusable("類似色相配色（Analogy Hue）", "對照色相配色（Contrast Hue）"), false, "類似色相↔對照色相 不混淆");
assert.strictEqual(quiz.confusable("重點配色（Accent／アクセントカラー）", "分離配色（Separation／セパレーション）"), true, "重點↔分離（策展）");
// 對稱性抽樣
var sample = ["同一色相配色（Identity Hue）", "補色／互補色相配色（Complementary Hue）", "主調配色（Dominant Color / Dominant Tone）",
  "二色配色（Dyad）", "卡邁厄配色（Camaieu）", "自然配色（Natural）", "中間色調配色（Tonal）"];
sample.forEach(function (a) {
  sample.forEach(function (b) {
    assert.strictEqual(quiz.confusable(a, b), quiz.confusable(b, a), "confusable 對稱：" + a + "/" + b);
  });
});

// ---- generateQuestion：結構 + 唯一正解 + 同色數 ----
function checkQ(q, expectLevel) {
  assert.ok(q.type === "A" || q.type === "B", "type A/B");
  assert.ok(q.level === "M1" || q.level === "M2", "level 合法");
  if (expectLevel) assert.strictEqual(q.level, expectLevel, "level 符合範圍");
  assert.strictEqual(q.options.length, 4, "4 選項");
  assert.ok(q.answerIndex >= 0 && q.answerIndex <= 3, "answerIndex 0–3");
  var answerEntry = byName[q.schemeName];
  if (q.type === "A") {
    assert.ok(q.options.every(function (o) { return typeof o === "string"; }), "A 選項為名稱字串");
    assert.strictEqual(new Set(q.options).size, 4, "A 四名稱相異");
    assert.strictEqual(q.options[q.answerIndex], q.schemeName, "A 正解名一致");
    // 唯一正解：每個干擾名與正解不可混淆；且顯示範例不滿足干擾的 match
    q.options.forEach(function (name) {
      if (name === q.schemeName) return;
      assert.ok(!quiz.confusable(q.schemeName, name), "A 干擾與正解不可混淆：" + name + " vs " + q.schemeName);
      assert.ok(!quiz.satisfies(q.displayExample.colors, byName[name].match), "A 顯示範例不滿足干擾定義：" + name);
    });
  } else {
    assert.ok(q.options.every(function (o) { return o && Array.isArray(o.colors); }), "B 選項為配色");
    var keys = q.options.map(function (o) { return o.colors.join(","); });
    assert.strictEqual(new Set(keys).size, 4, "B 四配色相異");
    assert.strictEqual(q.options[q.answerIndex], q.displayExample, "B 正解配色一致");
    // 同色數
    q.options.forEach(function (o) {
      assert.strictEqual(o.colors.length, q.displayExample.colors.length, "B 選項色數一致");
    });
    // 唯一正解：干擾範例不滿足正解的 match
    q.options.forEach(function (o, i) {
      if (i === q.answerIndex) return;
      assert.ok(!quiz.satisfies(o.colors, answerEntry.match), "B 干擾範例不滿足正解定義");
    });
  }
}

for (var s = 1; s <= 80; s++) {
  checkQ(quiz.generateQuestion("all", mulberry32(s)));
  checkQ(quiz.generateQuestion("M1", mulberry32(s + 1000)), "M1");
  checkQ(quiz.generateQuestion("M2", mulberry32(s + 2000)), "M2");
}

// 每個 scheme 都當過一次正解、且每題唯一正解（多種子掃描）
pool.forEach(function (entry, idx) {
  for (var t = 0; t < 12; t++) {
    var q = quiz.generateQuestion(entry.level, mulberry32(idx * 100 + t + 7));
    checkQ(q, entry.level);
  }
});

// all 模式 M1、M2 皆會出現
var seenLv = {};
for (var s2 = 1; s2 <= 100; s2++) { seenLv[quiz.generateQuestion("all", mulberry32(s2 * 3 + 1)).level] = true; }
assert.ok(seenLv.M1 && seenLv.M2, "all 模式 M1、M2 皆出現");

// 種子化可重現
assert.deepStrictEqual(
  quiz.generateQuestion("all", mulberry32(42)),
  quiz.generateQuestion("all", mulberry32(42)),
  "同 seed 產生同一題"
);

// 病態 rng（常數）仍回傳合法題目 — 0 走 type A、0.6 走 type B 傾向，兩條路徑都驗
checkQ(quiz.generateQuestion("all", function () { return 0; }));
checkQ(quiz.generateQuestion("all", function () { return 0.6; }));

console.log("quiz-haishoku-data tests passed");
```

- [ ] **Step 2: 執行測試確認失敗**

Run: `node tests/quiz-haishoku-data.test.js`
Expected: FAIL — 現行 `quiz-haishoku-data.js` 未匯出 `confusable`／`satisfies`、條目無 `match`，且干擾未做混淆排除（`TypeError: quiz.confusable is not a function` 或唯一正解斷言失敗）。

- [ ] **Step 3: 以下列完整內容取代 `src/js/quiz-haishoku-data.js`**

```javascript
// 配色・色彩調和論測驗出題 — 純邏輯，不碰 DOM
// 題庫攤平自 haishoku-data.js（M1）與 harmony-data.js（M2）；顏色解析由渲染層/測試以 pccs-data.js 處理。
// 唯一正解：干擾項一律與正解「不可混淆」（可計算結構述詞 + 人工策展）；type B 另要求選項色數一致、湊不足回退 type A。
// 瀏覽器：以 <script> 載入（需先載入 pccs-data.js、haishoku-data.js、harmony-data.js）
// Node：可 require（測試用）

var _hai = (typeof module !== "undefined" && module.exports)
  ? require("./haishoku-data.js")
  : { HAISHOKU_CATEGORIES: HAISHOKU_CATEGORIES };
var _harm = (typeof module !== "undefined" && module.exports)
  ? require("./harmony-data.js")
  : { HARMONY_SECTIONS: HARMONY_SECTIONS };

// 記號解析（Node：用 haishoku-data 轉出的 parseColorNotation；瀏覽器：全域 parseColorNotation）
var parseNotation = (typeof module !== "undefined" && module.exports)
  ? _hai.parseColorNotation
  : parseColorNotation;

// scheme 名稱（同級內唯一）：title 後附 titleEn
function buildName(scheme) {
  return scheme.title + (scheme.titleEn ? "（" + scheme.titleEn + "）" : "");
}
function firstSentence(desc) {
  if (!desc) return "";
  var i = desc.indexOf("。");
  return i >= 0 ? desc.slice(0, i) : desc;
}

// rule → 可計算述詞 match（無法可靠演算者回 null，改由 EXTRA_CONFUSABLE 涵蓋）
function deriveMatch(rule) {
  if (!rule || !rule.type) return null;
  switch (rule.type) {
    case "hue-diff":
      if (rule.min === 0 && rule.max === 0) return { kind: "samehue" };
      return { kind: "huediff", min: rule.min, max: rule.max };
    case "same-tone": return { kind: "sametone" };
    case "different-tone-same-hue": return { kind: "samehue" };
    case "contrast-tone": return { kind: "samehue" };
    case "dominant": return { kind: "dominant" };
    case "hue-gradation": return { kind: "sametone", minN: 3 };
    case "lightness-gradation":
    case "saturation-gradation":
    case "tone-gradation": return { kind: "samehue", minN: 3 };
    case "dyad": return { kind: "huediff", min: 12, max: 12 };
    case "triad": return { kind: "spaced", gap: 8, n: 3 };
    case "tetrad": return { kind: "spaced", gap: 6, n: 4 };
    case "dominant-color":
    case "camaieu":
    case "tone-on-tone": return { kind: "samehue" };
    case "dominant-tone":
    case "tone-in-tone": return { kind: "sametone" };
    default: return null;
  }
}

// 範例配色是否滿足某 match 述詞
function satisfies(colors, match) {
  if (!match) return false;
  var parsed = colors.map(function (c) { return parseNotation(c); });
  var n = parsed.length;
  var allChrom = parsed.every(function (p) { return p.type === "chromatic"; });
  function sameHue() { return allChrom && parsed.every(function (p) { return p.hueNum === parsed[0].hueNum; }); }
  function sameTone() { return allChrom && parsed.every(function (p) { return p.toneId === parsed[0].toneId; }); }
  function cyc(a, b) { var d = Math.abs(a - b); return Math.min(d, 24 - d); }
  switch (match.kind) {
    case "samehue": return n >= (match.minN || 2) && sameHue();
    case "sametone": return n >= (match.minN || 2) && sameTone();
    case "huediff":
      if (n !== 2 || !allChrom) return false;
      var d = cyc(parsed[0].hueNum, parsed[1].hueNum);
      return d >= match.min && d <= match.max;
    case "dominant": return n >= 3 && allChrom && (sameHue() || sameTone());
    case "spaced": {
      if (n !== match.n || !allChrom) return false;
      var hues = parsed.map(function (p) { return p.hueNum; }).sort(function (a, b) { return a - b; });
      for (var i = 0; i < hues.length; i++) {
        var nx = hues[(i + 1) % hues.length];
        var g = (nx - hues[i] + 24) % 24; if (g === 0) g = 24;
        if (Math.abs(g - match.gap) > 1) return false;
      }
      return true;
    }
    default: return false;
  }
}

// ---- 建構統一題庫（含 match） ----
function buildPool() {
  var pool = [];
  _hai.HAISHOKU_CATEGORIES.forEach(function (cat) {
    if (cat.id === "accent" || cat.id === "separation") {
      var examples = [];
      cat.schemes.forEach(function (s) { examples = examples.concat(s.examples); });
      pool.push({ level: "M1", name: cat.title, examples: examples, desc: firstSentence(cat.description), match: null });
    } else {
      cat.schemes.forEach(function (s) {
        pool.push({ level: "M1", name: buildName(s), examples: s.examples, desc: firstSentence(s.description), match: deriveMatch(s.rule) });
      });
    }
  });
  _harm.HARMONY_SECTIONS.forEach(function (sec) {
    sec.schemes.forEach(function (s) {
      pool.push({ level: "M2", name: buildName(s), examples: s.examples, desc: firstSentence(s.description), match: deriveMatch(s.rule) });
    });
  });
  return pool;
}

var SCHEME_POOL = buildPool();

// ---- 可混淆關係 ----
// 無法可靠演算區分的語意對組（家族內兩兩互斥），鍵為 buildName 後的 name
var EXTRA_CONFUSABLE = [
  ["重點配色（Accent／アクセントカラー）", "分離配色（Separation／セパレーション）"],
  ["卡邁厄配色（Camaieu）", "仿卡邁厄配色（Faux Camaieu）", "同色系配色（Tone on Tone）"],
  ["主調色調配色（Dominant Tone）", "同色調配色（Tone in Tone）", "中間色調配色（Tonal）"],
  ["三色配色（Triad）", "分裂補色（Split Complementary）", "三色配色（Tricolor）"],
  ["二色配色（Dyad）", "雙色配色（Bicolor）"]
];

var _byName = {};
SCHEME_POOL.forEach(function (e) { _byName[e.name] = e; });

function _key(a, b) { return a < b ? a + "||" + b : b + "||" + a; }
var _extraSet = {};
EXTRA_CONFUSABLE.forEach(function (fam) {
  for (var i = 0; i < fam.length; i++) {
    for (var j = i + 1; j < fam.length; j++) { _extraSet[_key(fam[i], fam[j])] = true; }
  }
});

function _someExampleSatisfies(a, b) {
  if (!a || !b || !b.match) return false;
  return a.examples.some(function (ex) { return satisfies(ex.colors, b.match); });
}

// 對稱：a、b 的範例可能同時符合彼此定義，或同屬人工策展家族
function confusable(nameA, nameB) {
  if (nameA === nameB) return true;
  if (_extraSet[_key(nameA, nameB)]) return true;
  var a = _byName[nameA], b = _byName[nameB];
  return _someExampleSatisfies(a, b) || _someExampleSatisfies(b, a);
}

// ---- 出題 ----
// range ∈ {"all","M1","M2"}；rng 預設 Math.random，可注入種子 PRNG
// 回傳 { type:"A"|"B", level, schemeName, desc, answerIndex, displayExample, options }
function generateQuestion(range, rng) {
  range = range || "all";
  rng = rng || Math.random;
  function randInt(n) { return Math.min(Math.floor(rng() * n), n - 1); }
  function pickOne(arr) { return arr[randInt(arr.length)]; }
  function shuffle(arr) {
    for (var k = arr.length - 1; k > 0; k--) { var j = randInt(k + 1); var t = arr[k]; arr[k] = arr[j]; arr[j] = t; }
    return arr;
  }

  var candidatesPool = SCHEME_POOL.filter(function (e) { return range === "all" || e.level === range; });
  var answer = pickOne(candidatesPool);
  var level = answer.level;
  var displayExample = pickOne(answer.examples);
  var wantType = rng() < 0.5 ? "A" : "B";
  var targetCount = displayExample.colors.length;

  // 同級、非正解、與正解不可混淆
  var compatible = SCHEME_POOL.filter(function (e) {
    return e.level === level && e.name !== answer.name && !confusable(answer.name, e.name);
  });

  // type A：3 個相異名稱干擾（不限色數）
  function buildA() {
    var picks = shuffle(compatible.slice()).slice(0, 3);
    if (picks.length < 3) {
      // 保底（理論上不會發生）：同級任意非正解補滿，仍盡量避開混淆
      var extra = shuffle(SCHEME_POOL.filter(function (e) { return e.level === level && e.name !== answer.name; }));
      for (var i = 0; i < extra.length && picks.length < 3; i++) {
        if (picks.indexOf(extra[i]) === -1) picks.push(extra[i]);
      }
    }
    var o = shuffle([answer.name].concat(picks.map(function (d) { return d.name; })));
    return { type: "A", options: o, answerIndex: o.indexOf(answer.name) };
  }

  // type B：4 個同色數、相異 colors 的色塊組
  function buildB() {
    var bPool = shuffle(compatible.filter(function (e) {
      return e.examples.some(function (ex) { return ex.colors.length === targetCount; });
    }));
    var used = {}; used[displayExample.colors.join(",")] = true;
    var opts = [displayExample];
    for (var bi = 0; bi < bPool.length && opts.length < 4; bi++) {
      var exs = shuffle(bPool[bi].examples.filter(function (ex) { return ex.colors.length === targetCount; }));
      for (var ei = 0; ei < exs.length; ei++) {
        var keyc = exs[ei].colors.join(",");
        if (!used[keyc]) { used[keyc] = true; opts.push(exs[ei]); break; }
      }
    }
    if (opts.length < 4) return null; // 同色數非混淆兄弟不足 → 回退
    var o = shuffle(opts);
    return { type: "B", options: o, answerIndex: o.indexOf(displayExample) };
  }

  var built = (wantType === "B" ? buildB() : null) || buildA();

  return {
    type: built.type, level: level, schemeName: answer.name, desc: answer.desc,
    answerIndex: built.answerIndex, displayExample: displayExample, options: built.options
  };
}

// ---- Node 匯出（測試用） ----
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    SCHEME_POOL: SCHEME_POOL,
    buildName: buildName,
    firstSentence: firstSentence,
    satisfies: satisfies,
    confusable: confusable,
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
git commit -m "feat: enforce unique answer in 配色/調和論 quiz (confusable detection + equal color count + type-A fallback)"
```

---

## Task 2: 全測試與 DOM 冒煙驗證

- [ ] **Step 1: 跑全部資料層測試**

Run:
```bash
node tests/quiz-haishoku-data.test.js
node tests/haishoku-data.test.js
node tests/harmony-data.test.js
```
Expected: 皆 PASS（確認未破壞既有資料）。

- [ ] **Step 2: DOM 互動冒煙（確認頁面層仍正常）**

頁面 `quiz-haishoku.js` 介面（`generateQuestion` 回傳結構）未變，應照常運作。以瀏覽器開啟 `quiz-haishoku.html`：切換全部／只 M1／只 M2，各出數題，確認兩題型、tag、公布、連續答對皆正常，且**同一題不再出現 2 色與 3 色色塊組混雜**、選項無「兩個都對」。無 console 錯誤。

---

## Self-Review 紀錄

- **Spec 涵蓋**：唯一正解機制（干擾非混淆，Task1 generateBuild）、可計算 match 述詞表（deriveMatch/satisfies）、EXTRA_CONFUSABLE 策展（家族/成對）、confusable 預計算、type B 同色數 + type A 回退（buildB/buildA）、測試強化（已知重疊、對稱、唯一、同色數、回退、可重現、病態 rng）— 全部對應。
- **無佔位符**：完整檔案內容與指令皆具足。
- **型別一致**：pool 條目新增 `match`；`generateQuestion` 回傳結構（type/level/schemeName/desc/answerIndex/displayExample/options）不變，故 `quiz-haishoku.js` 無需改；新匯出 `satisfies`、`confusable` 供測試使用，名稱一致。
- **同一色相特例**：`hue-diff {0,0}` → `samehue`（非 huediff），確保 4 色同色相漸層被判為同一色相重疊（與已知測試案例一致）。
```
