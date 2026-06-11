# 明度辨別測驗（亮度辨別）— 設計文件

- 日期：2026-06-11
- 角色：以 JPCA 個人色彩專家把關內容正確性
- 參考實作：清濁度測驗 `src/quiz-seidaku.html` ／ `quiz-seidaku-data.js` ／ `quiz-seidaku.js`（鏡像其架構）

## 目標

新增一個**明度辨別測驗**（亮度辨別），與清濁度測驗一樣：四個顏色選項、單題制、連續答對計數。訓練使用者辨別顏色明度（亮度）高低。

## 範圍決策（已與使用者確認）

1. **出題機制**：四選一「選出明度最高（最亮）或最低（最暗）」，隨機問最高或最低。單一客觀答案。
2. **題型**：兩種隨機交替——
   - **混合色相**（mixed）：四色色相分散。
   - **類似色系**（similar）：四色色相相同或相鄰（色相差 ≤2）。
3. **明度真值**：以色塊**實際顯示色的感知亮度（luminance, Rec.601）**為準（「眼睛看到的亮度」），不另建 PCCS 明度表。
4. 命名：檔案用 `meido`（明度），對應 `seidaku`（清濁）。頁面標題「明度辨別測驗」（副標註明＝亮度）。

## 架構（鏡像清濁測驗的分層）

純 vanilla HTML/CSS/JS、無 build step；資料層／渲染層／Node 測試分離。

| 檔案 | 動作 | 內容 |
|---|---|---|
| `src/quiz-meido.html` | 新增 | 載入 pccs-data → quiz-meido-data → quiz-meido.js；樣式 style.css + quiz-meido.css |
| `src/js/quiz-meido-data.js` | 新增 | 純邏輯：`meidoOf`、`generateQuestion`，Node 匯出供測試 |
| `src/js/quiz-meido.js` | 新增 | DOM 渲染與互動（出題、選取、公布、連續答對） |
| `src/css/quiz-meido.css` | 新增 | 測驗版面樣式（比照 quiz-seidaku.css） |
| `tests/quiz-meido-data.test.js` | 新增 | 資料層測試（明度函式、出題合法性、可重現、兩題型） |
| `src/index.html` | 修改 | 新增第 5 張卡片「明度辨別測驗」 |

## 資料層（quiz-meido-data.js）

取得 PCCS 資料的方式比照 quiz-seidaku-data.js（Node：require `./pccs-data.js`；瀏覽器：全域變數）。需要 `getColor`、`hexToRgb`。

### 明度函式

```
meidoOf(toneId, hueNum) → number   // 0–255 感知亮度
  = Rec.601 luma of getColor(toneId, hueNum)
  = 0.299*r + 0.587*g + 0.114*b
```

輔助：`meidoScale10(luma) = round(luma / 255 * 10, 1)`（公布時顯示的 0–10 明度值）。

### 題型常數

- 全部 12 色調（含 v）與色相 1–24 皆可用——目標是涵蓋明度全域。
- `SIMILAR_HUE_WINDOW = 2`：類似色系題，四色色相落在某基準色相 ±2 的環狀窗內。
- `MIXED_MIN_HUE_DIFF = 4`：混合色相題，任兩色色相的環狀差 ≥ 4（確保色相確實分散）。
- `MIN_MEIDO_GAP = 24`（0–255 尺度，約 9.4%）：答案與第二名的明度差下限，確保可作答。
- `MAX_RESAMPLE = 200`：單題重抽上限（防禦無限迴圈）。

### 出題

```
generateQuestion(rng = Math.random) → {
  mode: "mixed" | "similar",
  ask: "highest" | "lowest",
  colors: [ {toneId, hueNum} × 4 ],   // 4 個相異 (色調,色相) 色塊
  answerIndex: 0–3                      // ask 對應的極值色塊索引
}
```

流程：
1. `mode` ← rng 取 mixed／similar（各 0.5）。
2. `ask` ← rng 取 highest／lowest（各 0.5）。
3. 重抽迴圈（至多 `MAX_RESAMPLE` 次）：
   - 依 mode 抽 4 個相異 `(toneId, hueNum)`：
     - similar：先抽基準色相 `h0`，四色色相各自落在 `h0±SIMILAR_HUE_WINDOW`（環狀，1–24），色調隨機；確保 4 個 (色調,色相) 互異。
     - mixed：抽 4 個色相使兩兩環狀差 ≥ `MIXED_MIN_HUE_DIFF`，色調隨機；確保 4 個 (色調,色相) 互異。
   - 計算四色 `meidoOf`。
   - 依 `ask` 找極值（highest=max，lowest=min）。
   - 若極值與第二名的明度差 ≥ `MIN_MEIDO_GAP` → 接受；否則重抽。
4. 達重抽上限仍不合 → 放寬：直接接受當次極值（保底，不卡死）。
5. `answerIndex` = 極值色塊索引。

> rng 為注入點：相同 rng 序列 → 相同題目（可重現，供測試）。

### Node 匯出

`meidoOf`、`meidoScale10`、`generateQuestion`，以及常數（`SIMILAR_HUE_WINDOW`、`MIXED_MIN_HUE_DIFF`、`MIN_MEIDO_GAP`）供測試引用。

## 渲染層（quiz-meido.js）

比照 quiz-seidaku.js 的 state／newQuestion／selectChoice／revealAnswer／submit 流程。

- **state**：`{ question, selectedIndex, answered, streak }`。
- **題目提示**：依 `ask` 動態設定——
  - highest → 「下面四個顏色中，哪一個的**明度最高（最亮）**？」
  - lowest → 「…**明度最低（最暗）**？」
- **選項**：4 個色塊，背景色 `getColor(toneId, hueNum)`，點擊選取（與清濁測驗相同互動）。
- **公布**（revealAnswer）：
  - 計分：答對 streak+1，答錯歸 0。
  - 每色塊下方顯示：`toneId+hueNum`（PCCS 記號）、色調 jpName／zhName、明度值 `meidoScale10`、✓（答案）／✗（誤選）。
  - 總結：「答對了！／答錯了。明度最高（最亮）的是 `lt8`（明度 8.2）。」（lowest 對應「最低（最暗）」）。
- **提示載入失敗防禦**：缺 `generateQuestion`／`getColor`／`findTone`／`meidoOf` 時插入錯誤訊息（比照 seidaku）。

## HTML（quiz-meido.html）

比照 quiz-seidaku.html：header（標題「明度辨別測驗」＋回首頁）、`#quiz-question`（動態提示，初始可留空由 JS 填）、`#streak-count`、`#choices`、`#quiz-explanation`、`#quiz-submit`。載入三支 script（pccs-data → quiz-meido-data → quiz-meido）。

> 注意：清濁測驗的提示是靜態 HTML；本測驗提示需隨 ask 變動，故 `#quiz-question` 文字由 quiz-meido.js 設定。

## CSS（quiz-meido.css）

比照 quiz-seidaku.css 的版面（quiz-header／quiz-main／quiz-choices 四格／choice-swatch／choice-label／seidaku-tag 對應的明度標籤／quiz-button／hidden）。沿用相同 class 命名以維持一致外觀。

## 首頁卡片（index.html）

於既有卡片後新增第 5 張：

```html
<a href="./quiz-meido.html" class="topic-card">
  <h2>明度辨別測驗</h2>
  <p>目視判斷明度（亮度）高低 — 四選一・混合色相／類似色系・連續答對計數</p>
</a>
```

## 測試（tests/quiz-meido-data.test.js）

- **明度函式**：`meidoOf` 對白>黑、同色相 `p`>`dk`、加白變亮等基本單調性；`meidoScale10` 落在 0–10。
- **出題合法性**（大量隨機 + 固定 rng）：
  - `colors` 為 4 個相異 `(toneId,hueNum)`。
  - `ask ∈ {highest, lowest}`、`mode ∈ {mixed, similar}`。
  - `answerIndex` 指向真正的極值（依 ask 重新計算 meidoOf 驗證）。
  - 答案與第二名明度差 ≥ `MIN_MEIDO_GAP`（除非觸發保底，測試以大量樣本驗證絕大多數符合；對保底情形放寬）。
  - similar：四色色相皆在某基準 ±`SIMILAR_HUE_WINDOW` 環狀窗內。
  - mixed：四色兩兩色相環狀差 ≥ `MIXED_MIN_HUE_DIFF`。
- **可重現**：相同 rng 序列 → `deepStrictEqual` 相同題目。
- **兩題型皆出現**：大量出題中 mixed 與 similar 都有。

> 保底（達重抽上限）會讓「明度差≥門檻」偶爾不成立。測試策略：以固定 rng 驗證可重現與結構；以大量預設 rng 驗證「絕大多數」題目滿足門檻（例如 ≥95%），不要求 100%，以免保底情形造成偶發失敗。

## 驗收

- `node tests/quiz-meido-data.test.js` 全綠。
- 既有測試不受影響（本功能不改動 pccs-data 等共用檔；僅新增檔案＋首頁卡片）。
- 人工視覺驗證（瀏覽器）：兩種題型出題、提示隨最高／最低變動、選取與公布、明度值顯示、連續答對、375px 響應式、首頁第 5 張卡片連結。

## 非目標（YAGNI）

- 不做排序題型、不做拖拉互動（僅四選一點選）。
- 不另建 PCCS 明度數值表（以顯示亮度為真值）。
- 不做難度加權（v1 以明度差門檻保證公平即可；未來可加）。
- 不改動清濁測驗或其他既有頁面。
