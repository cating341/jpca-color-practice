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
// luma/255→[0,1]，×10→[0,10]，再×10 四捨五入後÷10 得到 1 位小數
function meidoScale10(luma) {
  return Math.round(luma / 255 * 10 * 10) / 10;
}

// ---- 出題參數 ----
var ALL_TONE_IDS = _pccs.PCCS_TONES.map(function (t) { return t.id; }); // 12 色調
var SIMILAR_HUE_WINDOW = 2;   // 類似色系：色相落在基準 ±2 環狀窗
var MIXED_MIN_HUE_DIFF = 4;   // 混合色相：兩兩色相環狀差 ≥4
var MIN_MEIDO_GAP = 24;       // 答案與第二名明度差下限（0–255）
var MAX_RESAMPLE = 200;       // 單題重抽上限（防禦）

// 環狀色相差（前提：a、b 皆在 1–24）
function hueDiff(a, b) {
  var d = Math.abs(a - b);
  return Math.min(d, 24 - d);
}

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
  function wrapHue(h) { return ((h - 1) % 24 + 24) % 24 + 1; }           // 正規化 1..24（雙模，負值亦安全）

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
  // 次極值（極值以外，依 ask 排名第二者）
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
  // 保底一：門檻未達但有合法抽樣 → 用最後一次（極罕見；此時可能有並列，first-wins 與測試一致）
  if (colors === null && fallback !== null) { colors = fallback; answerIndex = fallbackIdx; }
  // 保底二：病態 rng 連合法抽樣都拿不到 → 固定 4 色，確保永不回傳 null
  // p8/v8/dk8/dkg8 相鄰明度差皆 ≥24，最高/最低問法都有清楚答案（注意：此保底不保證符合 mode 色相條件）
  if (colors === null) {
    colors = [
      { toneId: "p", hueNum: 8 }, { toneId: "v", hueNum: 8 },
      { toneId: "dk", hueNum: 8 }, { toneId: "dkg", hueNum: 8 }
    ];
    var ls = colors.map(function (x) { return meidoOf(x.toneId, x.hueNum); });
    answerIndex = extremeIndex(ls);
  }

  return { mode: mode, ask: ask, colors: colors, answerIndex: answerIndex };
}

// ---- Node 匯出（測試用；瀏覽器中此區塊不執行） ----
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    meidoOf: meidoOf,
    meidoScale10: meidoScale10,
    hueDiff: hueDiff,
    SIMILAR_HUE_WINDOW: SIMILAR_HUE_WINDOW,
    MIXED_MIN_HUE_DIFF: MIXED_MIN_HUE_DIFF,
    MIN_MEIDO_GAP: MIN_MEIDO_GAP,
    generateQuestion: generateQuestion
  };
}
