# Munsell 色相環 1–10 刻度示意＋點擊展開實際色＋記憶方法 設計

日期：2026-06-16
分支：feat/munsell

## 1. 目標

在 `src/munsell.html` 區塊 2「Munsell 色相環（10 主要色相）」上：

1. 在環外加 **1–10 刻度示意符號**，呈現「每個色族（R、YR…）內部再分 1–10、5 為代表」。
2. **點擊任一色點 → 展開該族的 1–10 連續色尺**，顯示該族由淺到深的實際色相過渡（端點為真實實測色）。
3. 在區塊 3「記憶方法」**新增**對應 1–10 刻度的記憶條目。

只改造區塊 2（色相環）與區塊 3（記憶方法）。區塊 1（表示法）、區塊 4（PCCS↔Munsell 對照表）不動。

## 2. 顏色資料來源（重要）

- 真實 Munsell **renotation 實測色票只取樣到 2.5 間隔**（2.5R / 5R / 7.5R / 10R），每族 4 個實測色、全環 40 色。整數 1–10 之間（3R、7R…）即使在專業工具中也是內插值。
- 採用 **erwinkn/munsell-json**（1943 renotation 資料，illuminant C→D65，超出 sRGB 者映射到最接近色）抽出 **V=5、C=10** 的 40 色相 HEX（V5 時 40 色相皆支援到 C12，彩度一致）。
- 這些 HEX 為**外部權威量測值**，無法由 pccs-data 推導，故首次在本專案硬編色彩資料；需於檔頭與資料區加來源註解，並修正 munsell-data.js 原本「色塊一律由 getColor 產生」的註解。

40 色相實測 HEX（V5/C10）：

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

## 3. 色尺內插方法（1–10）

- 對某族 `i`，錨點（依色相編號位置）：
  - `pos 0`：前一族的 `10`（＝交界 0 點）
  - `pos 2.5 / 5 / 7.5 / 10`：本族 `2.5X / 5X / 7.5X / 10X`（實測）
- 整數 `n = 1..10`：落在哪段就以該段兩錨點 sRGB 線性內插。
  - `n = 5` → 實測 `5X`（代表）；`n = 10` → 實測 `10X`。
  - `n = 1、2` 介於前族 10 與 `2.5X` 之間（內插）。
- sRGB 線性內插沿用 pccs-data 既有 `interpolateHex` 同邏輯（中點 → 任意比例）。

## 4. 元件與資料流

沿用專案「純資料/邏輯檔（不碰 DOM）＋渲染檔」慣例。

### 4.1 `src/js/munsell-data.js`（修改）
- 新增 `MUNSELL_HUE_SAMPLES`：物件，key 為族碼（R…RP），值為 4 筆 `{ n, hex }`（2.5/5/7.5/10）。附來源註解。
- 新增純函式 `munsellFamilyRamp(code)` → 回傳 10 筆 `{ step, hex, measured }`（`measured` 標示 step 是否為實測值，即 5、10 為 true）。
  - 內部用本檔自帶的小型 `mix2(hexA, hexB, f)`，**不**跨檔依賴，確保 Node `require` 可獨立測試。
  - 無效族碼回 `null`。
- 修正檔頭註解：說明本檔現含「外部 Munsell renotation 實測色」這唯一一處硬編色彩，其餘仍由 getColor 產生。
- 沿用 Node 匯出，加入 `MUNSELL_HUE_SAMPLES`、`munsellFamilyRamp`。

### 4.2 `src/munsell.html`（修改）
- 區塊 2：色相環 `<svg>` 之後新增展開容器 `<div id="hue-ramp"></div>`。
- 區塊 2 說明文字：補一句「點色點可展開該族 1–10 色尺」與「環上色點為 V5/C10 取樣的實測色」。
- 區塊 3：`memory-list` 內新增 3 條（每族 1–10、5＝代表；10 接下一族；實測落在 2.5 步進）。
- 載入順序不變（pccs-data → munsell-data → munsell.js）。

### 4.3 `src/js/munsell.js`（修改 renderWheel + 新增 ramp 渲染）
- 色點 `fill` 改用 `MUNSELL_HUE_SAMPLES[code][1].hex`（5X 實測色）。
- 新增 **100 刻度環**：每族 10 條刻度，族邊界（n=10）加粗深線、代表位（n=5）以該族色、其餘淺灰。
- 色點包進可點擊 `<g>`：`cursor:pointer`、`role="button"`、`tabindex`、`aria-label`（如「R 紅 族，點擊展開 1–10 色尺」）；綁定 click 與 keydown（Enter/Space）。
- 新增 `renderRamp(code)`：在 `#hue-ramp` 畫該族 1–10 連續色尺（樣式 2）：
  - 10 格連續色塊，`5` 框選並標「★代表 5X」，`10` 標粗體；兩端注明銜接前/後族。
  - 呼叫 `munsellFamilyRamp(code)` 取色。
- 選取狀態：被選色點放大／描邊；預設選 R。
- **回退防護**：若 `MUNSELL_HUE_SAMPLES`／`munsellFamilyRamp` 不存在，色點退回原 getColor 顏色、不畫刻度與色尺、不報錯。
- 既有 `renderMaxChroma`、區塊 4 各表不變。

### 4.4 `src/css/munsell.css`（修改）
- 刻度線、色點 `cursor`／選取描邊／`:focus-visible` 外框。
- `#hue-ramp` 色尺樣式：連續色塊列、代表格描邊、端點註解、窄螢幕適配。

## 5. 測試（`tests/munsell-data.test.js` 追加）
- `MUNSELL_HUE_SAMPLES`：10 族，每族 4 筆；`n` 結尾族碼正確（如 `5R`）；`hex` 皆符合 `#rrggbb`。
- `munsellFamilyRamp(code)`：回傳 10 筆；`step` 為 1..10；`step5.hex === 5X`、`step10.hex === 10X`（實測端點）；`measured` 在 5、10 為 true；各 `hex` 合法。
- 無效族碼 → 回 `null`（沿用 `nearestPCCS` 防護慣例）。

## 6. 不做（YAGNI）
- 不畫滿 100 個整數色塊於環上（僅刻度示意 + 點擊展開）。
- 不改區塊 1、區塊 4。
- 不引入色彩函式庫；不改 pccs-data。
- 不把色點動畫化或加 tooltip 懸停（僅點擊展開）。

## 7. 檔案清單

| 檔案 | 動作 |
|---|---|
| `src/js/munsell-data.js` | 修改（加 `MUNSELL_HUE_SAMPLES`＋`munsellFamilyRamp`＋註解＋匯出） |
| `src/munsell.html` | 修改（加 `#hue-ramp`、區塊 2 說明、區塊 3 記憶條目） |
| `src/js/munsell.js` | 修改（色點實測色＋刻度環＋點擊/鍵盤＋ramp 渲染＋回退） |
| `src/css/munsell.css` | 修改（刻度、色點互動、色尺樣式） |
| `tests/munsell-data.test.js` | 修改（追加 SAMPLES／ramp 測試） |
