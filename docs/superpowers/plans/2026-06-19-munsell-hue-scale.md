# Munsell 色相環 1–10 刻度示意＋點擊展開實際色＋記憶方法 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 Munsell 參考頁的色相環上加「每族再分 1–10」的刻度示意，點色點即展開該族 1–10 連續色尺（端點為真實 Munsell renotation 實測色），並新增對應記憶方法。

**Architecture:** 純資料層（`munsell-data.js`）新增 40 色相實測 HEX（`MUNSELL_HUE_SAMPLES`）與純函式 `munsellFamilyRamp(code)`（以 4 個實測錨點＋前族 10 點內插出 1–10），由 Node 測試覆蓋；渲染層（`munsell.js`）改色點為實測色、加刻度環、色點可點擊、新增 `#hue-ramp` 色尺渲染；樣式於 `munsell.css`；HTML 加容器與記憶條目。具回退防護：缺資料時退回現狀色點。

**Tech Stack:** 原生 HTML/CSS/JS（無框架、無建置）；Node `node:assert` 無框架測試（`node tests/<name>.test.js`）。

---

## 參考資料：40 色相實測 HEX（Munsell renotation，V=5、C=10）

來源：`erwinkn/munsell-json`（1943 renotation，illuminant C→D65，超出 sRGB 取最近色）。每族 4 個實測子階 `2.5 / 5 / 7.5 / 10`。

| 族 | 2.5 | 5（代表） | 7.5 | 10 |
|---|---|---|---|---|
| R  | #c25662 | #c35656 | #c3584a | #c15a38 |
| YR | #bc5f29 | #b56419 | #ae6902 | #a56e00 |
| Y  | #9d7200 | #947600 | #8b7a00 | #817d00 |
| GY | #748100 | #648400 | #49890c | #298b2f |
| G  | #008d4d | #008e5d | #008e67 | #008e70 |
| BG | #008f7a | #008e87 | #008e92 | #008d9e |
| B  | #008ba7 | #0089b1 | #0086b6 | #0083ba |
| PB | #1d7fbc | #427bbd | #6575bb | #7b6fb8 |
| P  | #896ab2 | #9567ac | #a062a3 | #a95f9a |
| RP | #b15c90 | #b95982 | #bd5777 | #c0566d |

---

## 檔案結構

| 檔案 | 責任 |
|---|---|
| `src/js/munsell-data.js` | 純資料/邏輯：新增 `MUNSELL_HUE_SAMPLES`、`MUNSELL_HUE_ORDER`、`mix2`、`munsellFamilyRamp`；匯出 |
| `tests/munsell-data.test.js` | 追加 `MUNSELL_HUE_SAMPLES` 與 `munsellFamilyRamp` 測試 |
| `src/munsell.html` | 加 `#hue-ramp` 容器、寬 viewBox、區塊 2 說明、區塊 3 記憶條目 |
| `src/js/munsell.js` | 改 `renderWheel`（實測色＋刻度＋可點擊）、新增 `selectFamily`／`renderRamp`、回退 |
| `src/css/munsell.css` | 刻度、色點互動、`#hue-ramp` 色尺樣式 |

---

## Task 1：新增 `MUNSELL_HUE_SAMPLES` 實測資料

**Files:**
- Modify: `src/js/munsell-data.js`（在 `MUNSELL_HUE_WHEEL` 之後、`MUNSELL_REF` 之前插入；並更新檔頭註解與 Node 匯出）
- Test: `tests/munsell-data.test.js`

- [ ] **Step 1：寫失敗測試**

在 `tests/munsell-data.test.js` 的 `console.log("munsell-data tests passed");` 這行**之前**插入：

```javascript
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
```

- [ ] **Step 2：執行測試確認失敗**

Run: `node tests/munsell-data.test.js`
Expected: FAIL — `Cannot read properties of undefined (reading 'R')` 或 `Object.keys(undefined)`（因 `MUNSELL_HUE_SAMPLES` 尚未定義）。

- [ ] **Step 3：實作資料**

在 `src/js/munsell-data.js` 的 `MUNSELL_HUE_WHEEL = [...]` 區塊**結尾分號之後**插入：

```javascript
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
```

同時更新 Node 匯出（檔尾 `module.exports`），加入兩個 key：

```javascript
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    parseMunsell: parseMunsell,
    MUNSELL_HUE_WHEEL: MUNSELL_HUE_WHEEL,
    MUNSELL_REF: MUNSELL_REF,
    MUNSELL_HUE_ORDER: MUNSELL_HUE_ORDER,
    MUNSELL_HUE_SAMPLES: MUNSELL_HUE_SAMPLES
  };
}
```

- [ ] **Step 4：執行測試確認通過**

Run: `node tests/munsell-data.test.js`
Expected: PASS — 印出 `munsell-data tests passed`。

- [ ] **Step 5：提交**

```bash
git add src/js/munsell-data.js tests/munsell-data.test.js
git commit -m "feat(munsell): add MUNSELL_HUE_SAMPLES (40-hue renotation hex)"
```

---

## Task 2：新增 `munsellFamilyRamp(code)` 純函式

**Files:**
- Modify: `src/js/munsell-data.js`（在 `MUNSELL_HUE_SAMPLES` 之後插入 `mix2` 與 `munsellFamilyRamp`；更新匯出）
- Test: `tests/munsell-data.test.js`

- [ ] **Step 1：寫失敗測試**

在 `tests/munsell-data.test.js` 的 `console.log("munsell-data tests passed");` 之前、Task 1 測試之後插入：

```javascript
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
```

- [ ] **Step 2：執行測試確認失敗**

Run: `node tests/munsell-data.test.js`
Expected: FAIL — `m.munsellFamilyRamp is not a function`。

- [ ] **Step 3：實作函式**

在 `src/js/munsell-data.js` 的 `MUNSELL_HUE_SAMPLES = {...};` 之後插入：

```javascript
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
```

更新 Node 匯出，加入 `munsellFamilyRamp`：

```javascript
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
```

- [ ] **Step 4：執行測試確認通過**

Run: `node tests/munsell-data.test.js`
Expected: PASS — 印出 `munsell-data tests passed`。

- [ ] **Step 5：提交**

```bash
git add src/js/munsell-data.js tests/munsell-data.test.js
git commit -m "feat(munsell): add munsellFamilyRamp 1-10 ramp generator"
```

---

## Task 3：HTML 加色尺容器、寬 viewBox、區塊 2 說明、區塊 3 記憶條目

**Files:**
- Modify: `src/munsell.html`

- [ ] **Step 1：加寬色相環 viewBox（容納刻度與外標籤）**

把 `src/munsell.html` 中：

```html
        <svg id="munsell-wheel" viewBox="-170 -170 340 340" aria-label="Munsell 10 主要色相環"></svg>
```

改為：

```html
        <svg id="munsell-wheel" viewBox="-185 -185 370 370" aria-label="Munsell 10 主要色相環"></svg>
```

- [ ] **Step 2：在 `.wheel-wrap` 之後加入色尺容器**

把：

```html
      <div class="wheel-wrap">
        <svg id="munsell-wheel" viewBox="-185 -185 370 370" aria-label="Munsell 10 主要色相環"></svg>
      </div>
```

改為（在 `</div>` 之後新增一行 `#hue-ramp`）：

```html
      <div class="wheel-wrap">
        <svg id="munsell-wheel" viewBox="-185 -185 370 370" aria-label="Munsell 10 主要色相環"></svg>
      </div>
      <div id="hue-ramp" class="hue-ramp" aria-live="polite"></div>
```

- [ ] **Step 3：更新區塊 2 說明文字**

把：

```html
      <p class="section-desc">5 主色相（R Y G B P）與 5 中間色相（YR GY BG PB RP）交替排列；圖中各色以該色族的代表色（5 號位）顯示。</p>
```

改為：

```html
      <p class="section-desc">5 主色相（R Y G B P）與 5 中間色相（YR GY BG PB RP）交替排列；圖中各色點為該族代表色（5 號位，Munsell 實測色 V5/C10）。外圈刻度示意每族再分 1–10；<b>點任一色點</b>可展開該族 1–10 連續色尺。</p>
```

- [ ] **Step 4：在區塊 3 `memory-list` 末尾新增 3 條記憶條目**

把：

```html
        <li><b>對應 PCCS 的直覺</b>：色相環順時針同向遞進；明度同樣是「數字大＝亮」，與 PCCS 明清色（加白）方向一致。</li>
      </ul>
```

改為：

```html
        <li><b>對應 PCCS 的直覺</b>：色相環順時針同向遞進；明度同樣是「數字大＝亮」，與 PCCS 明清色（加白）方向一致。</li>
        <li><b>每族 1–10，5＝代表</b>：每個色族內部再分 1–10，<b>5 號位是代表（最典型）色</b>；所以環上標籤都寫成 5R、5Y…（5X）。</li>
        <li><b>10 接下一族</b>：每族走到 10 就接下一族起點（10R 之後即 YR 族，10R｜1YR 為交界）。10 族 × 10 階 ＝ <b>100 色相</b>。</li>
        <li><b>實測落在 2.5 步進</b>：真正量測的色票在 2.5／5／7.5／10，其餘整數（如 3R、7R）為內插——展開色尺即以這些實測值為端點生成。</li>
      </ul>
```

- [ ] **Step 5：驗證頁面可載入（語法無誤）**

Run（背景啟動伺服器後）：

```bash
PORT=8090 node server/index.js &
sleep 1
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8090/munsell.html
```

Expected: `200`。確認頁面含新容器：

```bash
curl -s http://localhost:8090/munsell.html | grep -c 'id="hue-ramp"'
```

Expected: `1`。完成後可關閉該背景伺服器。

- [ ] **Step 6：提交**

```bash
git add src/munsell.html
git commit -m "feat(munsell): add hue-ramp container, wheel desc, 1-10 memory tips"
```

---

## Task 4：`munsell.js` — 色點實測色 + 刻度環 + 可點擊 + 色尺渲染

**Files:**
- Modify: `src/js/munsell.js`（整段取代 `renderWheel`，並新增 `selectFamily`、`renderRamp`；模組頂層加 `selectedCode` 變數）

- [ ] **Step 1：在 IIFE 內、`renderWheel` 之前新增模組變數**

在 `src/js/munsell.js` 的 `var SVGNS = "http://www.w3.org/2000/svg";` 這行之後新增：

```javascript
  var selectedCode = null;
```

- [ ] **Step 2：以新版整段取代 `renderWheel`**

把現有 `function renderWheel() { ... }`（由 `// ---- 區塊 2：10 主要色相環 ----` 起至該函式結尾 `}`）整段取代為：

```javascript
  // ---- 區塊 2：10 主要色相環（色點為實測色 + 1–10 刻度 + 可點擊展開） ----
  function renderWheel() {
    var svg = document.getElementById("munsell-wheel");
    var hasSamples = (typeof MUNSELL_HUE_SAMPLES !== "undefined");
    var canRamp = hasSamples && typeof munsellFamilyRamp === "function";
    var R = 110;        // 色點環半徑
    var dotR = 22;      // 色點半徑
    var labelR = 170;   // munsell 標籤半徑

    if (hasSamples) {
      var ring = document.createElementNS(SVGNS, "circle");
      ring.setAttribute("cx", 0);
      ring.setAttribute("cy", 0);
      ring.setAttribute("r", 150);
      ring.setAttribute("class", "wheel-ring");
      svg.appendChild(ring);
    }

    MUNSELL_HUE_WHEEL.forEach(function (h, i) {
      var angleDeg = -90 + i * 36; // 從正上方順時針
      var angle = angleDeg * Math.PI / 180;
      var x = R * Math.cos(angle);
      var y = R * Math.sin(angle);
      var dotColor = hasSamples ? MUNSELL_HUE_SAMPLES[h.code][1].hex : getColor(h.tone, h.hue);

      // 1–10 刻度：每族 10 條，n=5 對齊色點（該族色）、n=10 為族邊界（深粗線）
      if (hasSamples) {
        for (var n = 1; n <= 10; n++) {
          var tAng = (angleDeg + (n - 5) * 3.6) * Math.PI / 180;
          var boundary = (n === 10), rep = (n === 5);
          var r1 = boundary ? 138 : (rep ? 140 : 143);
          var r2 = 156;
          var tick = document.createElementNS(SVGNS, "line");
          tick.setAttribute("x1", r1 * Math.cos(tAng));
          tick.setAttribute("y1", r1 * Math.sin(tAng));
          tick.setAttribute("x2", r2 * Math.cos(tAng));
          tick.setAttribute("y2", r2 * Math.sin(tAng));
          tick.setAttribute("class",
            boundary ? "wheel-tick wheel-tick-boundary" : (rep ? "wheel-tick wheel-tick-rep" : "wheel-tick"));
          if (rep) tick.setAttribute("stroke", dotColor);
          svg.appendChild(tick);
        }
      }

      // 可點擊色點群組
      var g = document.createElementNS(SVGNS, "g");
      g.setAttribute("class", "wheel-dot");
      g.setAttribute("data-code", h.code);
      if (canRamp) {
        g.setAttribute("role", "button");
        g.setAttribute("tabindex", "0");
        g.setAttribute("aria-label", h.code + " " + h.zh + " 族，點擊展開 1–10 色尺");
      }

      var circle = document.createElementNS(SVGNS, "circle");
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
      circle.setAttribute("r", dotR);
      circle.setAttribute("fill", dotColor);
      circle.setAttribute("stroke", "#fff");
      circle.setAttribute("stroke-width", "2");
      g.appendChild(circle);

      var code = document.createElementNS(SVGNS, "text");
      code.setAttribute("x", x);
      code.setAttribute("y", y);
      code.setAttribute("class", "wheel-dot-label");
      code.textContent = h.code;
      g.appendChild(code);

      svg.appendChild(g);

      var ml = document.createElementNS(SVGNS, "text");
      ml.setAttribute("x", labelR * Math.cos(angle));
      ml.setAttribute("y", labelR * Math.sin(angle));
      ml.setAttribute("class", "wheel-munsell-label");
      ml.textContent = h.munsell;
      svg.appendChild(ml);
    });

    if (canRamp) {
      svg.addEventListener("click", function (e) {
        var g = e.target.closest(".wheel-dot");
        if (g) selectFamily(g.getAttribute("data-code"));
      });
      svg.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        var g = e.target.closest(".wheel-dot");
        if (g) { e.preventDefault(); selectFamily(g.getAttribute("data-code")); }
      });
      selectFamily("R"); // 預設展開 R 族
    }
  }

  // 點選某族：更新選取樣式並渲染色尺
  function selectFamily(code) {
    selectedCode = code;
    var svg = document.getElementById("munsell-wheel");
    var dots = svg.querySelectorAll(".wheel-dot");
    for (var i = 0; i < dots.length; i++) {
      if (dots[i].getAttribute("data-code") === code) dots[i].classList.add("is-selected");
      else dots[i].classList.remove("is-selected");
    }
    renderRamp(code);
  }

  // 渲染該族 1–10 連續色尺（樣式 2）
  function renderRamp(code) {
    var box = document.getElementById("hue-ramp");
    if (!box) return;
    var ramp = munsellFamilyRamp(code);
    if (!ramp) { box.innerHTML = ""; return; }
    var idx = MUNSELL_HUE_ORDER.indexOf(code);
    var prevCode = MUNSELL_HUE_ORDER[(idx + 9) % 10];
    var nextCode = MUNSELL_HUE_ORDER[(idx + 1) % 10];
    var entry = MUNSELL_HUE_WHEEL.filter(function (h) { return h.code === code; })[0];
    var zh = entry ? entry.zh : "";
    var repHex = MUNSELL_HUE_SAMPLES[code][1].hex;

    var cells = ramp.map(function (s) {
      var cls = "ramp-cell" + (s.step === 5 ? " ramp-cell-rep" : "");
      var tag = s.step === 5 ? '<span class="ramp-rep-tag">★代表</span>' : "";
      return '<div class="' + cls + '" style="background:' + s.hex + '">' +
        tag + '<span class="ramp-num">' + s.step + '</span></div>';
    }).join("");

    box.innerHTML =
      '<div class="ramp-title"><b style="color:' + repHex + '">' + code + '（' + zh + '）</b>' +
      ' 族 — 再分 1–10（5＝代表 5' + code + '，端點為實測色）</div>' +
      '<div class="ramp-bar">' + cells + '</div>' +
      '<div class="ramp-ends"><span>← 接 ' + prevCode + ' 族</span>' +
      '<span>10' + code + '｜接 ' + nextCode + ' 族 →</span></div>';
  }
```

> 註：`code`、`zh` 取自本專案內建資料（非使用者輸入），無 XSS 疑慮；沿用檔案其餘 `innerHTML` 寫法。

- [ ] **Step 3：語法檢查**

Run: `node --check src/js/munsell.js`
Expected: 無輸出（語法正確）。

- [ ] **Step 4：以 DOM stub 驗證渲染邏輯（色點實測色 + 色尺）**

Run:

```bash
node -e '
const fs=require("fs");const vm=require("vm");
const pccs=fs.readFileSync("src/js/pccs-data.js","utf8");
const data=fs.readFileSync("src/js/munsell-data.js","utf8");
const view=fs.readFileSync("src/js/munsell.js","utf8");
// 極簡 SVG/DOM stub
function mkEl(){return {children:[],attrs:{},style:{},classList:{_s:new Set(),add(c){this._s.add(c)},remove(c){this._s.delete(c)}},
  setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},appendChild(c){this.children.push(c);return c},
  addEventListener(){}, querySelectorAll(){return []}, set innerHTML(v){this._html=v}, get innerHTML(){return this._html||""},
  set textContent(v){this._t=v}, get textContent(){return this._t}};}
const wheel=mkEl(), ramp=mkEl();
const document={createElementNS:()=>mkEl(),getElementById:id=>id==="munsell-wheel"?wheel:(id==="hue-ramp"?ramp:mkEl()),
  createElement:()=>mkEl(), body:{insertAdjacentHTML(){}}};
const ctx={document,console,Math,parseInt,String};ctx.window=ctx;
vm.createContext(ctx);
vm.runInContext(pccs+"\n"+data+"\n"+view,ctx);
// 找出色點 g 的填色
const dots=wheel.children.filter(c=>c.attrs["class"]==="wheel-dot"||c.attrs["class"]==="wheel-dot is-selected");
const rDot=dots.find(g=>g.getAttribute("data-code")==="R");
const rCircle=rDot.children.find(c=>c.attrs.fill);
console.log("R 色點 fill =",rCircle.attrs.fill,"(期望 #c35656)");
console.log("色點數 =",dots.length,"(期望 10)");
console.log("色尺 HTML 含 ramp-bar:",/ramp-bar/.test(ramp.innerHTML));
console.log("色尺 HTML 含 ★代表:",/★代表/.test(ramp.innerHTML));
'
```

Expected:
```
R 色點 fill = #c35656 (期望 #c35656)
色點數 = 10 (期望 10)
色尺 HTML 含 ramp-bar: true
色尺 HTML 含 ★代表: true
```

> 若 stub 因 `querySelectorAll` 回 `[]` 而選取樣式不更新，不影響本步驗證重點（填色與色尺 HTML）。

- [ ] **Step 5：提交**

```bash
git add src/js/munsell.js
git commit -m "feat(munsell): real-color dots, 1-10 ticks, click-to-expand hue ramp"
```

---

## Task 5：`munsell.css` — 刻度、色點互動、色尺樣式

**Files:**
- Modify: `src/css/munsell.css`

- [ ] **Step 1：在 `/* ---- 區塊 2：色相環 ---- */` 區段內、`.wheel-munsell-label` 規則之後插入**

```css
/* 1–10 刻度環與可點擊色點 */
.wheel-ring { fill: none; stroke: #ddd; stroke-width: 1; }
.wheel-tick { stroke: #c4c4c4; stroke-width: 1; }
.wheel-tick-rep { stroke-width: 2; }
.wheel-tick-boundary { stroke: #333; stroke-width: 2; }
.wheel-dot { cursor: pointer; }
.wheel-dot circle { transition: stroke 0.12s ease, stroke-width 0.12s ease; }
.wheel-dot.is-selected circle { stroke: #111; stroke-width: 3; }
.wheel-dot:focus-visible { outline: none; }
.wheel-dot:focus-visible circle { stroke: #111; stroke-width: 3; }

/* 點擊展開：該族 1–10 連續色尺 */
.hue-ramp { max-width: 560px; margin: 1rem auto 0; }
.ramp-title { text-align: center; font-size: 0.85rem; color: #555; margin-bottom: 0.4rem; }
.ramp-bar { display: flex; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 5px rgba(0, 0, 0, 0.2); }
.ramp-cell { position: relative; flex: 1; height: 50px; display: flex; align-items: flex-end; justify-content: center; }
.ramp-cell-rep { outline: 3px solid #111; outline-offset: -3px; z-index: 1; }
.ramp-num { font-size: 10px; color: #fff; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.55); padding-bottom: 3px; }
.ramp-cell-rep .ramp-num { font-weight: bold; }
.ramp-rep-tag { position: absolute; top: 2px; left: 0; right: 0; text-align: center; font-size: 8px; color: #fff; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6); }
.ramp-ends { display: flex; justify-content: space-between; font-size: 9px; color: #999; margin-top: 3px; }
```

- [ ] **Step 2：驗證 CSS 載入（伺服器 200）**

Run:

```bash
PORT=8090 node server/index.js &
sleep 1
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8090/css/munsell.css
curl -s http://localhost:8090/css/munsell.css | grep -c 'ramp-bar'
```

Expected: `200` 與 `1`。完成後關閉背景伺服器。

- [ ] **Step 3：提交**

```bash
git add src/css/munsell.css
git commit -m "style(munsell): wheel ticks, selectable dots, hue-ramp bar"
```

---

## Task 6：全頁整合驗證

**Files:**
- 無修改；最終人工＋自動驗證。

- [ ] **Step 1：資料層測試全綠**

Run: `node tests/munsell-data.test.js`
Expected: PASS `munsell-data tests passed`。

- [ ] **Step 2：JS 語法檢查**

Run: `node --check src/js/munsell.js && node --check src/js/munsell-data.js && echo OK`
Expected: `OK`。

- [ ] **Step 3：靜態服務全資產 200**

Run:

```bash
PORT=8090 node server/index.js &
sleep 1
for f in munsell.html css/munsell.css js/munsell.js js/munsell-data.js js/pccs-data.js; do
  printf "%s " "$f"; curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:8090/$f";
done
```

Expected: 全部 `200`。

- [ ] **Step 4：人工瀏覽器確認（http://localhost:8090/munsell.html）**

確認：
- 色相環 10 色點顯示為柔和實測色；外圈有 1–10 刻度、族邊界較深、各族「5」刻度與色點同色。
- 預設展開 R 族色尺；點其他色點會切換；鍵盤 Tab 到色點按 Enter／空白鍵也能切換。
- 色尺 5 格有黑框＋「★代表」、兩端標示接鄰族；數字 1–10 清楚。
- 區塊 3 出現 3 條新記憶方法。
- 關閉背景伺服器。

- [ ] **Step 5：最終提交（若前述任務已分別提交，本步通常無變更）**

```bash
git add -A
git status --porcelain
# 若有殘留變更才提交：
git commit -m "test(munsell): verify hue-scale integration" || echo "nothing to commit"
```

---

## Self-Review 紀錄

- **Spec 覆蓋**：§2 資料來源→Task 1；§3 內插→Task 2；§4.2 HTML→Task 3；§4.3 渲染→Task 4；§4.4 CSS→Task 5；§5 測試→Task 1/2 測試＋Task 6 整合；記憶方法→Task 3 Step 4。皆有對應。
- **型別/命名一致**：`MUNSELL_HUE_SAMPLES`（物件，族碼→4×`{n,hex}`）、`MUNSELL_HUE_ORDER`、`munsellFamilyRamp`→`{step,hex,measured}`、`selectFamily`/`renderRamp`、CSS class `wheel-ring/wheel-tick/wheel-tick-rep/wheel-tick-boundary/wheel-dot/is-selected/hue-ramp/ramp-title/ramp-bar/ramp-cell/ramp-cell-rep/ramp-num/ramp-rep-tag/ramp-ends`、HTML id `hue-ramp` 全文一致。
- **無 placeholder**：每段含完整程式碼與指令。
- **回退**：`munsell.js` 以 `hasSamples`／`canRamp` 守衛，缺資料時退回 getColor 色點、不畫刻度/色尺。
