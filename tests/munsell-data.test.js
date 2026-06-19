// Munsell 資料層測試 — node tests/munsell-data.test.js，無框架
const assert = require("node:assert");
const path = require("path");
const pccs = require(path.join(__dirname, "..", "src", "js", "pccs-data.js"));
const m = require(path.join(__dirname, "..", "src", "js", "munsell-data.js"));

// ---- parseMunsell：有彩 ----
var p = m.parseMunsell("7R5.0/14.0");
assert.strictEqual(p.hue, "7R", "7R5.0/14.0 hue=7R");
assert.strictEqual(p.value, 5.0, "7R5.0/14.0 value=5.0");
assert.strictEqual(p.chroma, 14.0, "7R5.0/14.0 chroma=14.0");
var p2 = m.parseMunsell("10RP4.0/13.5");
assert.strictEqual(p2.hue, "10RP", "10RP hue");
assert.strictEqual(p2.value, 4.0, "10RP value");
assert.strictEqual(p2.chroma, 13.5, "10RP chroma");
var p3 = m.parseMunsell("9PB6.0/7.0");
assert.strictEqual(p3.hue, "9PB", "9PB hue");

// ---- parseMunsell：無彩 ----
var n = m.parseMunsell("N9.5");
assert.strictEqual(n.hue, "N", "N9.5 hue=N");
assert.strictEqual(n.value, 9.5, "N9.5 value=9.5");
assert.strictEqual(n.chroma, 0, "N9.5 chroma=0");

// ---- parseMunsell：壞輸入丟錯 ----
assert.throws(function () { m.parseMunsell("xyz"); }, "壞字串丟錯");

// ---- 10 主要色相環 ----
assert.strictEqual(m.MUNSELL_HUE_WHEEL.length, 10, "色相環 10 筆");
var codes = m.MUNSELL_HUE_WHEEL.map(function (h) { return h.code; });
assert.deepStrictEqual(
  codes, ["R", "YR", "Y", "GY", "G", "BG", "B", "PB", "P", "RP"],
  "色相環順序 R..RP"
);
m.MUNSELL_HUE_WHEEL.forEach(function (h) {
  assert.ok(typeof pccs.getColor(h.tone, h.hue) === "string", h.code + " 可取色");
  // 純色 vivid Munsell 可解析，最大彩度（斜線後）為正且在合理上限內
  var v = m.parseMunsell(h.vivid);
  assert.ok(v.chroma > 0 && v.chroma <= 20, h.code + " 純色最大彩度合理：" + v.chroma);
  assert.ok(v.value >= 0 && v.value <= 10, h.code + " 純色明度在 0–10");
});

// ---- MUNSELL_REF 對照表 ----
assert.strictEqual(m.MUNSELL_REF.length, 36, "對照表 36 筆");
var hueGroup = m.MUNSELL_REF.filter(function (e) { return e.group === "hue"; });
var valGroup = m.MUNSELL_REF.filter(function (e) { return e.group === "value"; });
var chromaGroup = m.MUNSELL_REF.filter(function (e) { return e.group === "chroma"; });
assert.strictEqual(hueGroup.length, 12, "色相群 12 筆");
assert.strictEqual(valGroup.length, 12, "明度群 12 筆");
assert.strictEqual(chromaGroup.length, 12, "彩度群 12 筆");
var neutrals = m.MUNSELL_REF.filter(function (e) { return e.tone === null; });
assert.strictEqual(neutrals.length, 4, "無彩 4 筆");

m.MUNSELL_REF.forEach(function (e) {
  var parsed = m.parseMunsell(e.munsell);
  assert.ok(parsed.value >= 0 && parsed.value <= 10, e.munsell + " value 在 0–10");
  assert.ok(parsed.chroma >= 0, e.munsell + " chroma ≥ 0");
  if (e.tone === null) {
    assert.ok(e.neutralValue >= 1.5 && e.neutralValue <= 9.5, e.pccs + " neutralValue 在 1.5–9.5");
    assert.ok(typeof pccs.getNeutralColor(e.neutralValue) === "string", e.pccs + " 無彩可取色");
  } else {
    assert.ok(e.hue >= 1 && e.hue <= 24, e.pccs + " hue 在 1–24");
    assert.ok(typeof pccs.getColor(e.tone, e.hue) === "string", e.pccs + " 有彩可取色");
  }
});

// ---- MUNSELL_HUE_SAMPLES：40 色相實測 HEX（renotation V5/C10） ----
var FAMS = ["R", "YR", "Y", "GY", "G", "BG", "B", "PB", "P", "RP"];
assert.deepStrictEqual(Object.keys(m.MUNSELL_HUE_SAMPLES), FAMS, "SAMPLES 含 10 族、順序 R..RP");
FAMS.forEach(function (f) {
  var arr = m.MUNSELL_HUE_SAMPLES[f];
  assert.strictEqual(arr.length, 4, f + " 族 4 個子階");
  var subs = ["2.5", "5", "7.5", "10"];
  arr.forEach(function (e, i) {
    assert.strictEqual(e.n, subs[i] + f, f + " 第 " + i + " 筆 notation=" + subs[i] + f);
    assert.ok(/^#[0-9a-f]{6}$/.test(e.hex), f + " " + e.n + " hex 合法：" + e.hex);
  });
});
assert.strictEqual(m.MUNSELL_HUE_SAMPLES.R[1].hex, "#c35656", "5R 實測色");
assert.strictEqual(m.MUNSELL_HUE_SAMPLES.B[3].hex, "#0083ba", "10B 實測色");

// ---- munsellFamilyRamp：1–10 連續色尺（4 實測錨點＋前族 10 內插） ----
var rampR = m.munsellFamilyRamp("R");
assert.strictEqual(rampR.length, 10, "R 族色尺 10 階");
rampR.forEach(function (s, i) {
  assert.strictEqual(s.step, i + 1, "step 依序 1..10");
  assert.ok(/^#[0-9a-f]{6}$/.test(s.hex), "step " + s.step + " hex 合法：" + s.hex);
});
// 端點為實測色
assert.strictEqual(rampR[4].hex, "#c35656", "step5 = 實測 5R");
assert.strictEqual(rampR[4].measured, true, "step5 標記 measured");
assert.strictEqual(rampR[9].hex, "#c15a38", "step10 = 實測 10R");
assert.strictEqual(rampR[9].measured, true, "step10 標記 measured");
assert.strictEqual(rampR[0].measured, false, "step1 為內插（非 measured）");
// 各族都能產生 10 階
m.MUNSELL_HUE_ORDER.forEach(function (f) {
  assert.strictEqual(m.munsellFamilyRamp(f).length, 10, f + " 族色尺 10 階");
  assert.strictEqual(m.munsellFamilyRamp(f)[4].hex, m.MUNSELL_HUE_SAMPLES[f][1].hex, f + " step5 = 實測 5" + f);
});
// 無效族碼回 null
assert.strictEqual(m.munsellFamilyRamp("ZZ"), null, "無效族碼回 null");

console.log("munsell-data tests passed");
