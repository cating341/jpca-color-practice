// 最接近 PCCS 色比對 — 不碰 DOM
// 瀏覽器：以 <script> 載入（須在 pccs-data.js 之後），定義 window.nearestPCCS
// Node：可 require（測試用），自動 require ./pccs-data.js
(function (root) {
  "use strict";

  // 取得相依：Node 走 require，瀏覽器走全域
  var data = (typeof module !== "undefined" && module.exports)
    ? require("./pccs-data.js")
    : root;
  var PCCS_HUES = data.PCCS_HUES;
  var PCCS_TONES = data.PCCS_TONES;
  var PCCS_GRAYS = data.PCCS_GRAYS;
  var mixColor = data.mixColor;
  var hexToRgb = data.hexToRgb;

  // ---- sRGB → CIE Lab（D65）----
  function srgbToLinear(c) {
    c = c / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  function hexToLab(hex) {
    var rgb = hexToRgb(hex);
    var r = srgbToLinear(rgb.r), g = srgbToLinear(rgb.g), b = srgbToLinear(rgb.b);
    var x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
    var y = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 1.0;
    var z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
    function f(t) { return t > 0.008856 ? Math.cbrt(t) : (7.787 * t + 16 / 116); }
    var fx = f(x), fy = f(y), fz = f(z);
    return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
  }
  function deltaE76(p, q) {
    var dL = p.L - q.L, da = p.a - q.a, db = p.b - q.b;
    return Math.sqrt(dL * dL + da * da + db * db);
  }

  // ---- 候選色表（建一次）----
  function buildCandidates() {
    var list = [];
    for (var h = 0; h < PCCS_HUES.length; h++) {       // 24 色相（含奇數內插）
      var hue = PCCS_HUES[h];
      for (var t = 0; t < PCCS_TONES.length; t++) {     // 12 色調
        var tone = PCCS_TONES[t];
        var hex = mixColor(hue.vivid, tone.mix);        // tone 'v' 無 mix → 回傳純色
        list.push({
          notation: tone.id + hue.num,
          toneZh: tone.zhName,
          hueName: hue.jpName,
          pccsHex: hex,
          lab: hexToLab(hex)
        });
      }
    }
    for (var g = 0; g < PCCS_GRAYS.length; g++) {       // 無彩色
      var gr = PCCS_GRAYS[g];
      list.push({
        notation: gr.symbol,
        toneZh: "無彩色",
        hueName: "",
        pccsHex: gr.hex,
        lab: hexToLab(gr.hex)
      });
    }
    return list;
  }
  var CANDIDATES = buildCandidates();

  function nearestPCCS(hex) {
    if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
    var target = hexToLab(hex);
    var best = null, bestD = Infinity;
    for (var i = 0; i < CANDIDATES.length; i++) {
      var d = deltaE76(target, CANDIDATES[i].lab);
      if (d < bestD) { bestD = d; best = CANDIDATES[i]; }
    }
    return {
      notation: best.notation,
      toneZh: best.toneZh,
      hueName: best.hueName,
      pccsHex: best.pccsHex
    };
  }

  // ---- 導出 ----
  root.nearestPCCS = nearestPCCS;        // 瀏覽器：window.nearestPCCS
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      nearestPCCS: nearestPCCS,
      hexToLab: hexToLab,
      deltaE76: deltaE76,
      _candidates: CANDIDATES
    };
  }
})(typeof window !== "undefined" ? window : this);
