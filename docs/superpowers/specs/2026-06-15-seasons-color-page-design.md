# 四季色彩教學頁 設計（Seasons Color Page）

日期：2026-06-15
分支：feat/munsell（沿用現有工作分支）

## 1. 目標

新增一個教學頁 `src/seasons.html`，說明 JPCA 個人色彩四季（春 Spring／夏 Summer／秋 Autumn／冬 Winter）各自代表的色彩屬性，並以從參考圖取得的 HEX 製作「四季代表色色卡表」。

頁面歸類於首頁「學習」群組，與 PCCS、配色基礎、色彩調和論、Munsell、PCCS 標示法並列。

色彩來源：`ref/IMG_spring.JPEG`、`ref/IMG_summer.JPEG`、`ref/IMG_altum.JPEG`、`ref/IMG_winter.JPEG`（各為一季的 24 色票，4 欄 × 6 列）。`ref/` 為考試素材的真實來源（source of truth）。

## 2. 重要限制

- `ref/` 已被 gitignore、**不會部署**。因此頁面**不可**直接引用 ref 圖片，所有色票一律以 **CSS HEX** 呈現，HEX 由目視四張參考圖取得。
- 純 vanilla HTML/CSS/JS，無框架、無 build step、無 npm 套件，須能在瀏覽器原生執行（符合 CLAUDE.md 與 GitHub Pages 部署）。
- UI 文字使用繁體中文（zh-Hant）。

## 3. 頁面結構（由上到下）

1. **頁首** `seasons-header`：標題「四季色彩 パーソナルカラー」＋「← 回到首頁」連結。沿用既有 header 樣式慣例。
2. **四季定位矩陣**：2×2 矩陣，橫軸＝黃底（暖）/ 藍底（冷），縱軸＝明亮/淺 ｜ 深沉/濃。四格分別定位春（暖×明亮）、夏（冷×明亮）、秋（暖×深沉）、冬（冷×深沉）。每格含季名與 2–3 個印象關鍵字。
3. **四季區塊**（順序：春 → 夏 → 秋 → 冬），每季一個 `season-section`，含：
   - **屬性卡**（六欄）：底色 Base、明度 Value、彩度 Chroma、清濁 Tone、對比 Contrast、印象關鍵字。
   - **精選代表色**：每季 8–12 個代表色，色塊 ＋ 中文色名 ＋ HEX，預設顯示。
   - **可展開完整色票**：「▸ 展開完整 24 色票」切換鈕，點擊展開該季完整 24 色（6×4 格、忠實還原原圖閱讀順序），再點收合。

## 4. 屬性內容（依 JPCA 四季理論）

| 季 | 底色 | 明度 | 彩度 | 清濁 | 對比 | 印象關鍵字 |
|----|------|------|------|------|------|-----------|
| 春 Spring | 黃底（暖） | 高明度 | 中～高彩度 | 清色 | 中等 | 明亮・溫暖・清新・活潑・年輕 |
| 夏 Summer | 藍底（冷） | 高明度 | 低彩度 | 濁色 | 低對比 | 柔和・優雅・清涼・粉嫩 |
| 秋 Autumn | 黃底（暖） | 低明度 | 低～中彩度 | 濁色 | 中等 | 沉穩・濃郁・大地・成熟 |
| 冬 Winter | 藍底（冷） | 高彩度 | 高彩度 | 清色 | 高對比 | 鮮明・強烈・俐落・都會 |

> 註：清濁判斷依「加白黑＝清、加灰＝濁」，與彩度高低無關（見專案既有定義）。

## 5. 資料結構

`src/js/seasons-data.js`，匯出（掛在 `window`）一個 `SEASONS` 陣列，每季一個物件：

```js
const SEASONS = [
  {
    key: 'spring',
    name: '春 Spring',
    emoji: '🌸',
    quadrant: { base: '黃底（暖）', value: '明亮' },
    attrs: {
      base: '黃底（暖色傾向）',
      value: '高明度',
      chroma: '中～高彩度',
      tone: '清色（鮮明、不混濁）',
      contrast: '中等',
      keywords: '明亮・溫暖・清新・活潑・年輕',
    },
    // 精選代表色（教學重點）
    representative: [
      { name: '鮮紅', hex: '#D6402A' },
      { name: '鮮橘', hex: '#EF7E2E' },
      // …8–12 個
    ],
    // 完整 24 色票，依原圖閱讀順序（逐列：第1列4色 → 第6列4色 → 共24）
    full: [ '#C8332E', '#EF7E2E', /* …共 24 個 HEX */ ],
  },
  // summer / autumn / winter …
];
```

精選代表色（curated，供記憶；最終 HEX 於實作時逐一目視校正）：

- **春**：鮮紅、鮮橘、金黃、嫩黃、蜜桃珊瑚、草綠、黃綠、亮藍、土耳其藍、暖粉
- **夏**：玫瑰粉、霧粉、嫩粉、薰衣草紫、藕紫、粉藍、灰藍、霧綠、檸檬黃、紫丁香
- **秋**：番茄紅、鏽橘、芥末黃、駝色、橄欖綠、苔綠、鴨綠、磚紅、銅棕、米杏
- **冬**：洋紅、正紅、寶藍、紫羅蘭、葡萄紫、松綠、翡翠綠、桃紅、冰粉、純白、檸檬黃、黑

`full`（每季 24 色）於實作時依各參考圖逐列轉錄為 HEX。

## 6. 渲染與互動

`src/js/seasons.js`：
- 讀取 `SEASONS`，動態產生定位矩陣、四季區塊、屬性卡、精選色卡、完整色票格。
- **展開/收合**：每季完整 24 色票預設隱藏，切換鈕以 class toggle 控制顯示。
- **點擊複製 HEX**：點任一色塊（含色名卡與完整色票格）以 `navigator.clipboard.writeText` 複製其 HEX，並短暫顯示「已複製」提示（`navigator.clipboard` 不可用時靜默略過，不報錯）。

## 7. 樣式

`src/css/seasons.css`：沿用 `style.css` 的設計語彙（圓角、陰影、字級、配色），不重複定義全域樣式。色卡與矩陣以 grid/flex 排版，RWD 在窄螢幕自動換行。

## 8. 首頁整合

`src/index.html` 學習群組（`<section class="topic-group">`）內新增一張卡片：

```html
<a href="./seasons.html" class="topic-card">
  <span class="card-icon">季</span>
  <span class="card-body"><h2>四季色彩</h2><p>春夏秋冬四型的色彩屬性（黃底/藍底・明度・清濁・印象）＋四季代表色色卡表</p></span>
</a>
```

## 9. 不做（YAGNI）

- 不做四季測驗（本頁為教學頁；測驗如需可日後另開）。
- 不加延伸欄位（人物特徵／代表意象／易混淆季節）。
- 不嵌入或部署 ref 原圖。
- 不引入框架或 build step。

## 10. 檔案清單

| 檔案 | 動作 |
|------|------|
| `src/seasons.html` | 新增 |
| `src/css/seasons.css` | 新增 |
| `src/js/seasons-data.js` | 新增（四季屬性＋色彩資料） |
| `src/js/seasons.js` | 新增（渲染＋展開＋複製互動） |
| `src/index.html` | 修改（新增學習卡片） |
