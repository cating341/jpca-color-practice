// Munsell 色彩體系靜態資料與解析 — 不碰 DOM
// 瀏覽器：以 <script> 載入（需先載入 pccs-data.js）；Node：可 require（測試用）
// 色塊顏色一律由 pccs-data.js 的 getColor／getNeutralColor 產生，本檔只存對映關係。

// ---- Munsell 標記解析 ----
// 有彩："7R5.0/14.0" → { hue:"7R", value:5.0, chroma:14.0 }
// 無彩："N9.5"       → { hue:"N",  value:9.5, chroma:0 }
function parseMunsell(str) {
  if (typeof str !== "string") throw new Error("parseMunsell: not a string");
  var neutral = str.match(/^N(\d+(?:\.\d+)?)$/);
  if (neutral) {
    return { hue: "N", value: parseFloat(neutral[1]), chroma: 0 };
  }
  // 色相 = 數字前綴 + 字母（如 7R、10RP、8GY、9PB）；接著 明度/彩度
  var chro = str.match(/^(\d+(?:\.\d+)?)([A-Z]+)(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (chro) {
    return { hue: chro[1] + chro[2], value: parseFloat(chro[3]), chroma: parseFloat(chro[4]) };
  }
  throw new Error("parseMunsell: invalid notation " + str);
}

// ---- 10 主要色相環（各以 5 為代表，色用 PCCS vivid 近似色相） ----
// vivid：該色相純色（vivid）的 Munsell 記號 → 斜線後即該色相可達的最大彩度
//        值取自 PCCS 純色對應 Munsell（與 ref/IMG_1378~1380 的 vivid 9s 項目一致；
//        ref 未列的 YR/G/RP 取自 tee-room.info PCCS ビビッドトーン一覧）
var MUNSELL_HUE_WHEEL = [
  { code: "R",  munsell: "5R",  zh: "紅",   tone: "v", hue: 2,  vivid: "4R4.5/14" },
  { code: "YR", munsell: "5YR", zh: "黃紅", tone: "v", hue: 5,  vivid: "4YR6/13.5" },
  { code: "Y",  munsell: "5Y",  zh: "黃",   tone: "v", hue: 8,  vivid: "5Y8/13" },
  { code: "GY", munsell: "5GY", zh: "黃綠", tone: "v", hue: 10, vivid: "3GY7/12" },
  { code: "G",  munsell: "5G",  zh: "綠",   tone: "v", hue: 12, vivid: "3G5.5/11" },
  { code: "BG", munsell: "5BG", zh: "藍綠", tone: "v", hue: 14, vivid: "5BG4.5/10" },
  { code: "B",  munsell: "5B",  zh: "藍",   tone: "v", hue: 16, vivid: "5B4/10" },
  { code: "PB", munsell: "5PB", zh: "藍紫", tone: "v", hue: 19, vivid: "6PB3.5/11.5" },
  { code: "P",  munsell: "5P",  zh: "紫",   tone: "v", hue: 22, vivid: "7P3.5/11.5" },
  { code: "RP", munsell: "5RP", zh: "紅紫", tone: "v", hue: 24, vivid: "6RP4/12.5" }
];

// ---- 40 色相實測 HEX（Munsell renotation，V=5、C=10，彩度一致） ----
// 來源：erwinkn/munsell-json（1943 renotation 資料，illuminant C→D65，
//       超出 sRGB 者映射到最接近色）。每族取 2.5/5/7.5/10 四個實測子階。
// ⚠️ 本陣列為外部權威「量測」色票，無法由 pccs-data 推導，是本檔唯一硬編色彩處；
//    其餘色塊仍一律由 pccs-data 的 getColor／getNeutralColor 產生。
var MUNSELL_HUE_ORDER = ["R", "YR", "Y", "GY", "G", "BG", "B", "PB", "P", "RP"];
var MUNSELL_HUE_SAMPLES = {
  R:  [{ n: "2.5R",  hex: "#c25662" }, { n: "5R",  hex: "#c35656" }, { n: "7.5R",  hex: "#c3584a" }, { n: "10R",  hex: "#c15a38" }],
  YR: [{ n: "2.5YR", hex: "#bc5f29" }, { n: "5YR", hex: "#b56419" }, { n: "7.5YR", hex: "#ae6902" }, { n: "10YR", hex: "#a56e00" }],
  Y:  [{ n: "2.5Y",  hex: "#9d7200" }, { n: "5Y",  hex: "#947600" }, { n: "7.5Y",  hex: "#8b7a00" }, { n: "10Y",  hex: "#817d00" }],
  GY: [{ n: "2.5GY", hex: "#748100" }, { n: "5GY", hex: "#648400" }, { n: "7.5GY", hex: "#49890c" }, { n: "10GY", hex: "#298b2f" }],
  G:  [{ n: "2.5G",  hex: "#008d4d" }, { n: "5G",  hex: "#008e5d" }, { n: "7.5G",  hex: "#008e67" }, { n: "10G",  hex: "#008e70" }],
  BG: [{ n: "2.5BG", hex: "#008f7a" }, { n: "5BG", hex: "#008e87" }, { n: "7.5BG", hex: "#008e92" }, { n: "10BG", hex: "#008d9e" }],
  B:  [{ n: "2.5B",  hex: "#008ba7" }, { n: "5B",  hex: "#0089b1" }, { n: "7.5B",  hex: "#0086b6" }, { n: "10B",  hex: "#0083ba" }],
  PB: [{ n: "2.5PB", hex: "#1d7fbc" }, { n: "5PB", hex: "#427bbd" }, { n: "7.5PB", hex: "#6575bb" }, { n: "10PB", hex: "#7b6fb8" }],
  P:  [{ n: "2.5P",  hex: "#896ab2" }, { n: "5P",  hex: "#9567ac" }, { n: "7.5P",  hex: "#a062a3" }, { n: "10P",  hex: "#a95f9a" }],
  RP: [{ n: "2.5RP", hex: "#b15c90" }, { n: "5RP", hex: "#b95982" }, { n: "7.5RP", hex: "#bd5777" }, { n: "10RP", hex: "#c0566d" }]
};

// 兩 HEX 之 sRGB 線性內插（f=0→A、f=1→B）；本檔自帶、不跨檔依賴。
function mix2(hexA, hexB, f) {
  function ch(h, i) { return parseInt(h.slice(i, i + 2), 16); }
  function c(v) { return ("0" + Math.round(v).toString(16)).slice(-2); }
  var ra = ch(hexA, 1), ga = ch(hexA, 3), ba = ch(hexA, 5);
  var rb = ch(hexB, 1), gb = ch(hexB, 3), bb = ch(hexB, 5);
  return "#" + c(ra + (rb - ra) * f) + c(ga + (gb - ga) * f) + c(ba + (bb - ba) * f);
}

// 回傳某族 1–10 連續色尺：[{ step:1..10, hex, measured }]
// 錨點（依色相位置）：pos0＝前一族的 10、pos2.5/5/7.5/10＝本族實測子階。
// step5→實測 5X、step10→實測 10X（measured=true）；其餘為內插。
function munsellFamilyRamp(code) {
  var fam = MUNSELL_HUE_SAMPLES[code];
  if (!fam) return null;
  var idx = MUNSELL_HUE_ORDER.indexOf(code);
  var prev10 = MUNSELL_HUE_SAMPLES[MUNSELL_HUE_ORDER[(idx + 9) % 10]][3].hex;
  var anchors = [
    { p: 0,   hex: prev10 },
    { p: 2.5, hex: fam[0].hex },
    { p: 5,   hex: fam[1].hex },
    { p: 7.5, hex: fam[2].hex },
    { p: 10,  hex: fam[3].hex }
  ];
  var out = [];
  for (var n = 1; n <= 10; n++) {
    var hex;
    if (n >= 10) {
      hex = fam[3].hex;
    } else {
      for (var k = 0; k < anchors.length - 1; k++) {
        if (n >= anchors[k].p && n <= anchors[k + 1].p) {
          var t = (n - anchors[k].p) / (anchors[k + 1].p - anchors[k].p);
          hex = mix2(anchors[k].hex, anchors[k + 1].hex, t);
          break;
        }
      }
    }
    out.push({ step: n, hex: hex, measured: (n === 5 || n === 10) });
  }
  return out;
}

// ---- PCCS ↔ Munsell 對照表（來源：ref/IMG_1378 色相、ref/IMG_1379 明度） ----
// group: "hue"（IMG_1378）｜"value"（IMG_1379）
// lean:  "yellow"（黃み寄り）｜"blue"（青み寄り）｜null
// tone/hue: 對映 pccs-data 的有彩色；無彩色 tone=null、改用 neutralValue
var MUNSELL_REF = [
  // ── IMG_1378：色相對照（黃み寄り／青み寄り） ──
  { group: "hue", category: "赤", lean: "yellow", pccs: "v3",  tone: "v",  hue: 3,  munsell: "7R5.0/14.0",   pccsTriple: "3:yR-5.0-9s" },
  { group: "hue", category: "赤", lean: "blue",   pccs: "v1",  tone: "v",  hue: 1,  munsell: "10RP4.0/13.5", pccsTriple: "1:pR-4.0-9s" },
  { group: "hue", category: "黃", lean: "yellow", pccs: "v8",  tone: "v",  hue: 8,  munsell: "5Y8.0/13.0",   pccsTriple: "8:Y-8.0-9s" },
  { group: "hue", category: "黃", lean: "blue",   pccs: "v9",  tone: "v",  hue: 9,  munsell: "8Y7.5/12.0",   pccsTriple: "9:gY-7.5-9s" },
  { group: "hue", category: "綠", lean: "yellow", pccs: "v11", tone: "v",  hue: 11, munsell: "8GY6.0/11.5",  pccsTriple: "11:yG-6.0-9s" },
  { group: "hue", category: "綠", lean: "blue",   pccs: "v14", tone: "v",  hue: 14, munsell: "5BG4.5/10.0",  pccsTriple: "14:BG-4.5-9s" },
  { group: "hue", category: "青", lean: "yellow", pccs: "v16", tone: "v",  hue: 16, munsell: "5B4.0/10.0",   pccsTriple: "16:gB-4.0-9s" },
  { group: "hue", category: "青", lean: "blue",   pccs: "v19", tone: "v",  hue: 19, munsell: "6PB3.5/11.5",  pccsTriple: "19:pB-3.5-9s" },
  { group: "hue", category: "粉", lean: "yellow", pccs: "b2",  tone: "b",  hue: 2,  munsell: "4R6.0/12.0",   pccsTriple: "2:R-6.0-8s" },
  { group: "hue", category: "粉", lean: "blue",   pccs: "b24", tone: "b",  hue: 24, munsell: "6RP5.5/10.5",  pccsTriple: "24:RP-5.5-8s" },
  { group: "hue", category: "茶", lean: "yellow", pccs: "dk6", tone: "dk", hue: 6,  munsell: "8YR3.5/6.0",   pccsTriple: "6:yO-3.5-5s" },
  { group: "hue", category: "茶", lean: "blue",   pccs: "dk2", tone: "dk", hue: 2,  munsell: "4R2.5/6.0",    pccsTriple: "2:R-2.5-5s" },

  // ── IMG_1379：明度對照（有彩 Y 系／PB 系） ──
  { group: "value", category: "明度有彩", lean: null, pccs: "p8+",   tone: "p",   hue: 8,  munsell: "5Y9.0/3.0",  pccsTriple: "8:Y-9.0-3s" },
  { group: "value", category: "明度有彩", lean: null, pccs: "lt20+",  tone: "lt",  hue: 20, munsell: "9PB6.0/7.0", pccsTriple: "20:V-6.0-6s" },
  { group: "value", category: "明度有彩", lean: null, pccs: "ltg8",   tone: "ltg", hue: 8,  munsell: "5Y7.5/2.0",  pccsTriple: "8:Y-7.5-2s" },
  { group: "value", category: "明度有彩", lean: null, pccs: "sf20",   tone: "sf",  hue: 20, munsell: "9PB5.0/5.5", pccsTriple: "20:V-5.0-5s" },
  { group: "value", category: "明度有彩", lean: null, pccs: "g8",     tone: "g",   hue: 8,  munsell: "5Y4.5/2.0",  pccsTriple: "8:Y-4.5-2s" },
  { group: "value", category: "明度有彩", lean: null, pccs: "d20",    tone: "d",   hue: 20, munsell: "9PB3.5/5.5", pccsTriple: "20:V-3.5-5s" },
  { group: "value", category: "明度有彩", lean: null, pccs: "dkg8",   tone: "dkg", hue: 8,  munsell: "5Y2.5/1.5",  pccsTriple: "8:Y-2.5-2s" },
  { group: "value", category: "明度有彩", lean: null, pccs: "dk20",   tone: "dk",  hue: 20, munsell: "9PB2.0/5.0", pccsTriple: "20:V-2.0-5s" },

  // ── IMG_1379：無彩色 ──
  { group: "value", category: "無彩色", lean: null, pccs: "W",      tone: null, hue: null, neutralValue: 9.5, munsell: "N9.5", pccsTriple: "n-9.5" },
  { group: "value", category: "無彩色", lean: null, pccs: "Gy-7.0", tone: null, hue: null, neutralValue: 7.0, munsell: "N7.0", pccsTriple: "n-7.0" },
  { group: "value", category: "無彩色", lean: null, pccs: "Gy-5.5", tone: null, hue: null, neutralValue: 5.5, munsell: "N5.5", pccsTriple: "n-5.5" },
  { group: "value", category: "無彩色", lean: null, pccs: "Bk",     tone: null, hue: null, neutralValue: 1.5, munsell: "N1.5", pccsTriple: "n-1.5" },

  // ── IMG_1380：彩度對照（同色相，彩度由高到低） ──
  { group: "chroma", category: "赤",   lean: null, pccs: "v2",    tone: "v",   hue: 2,  munsell: "4R4.5/14.0",  pccsTriple: "2:R-4.5-9s" },
  { group: "chroma", category: "赤",   lean: null, pccs: "d2",    tone: "d",   hue: 2,  munsell: "4R4.5/6.5",   pccsTriple: "2:R-4.5-5s" },
  { group: "chroma", category: "赤",   lean: null, pccs: "p2+",   tone: "p",   hue: 2,  munsell: "4R8.0/3.5",   pccsTriple: "2:R-8.0-3s" },
  { group: "chroma", category: "黃綠", lean: null, pccs: "v10",   tone: "v",   hue: 10, munsell: "3GY7.0/12.0", pccsTriple: "10:YG-7.0-9s" },
  { group: "chroma", category: "黃綠", lean: null, pccs: "sf10",  tone: "sf",  hue: 10, munsell: "3GY7.0/5.5",  pccsTriple: "10:YG-7.0-5s" },
  { group: "chroma", category: "黃綠", lean: null, pccs: "ltg10", tone: "ltg", hue: 10, munsell: "3GY7.5/2.0",  pccsTriple: "10:YG-7.5-2s" },
  { group: "chroma", category: "青",   lean: null, pccs: "v16",   tone: "v",   hue: 16, munsell: "5B4.0/10.0",  pccsTriple: "16:gB-4.0-9s" },
  { group: "chroma", category: "青",   lean: null, pccs: "d16",   tone: "d",   hue: 16, munsell: "5B4.0/5.0",   pccsTriple: "16:gB-4.0-5s" },
  { group: "chroma", category: "青",   lean: null, pccs: "g16",   tone: "g",   hue: 16, munsell: "5B4.0/2.0",   pccsTriple: "16:gB-4.0-2s" },
  { group: "chroma", category: "紫",   lean: null, pccs: "v22",   tone: "v",   hue: 22, munsell: "7P3.5/11.5",  pccsTriple: "22:P-3.5-9s" },
  { group: "chroma", category: "紫",   lean: null, pccs: "d22",   tone: "d",   hue: 22, munsell: "7P3.5/5.5",   pccsTriple: "22:P-3.5-5s" },
  { group: "chroma", category: "紫",   lean: null, pccs: "dkg22", tone: "dkg", hue: 22, munsell: "7P1.5/1.5",   pccsTriple: "22:P-1.5-2s" }
];

// ---- Node 匯出（測試用；瀏覽器中此區塊不執行） ----
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    parseMunsell: parseMunsell,
    MUNSELL_HUE_WHEEL: MUNSELL_HUE_WHEEL,
    MUNSELL_REF: MUNSELL_REF,
    MUNSELL_HUE_ORDER: MUNSELL_HUE_ORDER,
    MUNSELL_HUE_SAMPLES: MUNSELL_HUE_SAMPLES,
    munsellFamilyRamp: munsellFamilyRamp
  };
}
