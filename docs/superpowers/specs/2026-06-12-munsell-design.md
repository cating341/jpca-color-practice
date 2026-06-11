# Munsell 色彩體系 參考頁 + 小測驗 設計

日期：2026-06-12
分支：feat/meido-quiz（或新分支）

## 目標

在 JPCA 練習 app 中新增 Munsell（マンセル）色彩體系的學習內容：

1. **參考頁** `munsell.html`：表示法說明、10 主要色相環、記憶方法、PCCS↔Munsell 色卡對照表。
2. **小測驗頁** `quiz-munsell.html`：雙向配對（給色選標記／給標記選色）。

素材來源：`ref/IMG_1378.JPEG`（PCCS 新配色卡 ↔ Munsell **色相**對照）、`ref/IMG_1379.JPEG`（↔ Munsell **明度**對照）。ref 圖是考試素材的真實來源。

## 範圍決策（brainstorming 結論）

- 定位：**參考頁 + 獨立小測驗頁**（方案 B），與既有 quiz-seidaku／quiz-meido 的拆分慣例一致。
- 色相環粒度：**10 主要色相**（R YR Y GY G BG B PB P RP，各以 5 為代表，再說明 100 色相編號概念）。
- 測驗形式：**雙向配對** — 給定顏色選標記，或給定標記選顏色。

## 檔案結構（沿用現有慣例）

參考頁：
- `src/munsell.html`、`src/css/munsell.css`、`src/js/munsell.js`
- `src/js/munsell-data.js` — Munsell 靜態資料（色相環、ref 對照表項目），可 Node require

測驗頁：
- `src/quiz-munsell.html`、`src/css/quiz-munsell.css`、`src/js/quiz-munsell.js`
- `src/js/quiz-munsell-data.js` — 出題純邏輯，可 Node require

其他：
- `src/index.html` 新增 2 張 topic-card（Munsell 參考頁、Munsell 測驗）
- `tests/munsell-data.test.js`、`tests/quiz-munsell-data.test.js`

## 色彩來源（核心決策）

ref 圖的每個 PCCS 記號（如 `v3` = tone `v`、hue 3；其三屬性 `3:yR-5.0-9s` 對得上）可映射到既有 `pccs-data.js` 的 `getColor(tone, hue)`。

- 色相對照與有彩明度的色塊 **重用 `getColor()`**（與全 app 顏色一致，不手動取色）。
- 無彩色（W/Gy/Bk → N9.5/N7.0/N5.5/N1.5）由 Munsell N 值換算灰階。
- `munsell-data.js` 每筆只存對映與標記字串，顏色於渲染時查 `getColor`。

## 資料模型 `munsell-data.js`

### 10 主要色相環

10 色族陣列，每筆：`{ code:"R", name:"紅", order:0, tone, hue }`（取該色族 vivid 代表色，色用 getColor）。順序：R → YR → Y → GY → G → BG → B → PB → P → RP。

### ref 對照表項目（約 24 筆）

每筆：

```
{
  category: "赤" | "黃" | "綠" | "青" | "粉" | "茶"   // IMG_1378 色相
          | "明度有彩" | "無彩色",                      // IMG_1379 明度
  lean:     "yellow" | "blue" | null,                  // 黃み寄り／青み寄り（明度/無彩為 null）
  tone:     "v",     // PCCS tone id；無彩色為 null
  hue:      3,       // PCCS hue 1–24；無彩色為 null
  neutralValue: 9.5, // 僅無彩色：Munsell N 值，用來算灰階
  munsell:  "7R5.0/14.0",
  pccsTriple: "3:yR-5.0-9s"
}
```

ref 對照表完整資料：

IMG_1378（色相）:
- 赤: 黃寄 v3 7R5.0/14.0 (3:yR-5.0-9s) ／ 藍寄 v1 10RP4.0/13.5 (1:pR-4.0-9s)
- 黃: 黃寄 v8 5Y8.0/13.0 (8:Y-8.0-9s) ／ 藍寄 v9 8Y7.5/12.0 (9:gY-7.5-9s)
- 綠: 黃寄 v11 8GY6.0/11.5 (11:yG-6.0-9s) ／ 藍寄 v14 5BG4.5/10.0 (14:BG-4.5-9s)
- 青: 黃寄 v16 5B4.0/10.0 (16:gB-4.0-9s) ／ 藍寄 v19 6PB3.5/11.5 (19:pB-3.5-9s)
- 粉: 黃寄 b2 4R6.0/12.0 (2:R-6.0-8s) ／ 藍寄 b24 6RP5.5/10.5 (24:RP-5.5-8s)
- 茶: 黃寄 dk6 8YR3.5/6.0 (6:yO-3.5-5s) ／ 藍寄 dk2 4R2.5/6.0 (2:R-2.5-5s)

IMG_1379（明度，有彩 Y 系／PB 系）:
- p8+ 5Y9.0/3.0 (8:Y-9.0-3s) ／ lt20+ 9PB6.0/7.0 (20:V-6.0-6s)
- ltg8 5Y7.5/2.0 (8:Y-7.5-2s) ／ sf20 9PB5.0/5.5 (20:V-5.0-5s)
- g8 5Y4.5/2.0 (8:Y-4.5-2s) ／ d20 9PB3.5/5.5 (20:V-3.5-5s)
- dkg8 5Y2.5/1.5 (8:Y-2.5-2s) ／ dk20 9PB2.0/5.0 (20:V-2.0-5s)

IMG_1379（無彩色）:
- W N9.5 (n-9.5) ／ Gy-7.0 N7.0 (n-7.0)
- Gy-5.5 N5.5 (n-5.5) ／ Bk N1.5 (n-1.5)

注意：`p8+`、`lt20+` 的「+」依 ref 標記保留於顯示；色塊仍以該 tone/hue 的 `getColor` 呈現。明度有彩的 PCCS 記號形如 `p8`、`lt20`、`ltg8`…，tone 取字首字母、hue 取數字。

### 解析輔助

`parseMunsell("7R5.0/14.0")` → `{ hue:"7R", value:5.0, chroma:14.0 }`；無彩 `parseMunsell("N9.5")` → `{ hue:"N", value:9.5, chroma:0 }`。供測試與測驗顯示用。

## 參考頁 `munsell.html` 區塊

沿用 `pccs-section`（h2 + section-desc）結構與 header/back-link。

1. **表示法說明** — H V/C（色相 Hue・明度 Value／彩度 Chroma）。圖解拆解範例 `5R 4.0/14.0`：標出 H、V、C；明度 0（黑）–10（白）、彩度 0（無彩）往外、無彩寫 `N 明度`。
2. **10 主要色相環（SVG）** — 十瓣環狀，紅→黃→綠→藍→紫順序，標 5R/5YR… 代表色與 100 色相編號概念。
3. **記憶方法** — ① 5 主＋5 中間色相排列與縮寫由來（YR 在 Y 與 R 之間）② V/C 順序記法（斜線前明度、斜線後彩度）③ 無彩 N 記法 ④ 與 PCCS 的對應直覺。
4. **PCCS ↔ Munsell 色卡對照表** — 重現 IMG_1378（色相，黃み寄り／青み寄り分欄）與 IMG_1379（明度，有彩 Y／PB＋無彩）。每列：色塊（getColor／灰階）＋ PCCS 記號 ＋ Munsell 標記 ＋ PCCS 三屬性。

## 測驗頁 `quiz-munsell.html`

沿用 quiz-meido 的「選一 → 送出 → 公布 → 下一題」與連續答對計數（`streak`）。

- 題型隨機二選一：
  - **A 給色選標**：顯示 1 色塊 → 4 個 Munsell 標記文字選項。
  - **B 給標選色**：顯示 1 個 Munsell 標記 → 4 個色塊。
- 出題邏輯 `quiz-munsell-data.js`（純邏輯，不碰 DOM）：
  - 從 ref 對照表項目池抽 1 正解 ＋ 3 干擾項。
  - 保證 4 選項相異、`answerIndex` 合法。
  - 保證干擾項與正解差距達門檻（色相族不同或明度差足夠，避免兩個幾乎一樣的色塊／標記）。
  - 注入式 `rng`（預設 Math.random，測試可種子化重現）。
  - 病態 rng 保底：永不回傳 null。
  - 回傳 `{ type:"A"|"B", answerIndex, items:[{tone,hue,neutralValue,munsell,pccsTriple}×4] }`。
- 公布：標 ✓／✗，顯示正解 PCCS 記號 ＋ Munsell ＋ 三屬性。

## 測試（TDD）

`tests/munsell-data.test.js`：
- 對照表項目數正確（IMG_1378 12 筆＋IMG_1379 有彩 8＋無彩 4 = 24）。
- 每筆 `munsell` 可被 `parseMunsell` 解出 H/V/C，value 落在 0–10。
- 有彩項目 tone/hue 合法、`getColor(tone,hue)` 回傳合法色；無彩項目 neutralValue 落在 0–10。
- 10 色相環順序與 code 正確。

`tests/quiz-munsell-data.test.js`：
- `generateQuestion` 回傳 4 個相異選項、`answerIndex` 在 0–3。
- type 為 A 或 B。
- 干擾項與正解差距達門檻。
- 種子化 rng 可重現同一題。
- 病態 rng（常數）仍回傳合法題目，不為 null。

## 部署

`src/` as-is 發佈，無 build step。新增檔案皆為原生 HTML/CSS/JS，無 npm 相依。GitHub Pages（push main）與 Docker 不需調整。

## 非目標（YAGNI）

- 不做完整 Munsell→sRGB 演算法轉換（色塊重用既有 getColor）。
- 不做 20／40 色相完整刻度。
- 不做色相環的互動式色調切換（那是 PCCS 頁的功能）。
