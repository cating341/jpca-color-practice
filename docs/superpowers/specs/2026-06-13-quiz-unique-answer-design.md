# 配色/調和論測驗：唯一正解（嚴格定義 + 顏色數一致）設計

日期：2026-06-13
分支：feat/munsell（沿用）
修改對象：`src/js/quiz-haishoku-data.js`（出題與干擾選擇）；`tests/quiz-haishoku-data.test.js`（強化斷言）。頁面 `quiz-haishoku.js`/`.css`/`.html` 不需改。

## 目標

讓每一題都只有**唯一正解**：
1. 顯示的配色範例不得同時符合任一「干擾選項」的定義（嚴格確認定義）。
2. 同一題的色塊組選項**顏色數量一致**（2 色配色與 3 色配色不可並列於同題）。

## 背景：為何需要

許多配色法在「顏色層面」會重疊：
- `v6,v8,v10,v12`（色相漸層）同時是**同一色調**（皆 v 調）。
- `p8,lt8,b8,dp8`（明度漸層）同時是**同一色相**（皆 hue 8）。
- 同一色相／類似色調／對照色調的定義都是「同色相、不同色調」，結構同義。
- `g4,d16`（中間色調 Tonal）色相差 12，幾何上也是「二色（Dyad）」。

因此「純列舉互斥對」易漏；改用**可計算結構述詞**自動偵測大多數重疊，再用小量**人工策展**補足無法演算區分的語意對組。

## 核心機制

每題：選正解 scheme A 與其一組 displayExample → 選題型 → 選 3 個干擾。

**唯一性保證（關鍵簡化）**：只要求「**每個干擾項都與正解 A 不可混淆**」。
- type A（看配色選名稱）：顯示 A 的範例、選項為名稱。干擾名與 A 不可混淆 ⇒ A 的範例不符合該干擾定義 ⇒ 只有 A 正確。干擾名**不限色數**（2 色範例本就不符合 3/4 色配色法）。
- type B（看名稱選配色）：顯示 A 名稱、選項為色塊組。干擾範例所屬 scheme 與 A 不可混淆 ⇒ 干擾範例不符合 A 定義 ⇒ 只有 A 的範例正確。並要求**所有選項色數＝displayExample 色數**、且各干擾範例 colors 互不相同、且不等於正解範例。
- 干擾項彼此是否互斥**不影響正確性**（相對於所顯示的單一範例，它們都不成立），故不設此限制。

## 可混淆關係 `confusable(a, b)`（對稱，載入時預先計算）

`confusable(a,b)` 為真，當以下任一成立：
1. **可計算結構衝突**：a 的某個 example 滿足 b 的可計算述詞，或 b 的某個 example 滿足 a 的可計算述詞。
2. **人工策展**：a、b 同屬一個 `EXTRA_CONFUSABLE` 家族／成對（處理無法演算區分的語意對組）。

### 可計算述詞 `match`（依 scheme 的 rule.type 指派；存於 pool 條目）

解析每個記號：`parseColorNotation` → 有彩 `{toneId,hueNum}`／無彩 `{value}`。輔助：`allChromatic`、`sameHue`（皆有彩且 hueNum 相同）、`sameTone`（皆有彩且 toneId 相同）、`cyclicHueDiff(h1,h2)=min(|d|,24-|d|)`。

| rule.type（來源 scheme） | match 述詞 |
|---|---|
| `hue-diff {0,0}`（同一色相） | `n>=2 && allChromatic && sameHue`（同色相任意色數；故 4 色同色相漸層亦判為同一色相） |
| `hue-diff {min,max}`（類似 1-3、對照 8-10、補色 11-12，min>0） | `n==2 && allChromatic && cyclicHueDiff ∈ [min,max]` |
| `same-tone`（同一色調） | `n>=2 && allChromatic && sameTone` |
| `different-tone-same-hue`（類似色調）、`contrast-tone`（對照色調） | `n>=2 && allChromatic && sameHue` |
| `dominant`（主調） | `n>=3 && allChromatic && (sameHue || sameTone)` |
| `hue-gradation`（色相漸層） | `n>=3 && allChromatic && sameTone` |
| `lightness-gradation`/`saturation-gradation`/`tone-gradation` | `n>=3 && allChromatic && sameHue` |
| `dyad` | `n==2 && allChromatic && cyclicHueDiff==12` |
| `triad` | `n==3 && allChromatic && 各相鄰環狀色相間距 ∈ [7,9]` |
| `tetrad` | `n==4 && allChromatic && 各相鄰環狀色相間距 ∈ [5,7]` |
| `dominant-color`、`camaieu`、`tone-on-tone` | `n>=2 && allChromatic && sameHue` |
| `dominant-tone`、`tone-in-tone` | `n>=2 && allChromatic && sameTone` |
| `accent`/`accent-warm`/`separation`（含無彩，難演算） | `null`（改由 EXTRA 與其他 match 涵蓋） |
| `natural`/`complex`（方向性，難演算） | `null` |
| `split-complement`/`bicolor`/`tricolor`/`faux-camaieu`/`tonal` | `null`（由 EXTRA 策展） |

合併條目（重點配色、分離配色）`match=null`。

> 設計理由：`match` 只實作**可靠**的結構述詞（色相差、同色相、同色調、幾何間距）；模糊／方向性／面積性的規則設 `null`，改由 `EXTRA_CONFUSABLE` 處理，避免不準確的述詞造成「漏判 ⇒ 多重正解」。

### `EXTRA_CONFUSABLE`（人工策展；補 match=null 的語意對組）

以 scheme 的 `name`（buildName 後）為鍵。家族內兩兩互斥：

- **M1**：`[重點配色（Accent／アクセントカラー）, 分離配色（Separation／セパレーション）]`
- **M2 家族**：
  - 近似同色相 2 色：`[卡邁厄配色（Camaieu）, 仿卡邁厄配色（Faux Camaieu）, 同色系配色（Tone on Tone）]`
  - 同／濁色調多色：`[主調色調配色（Dominant Tone）, 同色調配色（Tone in Tone）, 中間色調配色（Tonal）]`
  - 多色幾何/對比 3 色：`[三色配色（Triad）, 分裂補色（Split Complementary）, 三色配色（Tricolor）]`
  - 二色強對比：`[二色配色（Dyad）, 雙色配色（Bicolor）]`

> 自然配色（Natural）、反自然配色（Complex）、四色配色（Tetrad）、主調色相配色（Dominant Color）為單例（無 EXTRA 邊）；其結構由 match 或本身的特異性區分，不需策展。

### 預計算

載入時對同級每一對 `(a,b)` 計算 `confusable`，存成對稱查詢（如 `Set` of `"levelName_a||name_b"` 排序鍵）。`existsExampleSatisfying(a→b)` = `a.examples.some(ex => satisfies(ex.colors, b.match))`；`satisfies(colors, null)=false`。

## 出題 generateQuestion(range, rng) 修改

1. 過濾候選池（依 range）；隨機選正解 A、displayExample、type（A/B）。
2. 候選干擾 = 同級、name≠A、且 `!confusable(A, d)`。
3. **type B**：再要求 d 有「色數＝displayExample 色數」的 example；逐一選色數相符、colors 未用過的 example（沿用既有 used-set，含與正解 colors 不同）。若湊不到 3 個 → **回退 type A**。
4. **type A**：從候選干擾隨機取 3 個相異 name（不限色數）。
5. 洗牌、計 answerIndex（type A 用 name `indexOf`；type B 用 example 物件 `indexOf`）。
6. 保底：若 type A 候選 < 3（理論上不會，池子夠大且 confusable 稀疏）→ 放寬為「同級任意相異」補滿，確保不回傳 null。
7. 回傳沿用既有結構 `{ type, level, schemeName, desc, answerIndex, displayExample, options }`。

## 測試 tests/quiz-haishoku-data.test.js（強化）

保留既有斷言，新增：
- **唯一正解（type A）**：對每個 scheme 當正解、多種子，顯示的 displayExample 不滿足任一干擾的 `match`（可演算者），且與任一干擾非 EXTRA 同家族 → 等價於 `!confusable(answer, 各干擾)`。直接斷言 `!confusable(answer.name, opt)` 對每個干擾成立。
- **唯一正解（type B）**：每個干擾 example 不滿足正解的 `match`；且 `!confusable(answer, 干擾 scheme)`。
- **顏色數一致（type B）**：4 選項 colors.length 相等。
- **回退**：建構一個「同色數非混淆兄弟 < 3」的情境（如以 4 色漸層為正解強制 type B 傾向），斷言實際回傳為 type A（或 type B 時 4 選項仍合法且色數一致）。
- **confusable 對稱性**：抽樣多對驗 `confusable(a,b)===confusable(b,a)`。
- **已知重疊案例**：斷言 `confusable("色相漸層（Hue Gradation）","同一色調配色（Identity Tone）")===true`（同 v 調）、`confusable("明度漸層（Lightness Gradation）","同一色相配色（Identity Hue）")===true`（同 hue）、`confusable("中間色調配色（Tonal）","二色配色（Dyad）")===true`（g4,d16 差 12）、`confusable("類似色相配色（Analogy Hue）","對照色相配色（Contrast Hue）")===false`。
- 種子化可重現；病態 rng 仍回傳合法題目。

## 非目標（YAGNI）

- 不實作模糊述詞（漸層子類的明度/彩度單調、自然/反自然方向、面積比）；以策展與保守 match 取代。
- 不改頁面 UI／互動。
- 不改 haishoku/harmony 內容資料。

## 風險與緩解

- **漏判（多重正解）**：match 只取可靠述詞 + 保守策展（寧可過度互斥）。過度互斥只會減少干擾多樣性與使部分題回退 type A，不會產生多重正解。已知重疊案例納入測試把關。
- **干擾不足**：confusable 稀疏（多為小家族/成對），2 色題仍可湊 4 選項；3/4 色題不足時自動回退 type A，保證可出題。
