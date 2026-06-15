# 完整 24 色票標註最接近 PCCS 色 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在四季頁「完整 24 色票」每格下方標出最接近的 PCCS 色（標記＋色調中文·色相名），比對目標由既有 `pccs-data.js` 推導（全部 24 色相 × 12 色調 ＋ 無彩色），距離用 sRGB→Lab 的 ΔE76。

**Architecture:** 新增純函式模組 `pccs-match.js`（瀏覽器讀全域、Node 可 require，沿用 `pccs-data.js` 模式），建一次候選色表並導出 `nearestPCCS(hex)`。`seasons.js` 的 `fullCell()` 改為「色塊＋格下標記」並呼叫 `nearestPCCS`，附回退防護。`seasons.html` 依序加載相依腳本，`seasons.css` 將 `.full-cell` 改為小卡。

**Tech Stack:** 純 vanilla HTML/CSS/JS，無 build step。測試沿用既有 `node tests/*.test.js`（node:assert，無框架）。

---

## 重要前提

- ⚠️ 候選色須遍歷 `PCCS_HUES`（**全部 24 色相**，奇數色相已由 `interpolateHex` 內插出 `vivid`），**不可**只用 `PCCS_HUE_BASE`（僅 12 偶數）。每個色調都涵蓋 24 色相。
- `pccs-data.js` 已 `module.exports` 出 `PCCS_HUES / PCCS_TONES / PCCS_GRAYS / mixColor / hexToRgb`。瀏覽器中這些為全域（top-level `var` 與函式宣告）。
- 既有 `fullCell` 的點擊/鍵盤複製靠事件委派 `closest('[data-hex]')`；新結構的子元素都在帶 `data-hex` 的 `.full-cell` 內，複製行為不受影響。

## 檔案結構

| 檔案 | 動作 | 責任 |
|---|---|---|
| `src/js/pccs-match.js` | 新增 | 建候選 PCCS 色表；`nearestPCCS(hex)`；`hexToLab`/`deltaE76`。不碰 DOM |
| `tests/pccs-match.test.js` | 新增 | 純函式測試（最近鄰正確性、候選涵蓋 24×12、無彩色對應） |
| `src/seasons.html` | 修改 | 加載 `pccs-data.js`、`pccs-match.js`（在 `seasons.js` 之前） |
| `src/js/seasons.js` | 修改 | `fullCell()` 顯示最接近 PCCS 標記＋回退防護＋aria |
| `src/css/seasons.css` | 修改 | `.full-cell` 改小卡樣式 |

---

## Task 1: `pccs-match.js` ＋ 測試（TDD）

**Files:**
- Create: `src/js/pccs-match.js`
- Test: `tests/pccs-match.test.js`

- [ ] **Step 1: 先寫失敗測試**

Create `tests/pccs-match.test.js`:

```js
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
```

- [ ] **Step 2: 執行確認失敗**

Run: `node tests/pccs-match.test.js`
Expected: FAIL — `Cannot find module '.../src/js/pccs-match.js'`

- [ ] **Step 3: 實作 `pccs-match.js`**

Create `src/js/pccs-match.js`:

```js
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
    if (!hex) return null;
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
```

- [ ] **Step 4: 執行確認通過**

Run: `node tests/pccs-match.test.js`
Expected: PASS，輸出 `pccs-match tests passed`

- [ ] **Step 5: 語法檢查**

Run: `node --check src/js/pccs-match.js`
Expected: 無輸出、exit 0

- [ ] **Step 6: Commit**

```bash
git add src/js/pccs-match.js tests/pccs-match.test.js
git commit -m "feat: add nearestPCCS (Lab ΔE76 match over 24-hue × 12-tone + grays)"
```

---

## Task 2: 在 `seasons.html` 加載相依腳本

**Files:**
- Modify: `src/seasons.html`

- [ ] **Step 1: 調整 body 末端 script 區塊**

把目前的：

```html
  <script src="./js/seasons-data.js"></script>
  <script src="./js/seasons.js"></script>
```

改成（在 `seasons.js` 之前加載 `pccs-data.js`、`pccs-match.js`）：

```html
  <script src="./js/pccs-data.js"></script>
  <script src="./js/pccs-match.js"></script>
  <script src="./js/seasons-data.js"></script>
  <script src="./js/seasons.js"></script>
```

- [ ] **Step 2: Commit**

```bash
git add src/seasons.html
git commit -m "feat: load pccs-data + pccs-match on seasons page"
```

---

## Task 3: `seasons.js` 的 `fullCell()` 顯示最接近 PCCS

**Files:**
- Modify: `src/js/seasons.js`

- [ ] **Step 1: 替換 `fullCell` 函式**

把目前的 `fullCell`：

```js
  function fullCell(hex) {
    return (
      `<div class="full-cell" data-hex="${esc(hex)}" tabindex="0" role="button" ` +
      `aria-label="${esc(hex)}，點擊複製" ` +
      `style="background:${esc(hex)}" title="點擊複製 ${esc(hex)}"></div>`
    );
  }
```

整段替換為：

```js
  function fullCell(hex) {
    const match = (typeof window.nearestPCCS === 'function') ? window.nearestPCCS(hex) : null;
    const sub = match
      ? (match.hueName ? `${esc(match.toneZh)}·${esc(match.hueName)}` : esc(match.toneZh))
      : '';
    const lab = match
      ? `<div class="pccs-lab"><b>${esc(match.notation)}</b><span>${sub}</span></div>`
      : '';
    const aria = match
      ? `${esc(hex)}，最接近 PCCS ${esc(match.notation)} ${sub}，點擊複製`
      : `${esc(hex)}，點擊複製`;
    return (
      `<div class="full-cell" data-hex="${esc(hex)}" tabindex="0" role="button" ` +
      `aria-label="${aria}" title="點擊複製 ${esc(hex)}">` +
      `<div class="blk" style="background:${esc(hex)}"></div>` +
      lab +
      `</div>`
    );
  }
```

（其餘函式、事件委派、toast、複製行為皆不變。`data-hex` 仍在 `.full-cell` 上，複製的仍是季節原色。）

- [ ] **Step 2: 語法檢查**

Run: `node --check src/js/seasons.js`
Expected: 無輸出、exit 0

- [ ] **Step 3: Commit**

```bash
git add src/js/seasons.js
git commit -m "feat: show nearest-PCCS label under each full swatch (with fallback)"
```

---

## Task 4: `seasons.css` 將 `.full-cell` 改為小卡

**Files:**
- Modify: `src/css/seasons.css`

- [ ] **Step 1: 替換 `.full-cell` 相關規則**

把目前的：

```css
.full-cell {
  aspect-ratio: 1.6 / 1; border-radius: 5px; cursor: pointer;
  box-shadow: 0 1px 2px rgba(0,0,0,.15);
}
.full-cell:focus-visible { outline: 2px solid #333; outline-offset: 1px; }
```

替換為：

```css
.full-cell {
  border-radius: 6px; overflow: hidden; cursor: pointer; background: #fff;
  box-shadow: 0 1px 3px rgba(0,0,0,.18); text-align: center;
}
.full-cell .blk { height: 40px; }
.full-cell .pccs-lab { padding: 3px 2px 4px; line-height: 1.25; }
.full-cell .pccs-lab b { display: block; font-size: 0.72rem; color: #333; }
.full-cell .pccs-lab span { font-size: 0.62rem; color: #999; }
.full-cell:focus-visible { outline: 2px solid #333; outline-offset: 1px; }
```

- [ ] **Step 2: Commit**

```bash
git add src/css/seasons.css
git commit -m "feat: style full swatch as card with nearest-PCCS caption"
```

---

## Task 5: 整合驗證

**Files:** 無（僅驗證）

- [ ] **Step 1: 純函式測試通過**

Run: `node tests/pccs-match.test.js`
Expected: `pccs-match tests passed`

- [ ] **Step 2: 對全部 96 個季節色票實跑 nearestPCCS（無 null、標記非空）**

建立暫存檔 `tmp-verify-match.js`（驗證後刪除）：

```js
const path = require("path");
global.window = {};
const fs = require("fs");
const dataCode = fs.readFileSync(path.join(__dirname, "src/js/seasons-data.js"), "utf8");
eval(dataCode); // 定義 window.SEASONS
const m = require(path.join(__dirname, "src/js/pccs-match.js"));
let n = 0, bad = 0;
window.SEASONS.forEach((s) => s.full.forEach((hex) => {
  n++;
  const r = m.nearestPCCS(hex);
  if (!r || !r.notation || !r.pccsHex) { bad++; console.log("BAD", hex, r); }
}));
console.log(bad === 0
  ? "PASS: " + n + " swatches matched, 0 failures"
  : "FAIL: " + bad + "/" + n + " failed");
process.exit(bad === 0 ? 0 : 1);
```

Run: `node tmp-verify-match.js`
Expected: `PASS: 96 swatches matched, 0 failures`
然後刪除：`rm tmp-verify-match.js`（PowerShell：`Remove-Item tmp-verify-match.js`）

- [ ] **Step 3: 靜態伺服器確認資產可取得**

Run（背景）：`PORT=8099 node server/index.js`
逐一 curl：`/seasons.html`、`/js/pccs-data.js`、`/js/pccs-match.js`、`/js/seasons.js`、`/css/seasons.css`
Expected: 全部 HTTP 200
完成後停止伺服器。

- [ ] **Step 4: 瀏覽器目視**

開 `seasons.html`，展開任一季「完整 24 色票」：
- 每格下方出現 PCCS 標記（如 `v2`）＋色調中文·色相名（如「鮮豔·赤」）；無彩色格顯示 symbol（如 `W`）＋「無彩色」。
- 點任一格仍顯示「已複製 #季節色」toast（複製季節原色，非 PCCS 色）。
- DevTools Console 無錯誤。
- 視窗 < 560px：完整色票格變 4 欄、不破版。

---

## Self-Review 紀錄

- **Spec 覆蓋**：候選 24×12＋灰（Task 1 buildCandidates，遍歷 `PCCS_HUES` 全 24）；ΔE76（Task 1 hexToLab/deltaE76）；只套用完整 24 色（Task 3 僅改 fullCell）；格下標記＋回退（Task 3）；腳本加載順序（Task 2）；小卡樣式（Task 4）。皆有對應。
- **Placeholder 掃描**：無 TBD；測試與實作均為完整可執行碼。
- **型別一致**：`nearestPCCS` 回傳 `{notation,toneZh,hueName,pccsHex}` 在測試（Task 1）、`fullCell`（Task 3）一致使用；`_candidates`、`hexToLab`、`deltaE76` 在測試引用且於模組導出。
