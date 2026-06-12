// Munsell 測驗出題 — 純邏輯，不碰 DOM
// 瀏覽器：以 <script> 載入（需先載入 pccs-data.js、munsell-data.js）
// Node：可 require（測試用）

var _pccs = (typeof module !== "undefined" && module.exports)
  ? require("./pccs-data.js")
  : { getColor: getColor, getNeutralColor: getNeutralColor, hexToRgb: hexToRgb };

var _md = (typeof module !== "undefined" && module.exports)
  ? require("./munsell-data.js")
  : { MUNSELL_REF: MUNSELL_REF };

// ---- 取得項目的顯示色 ----
function colorOf(entry) {
  return entry.tone === null
    ? _pccs.getNeutralColor(entry.neutralValue)
    : _pccs.getColor(entry.tone, entry.hue);
}

// ---- 兩 hex 的 sRGB 歐氏距離 ----
function colorDist(hexA, hexB) {
  var a = _pccs.hexToRgb(hexA), b = _pccs.hexToRgb(hexB);
  var dr = a.r - b.r, dg = a.g - b.g, db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

var MIN_COLOR_DIST = 40;   // 干擾項與正解最小色差（避免兩個幾乎一樣的色塊／標記）
var MAX_RESAMPLE = 200;    // 抽題重試上限（防禦）

// ---- 出題 ----
// type A：給色選標記；type B：給標記選色
// rng：回傳 [0,1) 的隨機函式（預設 Math.random；測試可注入種子 PRNG）
// 回傳：{ type:"A"|"B", answerIndex, items:[entry×4] }
function generateQuestion(rng) {
  rng = rng || Math.random;
  function randInt(n) { return Math.min(Math.floor(rng() * n), n - 1); }

  var pool = _md.MUNSELL_REF;
  var type = rng() < 0.5 ? "A" : "B";

  var chosen = null;
  for (var attempt = 0; attempt < MAX_RESAMPLE && chosen === null; attempt++) {
    var ansIdx = randInt(pool.length);
    var answer = pool[ansIdx];
    var ansColor = colorOf(answer);
    var distractors = [], seen = {}, guard = 0;
    seen[ansIdx] = true;
    while (distractors.length < 3 && guard++ < 100) {
      var di = randInt(pool.length);
      if (seen[di]) continue;
      var cand = pool[di];
      var candColor = colorOf(cand);
      // 與正解、以及已選干擾項皆須達色差門檻 → 4 選項兩兩可辨（含排除重複色卡，如同時收錄於色相與彩度的 v16）
      if (colorDist(ansColor, candColor) < MIN_COLOR_DIST) continue;
      var tooClose = distractors.some(function (d) {
        return colorDist(candColor, colorOf(d)) < MIN_COLOR_DIST;
      });
      if (tooClose) continue;
      seen[di] = true;
      distractors.push(cand);
    }
    if (distractors.length === 3) chosen = { answer: answer, distractors: distractors };
  }

  // 保底：病態 rng 抽不到 → 取固定 4 個色差明顯的項目（紅/黃/藍綠/藍紫）
  if (chosen === null) {
    chosen = { answer: pool[0], distractors: [pool[2], pool[5], pool[7]] };
  }

  // 組成 items 並以 rng 洗牌（Fisher–Yates）
  var items = [chosen.answer].concat(chosen.distractors);
  for (var i = items.length - 1; i > 0; i--) {
    var j = randInt(i + 1);
    var tmp = items[i]; items[i] = items[j]; items[j] = tmp;
  }
  var answerIndex = items.indexOf(chosen.answer);

  return { type: type, answerIndex: answerIndex, items: items };
}

// ---- Node 匯出（測試用） ----
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    colorOf: colorOf,
    colorDist: colorDist,
    MIN_COLOR_DIST: MIN_COLOR_DIST,
    generateQuestion: generateQuestion
  };
}
