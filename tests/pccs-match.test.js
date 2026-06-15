// pccs-match 測試 — 以 node tests/pccs-match.test.js 執行，無框架
const assert = require("node:assert");
const path = require("path");
const m = require(path.join(__dirname, "..", "src", "js", "pccs-match.js"));
const data = require(path.join(__dirname, "..", "src", "js", "pccs-data.js"));

// nearestPCCS 回傳完整欄位
const r = m.nearestPCCS("#e60033");
assert.ok(r && typeof r === "object", "nearestPCCS 回傳物件");
["notation", "toneZh", "hueName", "pccsHex"].forEach((k) =>
  assert.ok(k in r, "含欄位 " + k));

// 純色紅 #e60033 == 候選 v2，ΔE=0 → 最接近為 v2
assert.strictEqual(m.nearestPCCS("#e60033").notation, "v2", "純紅最接近 v2");
// 純黃 #ffd400 == v8
assert.strictEqual(m.nearestPCCS("#ffd400").notation, "v8", "純黃最接近 v8");

// 非精準比對：略偏的紅仍最接近 v2（驗證距離排序，而非剛好命中候選）
assert.strictEqual(m.nearestPCCS("#e30831").notation, "v2", "略偏紅仍 v2");
// 無效輸入 → null（不崩潰）
assert.strictEqual(m.nearestPCCS("not-a-hex"), null, "無效輸入回 null");
assert.strictEqual(m.nearestPCCS(""), null, "空字串回 null");

// 近白 → 對應無彩色（PCCS_GRAYS 的 W = #f5f5f5）
const white = m.nearestPCCS("#f5f5f5");
assert.strictEqual(white.toneZh, "無彩色", "近白為無彩色");
assert.strictEqual(white.notation, "W", "近白最接近 W");

// 候選涵蓋：彩色 = 24 色相 × 12 色調 = 288，且每個 (tone,hue) 唯一
const chro = m._candidates.filter((c) => c.toneZh !== "無彩色");
assert.strictEqual(chro.length, 288, "彩色候選 288");
const notations = new Set(chro.map((c) => c.notation));
assert.strictEqual(notations.size, 288, "288 個唯一標記（每色調都齊 24 色相）");
// 含奇數色相（1、3、23）與各色調
assert.ok(notations.has("v1") && notations.has("lt3") && notations.has("dkg23"),
  "奇數色相在各色調都有");

// 候選總數 = 288 + 無彩色筆數
assert.strictEqual(m._candidates.length, 288 + data.PCCS_GRAYS.length, "候選總數");

// Lab/ΔE：同色 ΔE 為 0
assert.strictEqual(m.deltaE76(m.hexToLab("#123456"), m.hexToLab("#123456")), 0, "同色 ΔE=0");

console.log("pccs-match tests passed");
