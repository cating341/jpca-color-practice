# 配色・色彩調和論測驗（M1/M2 標籤）設計

日期：2026-06-12
分支：feat/munsell（沿用當前工作分支）

## 目標

新增單一測驗頁，題庫涵蓋 **M1 配色基礎（haishoku）** 與 **M2 色彩調和論（harmony）** 兩級，每題標註 `M1`／`M2` 程度 tag，並可切換出題範圍（全部／只 M1／只 M2）。雙向題型：看配色選名稱、看名稱選配色。

既有 `haishoku.html`(M1)、`harmony.html`(M2) 為參考頁，已有 `haishoku-data.js`、`harmony-data.js`，本測驗重用其 scheme 與 examples 作題庫，不重複定義配色內容。

## 範圍決策（brainstorming 結論）

- 題型：**雙向**（A 看配色選名稱／B 看名稱選配色），每題隨機其一。
- 結構：**單一測驗頁 + 範圍切換**（全部／只 M1／只 M2），每題標 M1/M2 tag。
- **跨級同義詞問題**：M1 與 M2 有重疊概念（如 M1「補色色相配色 v2+v14」≡ M2「二色配色 Dyad v2+v14」）。解法：**每題 4 個選項一律與正解同一級**，題上的 tag 即指明該用哪套詞彙作答。
- 檔名沿用 `quiz-haishoku.*`（頁面標題標明涵蓋 M1 配色＋M2 調和論）。

## 檔案結構

- Create `src/js/quiz-haishoku-data.js` — 出題純邏輯，`require` haishoku-data.js + harmony-data.js + pccs-data.js，可 Node require。
- Create `tests/quiz-haishoku-data.test.js` — 出題邏輯測試。
- Create `src/quiz-haishoku.html`、`src/css/quiz-haishoku.css`、`src/js/quiz-haishoku.js` — 測驗頁。
- Modify `src/index.html` — 新增 1 張入口卡。

## 題庫 SCHEME_POOL（攤平規則）

由 `quiz-haishoku-data.js` 在載入時建構，從兩份資料攤平：

**命名規則（确保同級內唯一）**：`name = scheme.title + (scheme.titleEn ? "（" + scheme.titleEn + "）" : "")`。

> 必要性：M2 內 `triad`（標準・トライアド）與 `tricolor`（對比・トリコロール）的中文 `title` 都是「三色配色」，會衝突；附上 titleEn 後成為「三色配色（Triad）」與「三色配色（Tricolor）」，同級內唯一，且更具教學資訊。其餘 scheme 的 title 本就唯一，附 titleEn 亦無妨。

- **M1（haishoku）**：走訪 `HAISHOKU_CATEGORIES[].schemes[]`。
  - 多數 category：每個 scheme 一筆，套用上述命名規則。
  - `accent`（重點配色）、`separation`（分離配色）兩 category：其 3 個子 scheme 是同概念變體，**合併為一筆**，`name = category.title`（如「重點配色（Accent／アクセントカラー）」，已唯一，不再附 En），`examples` 併入該 category 所有子 scheme 的 examples，`desc` 取 category.description 第一句。
- **M2（harmony）**：走訪 `HARMONY_SECTIONS[].schemes[]`，每個 scheme 一筆，套用上述命名規則。

每筆題庫條目：

```
{
  level: "M1" | "M2",
  name: "類似色相配色（Analogy Hue）",   // 顯示與作答名稱（同級內唯一）
  examples: [ { colors: ["v10","v12"], label: "黃綠＋綠" }, ... ],
  desc: "色相差在 1~3 的配色"          // scheme.description 第一句（句號前），公布用
}
```

說明取 `description` 第一句：以「。」切分取第 0 段（若無「。」則取整串）。Accent/Separation 合併筆的 desc 取 category.description 第一句。

每級條目數：M1 = 色相(4)+色調(3)+主調(1)+漸層(4)+重點(1)+分離(1) = 14；M2 = 標準(4)+類似(7)+對比(2)+色調對比(1)+Complex(1) = 15。皆 ≥4，干擾項充足。

## 出題 generateQuestion(range, rng)

- `range ∈ {"all","M1","M2"}`；`rng` 預設 Math.random，可注入種子 PRNG。
- 流程：
  1. 依 range 過濾出候選池（all = 全部）。
  2. 隨機抽 1 筆為正解 scheme；從其 `examples` 隨機取 1 組為 `displayExample`。
  3. 隨機 type A/B。
  4. 干擾項：從**與正解同級**（`level` 相同）且 `name` 不同的條目中抽 3 筆。
  5. type A：options = 4 個名稱字串（正解名 + 3 干擾名），洗牌。
     type B：options = 4 組 example（正解 displayExample + 3 干擾各自隨機 example），洗牌；干擾 example 的 colors 不得與正解完全相同。
  6. `answerIndex` = 正解在洗牌後的位置。
- 回傳：
  ```
  {
    type: "A" | "B",
    level: "M1" | "M2",
    schemeName: "類似色相配色",
    desc: "...",
    answerIndex: 0..3,
    displayExample: { colors:[...], label:"..." },   // 題幹顯示用（A 顯示其色塊；B 之正解 example）
    options: [ ... ]    // A：字串名稱×4；B：{colors,label}×4
  }
  ```
- 保底：同級候選 < 4（理論上不會，兩級皆 ≥14）或病態 rng 抽不到 → 取該級前 4 筆固定組成，確保不回傳 null。

## 測驗頁 quiz-haishoku.html

- Header（含 back-link）、標題「配色・色彩調和論測驗」、副標說明涵蓋 M1 配色＋M2 調和論。
- **範圍切換**：三顆按鈕／單選（全部／只 M1／只 M2），切換即出新題並重置連續答對。預設「全部」。
- 題幹：顯示題目文字、`M1`／`M2` tag（色塊樣式的小標籤）、連續答對計數。
  - type A：題幹下方顯示 displayExample 的等寬色塊列；選項為 4 個名稱按鈕。
  - type B：題幹顯示正解名稱；選項為 4 組等寬色塊列。
- 互動沿用既有測驗：選一 → 送出 → 公布（✓／✗、正解名稱＋tag＋desc）→ 下一題；連續答對計數（答錯歸零）。
- 色塊：以 `getSchemeColor(記號)` 解析（支援 `v2`、`b5`、`N2`、`Wh`、`Bk`、`N9.5` 等）。多色配色等寬並排（不做 accent/separation 面積版型）。

## 測試 tests/quiz-haishoku-data.test.js

- `SCHEME_POOL` 同時含 M1 與 M2 條目（各 ≥4）；每筆有 `level`、`name`、非空 `examples`、`desc`；每個記號都能 `getSchemeColor` 解析（不丟錯）。
- 同級內 `name` 唯一。
- `generateQuestion`（種子化 rng，多輪）：4 選項、`answerIndex` 0–3、type ∈ {A,B}、`level` 與正解一致。
- 4 個選項皆同級；type A 四名稱相異；type B 四組 example 來自相異 scheme。
- `range="M1"` → level 恆 M1；`"M2"` → 恆 M2；`"all"` 多輪抽樣兩級皆出現。
- 種子化可重現；病態 rng（常數）仍回傳合法題目，不為 null。

## 非目標（YAGNI）

- 不重新定義配色內容（重用 haishoku/harmony 資料）。
- 不做 accent/separation 的面積比例版型、不做 harmony 幾何色相環（測驗考配色法辨識）。
- 不做計分排行、不持久化進度。

## 部署

`src/` as-is 發佈，無 build step；新增皆原生 HTML/CSS/JS、無 npm 相依。GitHub Pages 與 Docker 不需調整。
