# 完整 24 色票標註最接近 PCCS 色 設計

日期：2026-06-15
分支：feat/munsell

## 1. 目標

在四季色彩頁（`src/seasons.html`）「展開完整 24 色票」的每一格下方，標出該色票最接近的 PCCS 色，顯示：PCCS 標記（如 `v2`、`lt8`、`dkg18`）＋色調中文名＋色相名（如「明亮·黃」）。

只套用於完整 24 色票。精選代表色與頁面其他部分不變。

## 2. 候選 PCCS 色集合

以既有 `src/js/pccs-data.js` 產生比對目標，**不**新增色彩硬資料：

- **彩色（288 色）**：遍歷 `PCCS_HUES`（**全部 24 個色相**）× `PCCS_TONES`（12 色調），每色 `hex = mixColor(hue.vivid, tone.mix)`。
  - ⚠️ 關鍵：必須遍歷 `PCCS_HUES`（24 個，奇數色相已由 `interpolateHex` 內插出 `vivid`），**不可**只用 `PCCS_HUE_BASE`（僅 12 個偶數色相）。每個色調都涵蓋全部 24 色相。
  - 標記 `notation = tone.id + hue.num`（例：tone `lt` + hue `8` → `lt8`）。
  - 附 `toneZh = tone.zhName`、`hueName = hue.jpName`。
- **無彩色**：`PCCS_GRAYS` 各項（含 `hex`、`symbol`、`jpName`、`value`），讓接近中性的色票（灰、白、黑）能正確對應。

候選總數 = 288（彩色）＋ `PCCS_GRAYS` 筆數。候選表只在載入時建立一次。

## 3. 比對方法

- 將 sRGB HEX 轉 CIE Lab：sRGB → 去 gamma（線性化）→ XYZ（D65）→ Lab。
- 距離用 **ΔE（CIE76，Lab 三維歐氏距離）**，取最小者為最接近色。
- 選 CIE76：足夠、輕量（約 30 行），較 RGB 直接距離更貼近人眼感知。

## 4. 元件與資料流

沿用專案「純函式 data/邏輯檔（不碰 DOM）＋渲染檔」慣例。

### 4.1 新增 `src/js/pccs-match.js`
- 依賴 `pccs-data.js` 既有全域：`PCCS_HUES`、`PCCS_TONES`、`PCCS_GRAYS`、`mixColor`、`hexToRgb`。
- 內部：`hexToLab(hex)`、`deltaE76(labA, labB)`、`buildCandidates()`（建一次候選表）。
- 導出 `window.nearestPCCS(hex)` →
  ```js
  // 彩色
  { notation: 'lt8', toneZh: '明亮', hueName: '黄', pccsHex: '#...' }
  // 無彩色
  { notation: 'ltGy', toneZh: '無彩色', hueName: '', pccsHex: '#d9d9d9' }
  ```
- 不碰 DOM；可被 Node `require`（沿用 pccs-data.js 風格，方便日後測試）。

### 4.2 `src/seasons.html`
- 在 `seasons.js` 之前依序加載：`pccs-data.js` → `pccs-match.js` →（既有）`seasons-data.js` → `seasons.js`。
  （`pccs-match.js` 在載入時讀取 `pccs-data.js` 的全域，故須排在其後。）

### 4.3 `src/js/seasons.js`
- `fullCell(hex)` 由「純色塊」改為「色塊＋格下標記」小卡：
  - 色塊 `div.blk`（背景＝季節原色），其下 `div.pccs-lab`：粗體 `notation` ＋ 一行 `toneZh·hueName`（無彩色僅顯示 `toneZh`）。
  - 呼叫 `window.nearestPCCS(hex)` 取標記。
  - **回退防護**：若 `typeof window.nearestPCCS !== 'function'`，退回現狀純色塊（不顯示標記、不報錯）。
  - `data-hex` 仍為季節原色；點擊／鍵盤複製行為不變（複製的是季節色票 HEX）。
  - `aria-label` 補充最接近 PCCS 資訊（如「#XXXXXX，最接近 PCCS lt8 明亮·黃，點擊複製」）。
- 其餘渲染、展開/收合、toast 不變。

### 4.4 `src/css/seasons.css`
- `.full-cell` 由純色塊改為小卡：白底、圓角、陰影；內含 `.full-cell .blk`（固定高度色塊）與 `.full-cell .pccs-lab`（置中小字，notation 粗體、副標灰色）。
- 維持 `.full-grid` 6 欄、窄螢幕（≤560px）4 欄。
- `.full-cell:focus-visible` 外框保留。

## 5. 不做（YAGNI）

- 不做對比雙色（B）或懸停顯示（C）版面。
- 不改精選代表色。
- 不引入色彩函式庫（自寫 Lab/ΔE）。
- 不新增色彩硬資料（全部由 pccs-data.js 既有資料推導）。

## 6. 檔案清單

| 檔案 | 動作 |
|---|---|
| `src/js/pccs-match.js` | 新增（候選表＋`nearestPCCS`＋Lab/ΔE76） |
| `src/seasons.html` | 修改（加載 pccs-data.js、pccs-match.js） |
| `src/js/seasons.js` | 修改（fullCell 顯示最接近 PCCS 標記＋回退防護＋aria） |
| `src/css/seasons.css` | 修改（full-cell 小卡樣式） |
