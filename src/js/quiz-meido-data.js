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
