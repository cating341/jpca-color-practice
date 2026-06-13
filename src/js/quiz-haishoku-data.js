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
