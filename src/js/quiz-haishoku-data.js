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
      // 保底：此 scheme 所有 example 配色都已被用過（極罕見——需同級配色高度重疊）→ 取首個，可能視覺重複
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
