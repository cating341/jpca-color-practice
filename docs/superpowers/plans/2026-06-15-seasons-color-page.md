# 四季色彩教學頁 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增 `src/seasons.html` 教學頁，說明 JPCA 四季（春夏秋冬）色彩屬性，並以取自參考圖的 CSS HEX 製作四季代表色色卡表（精選色＋可展開完整 24 色），並在首頁加入入口卡片。

**Architecture:** 沿用專案既有的「資料檔（`*-data.js`，掛 `window`）＋ 渲染檔（`*.js`）＋ 樣式檔（`*.css`）＋ HTML 殼」模式。資料驅動：`seasons-data.js` 內含四季的屬性與色彩 HEX；`seasons.js` 動態渲染定位矩陣、四季區塊、屬性卡、色卡、展開互動與點擊複製 HEX。

**Tech Stack:** 純 vanilla HTML/CSS/JS，無框架、無 build step（符合 CLAUDE.md）。本專案無測試框架，故驗證採用 `node --check`（JS 語法）＋ 瀏覽器目視檢查。

---

## 重要前提

- `ref/` 已 gitignore、**不部署**，頁面所有色票一律用 **CSS HEX**（本計畫已內含逐格取自四張參考圖的 HEX）。
- 色彩閱讀順序：每張參考圖為 4 欄 × 6 列＝24 色；`full` 陣列以**逐列、左到右**（第1列4色 → 第6列4色）排列。
- 清濁定義：加白黑＝清、加灰＝濁，與彩度高低無關。

## 檔案結構

| 檔案 | 動作 | 責任 |
|------|------|------|
| `src/js/seasons-data.js` | 新增 | 四季的屬性文字、精選代表色、完整 24 色 HEX 資料；掛 `window.SEASONS` |
| `src/js/seasons.js` | 新增 | 讀資料渲染矩陣＋四季區塊；展開/收合與點擊複製 HEX 互動 |
| `src/css/seasons.css` | 新增 | 本頁專屬樣式（矩陣、區塊、屬性卡、色卡、完整色票格、toast） |
| `src/seasons.html` | 新增 | 頁面殼：header、矩陣容器、四季容器、引入 css/js |
| `src/index.html` | 修改 | 學習群組新增「季」入口卡片 |

---

## Task 1: 建立色彩資料檔 `seasons-data.js`

**Files:**
- Create: `src/js/seasons-data.js`

- [ ] **Step 1: 寫入完整資料檔**

```js
// 四季色彩資料。色票 HEX 目視取自 ref/IMG_spring|summer|altum|winter.JPEG
// （各 4 欄 × 6 列 = 24 色）。ref/ 不部署，故此處以 HEX 還原。
// full[] 依原圖閱讀順序：逐列、左到右（第1列4色 → 第6列4色）。
const SEASONS = [
  {
    key: 'spring',
    name: '春 Spring',
    emoji: '🌸',
    accent: '#EF9A2E',
    quadrant: { baseLabel: '黃底（暖）', valueLabel: '明亮 / 淺' },
    blurb: '明亮、溫暖、清新有朝氣的清色。色彩鮮嫩通透，像春日花園與嫩芽。',
    attrs: [
      ['底色 Base', '黃底（暖色傾向）'],
      ['明度 Value', '高明度'],
      ['彩度 Chroma', '中～高彩度'],
      ['清濁 Tone', '清色（鮮明、不混濁）'],
      ['對比 Contrast', '中等'],
      ['印象關鍵字', '明亮・溫暖・清新・活潑・年輕'],
    ],
    representative: [
      { name: '鮮紅', hex: '#CE2E2C' },
      { name: '鮮橘', hex: '#EF7E2E' },
      { name: '金黃', hex: '#F4A93C' },
      { name: '鮮黃', hex: '#F4B83C' },
      { name: '珊瑚紅', hex: '#EF8478' },
      { name: '草綠', hex: '#3E9E47' },
      { name: '黃綠', hex: '#8DBE34' },
      { name: '亮藍', hex: '#2E7DC0' },
      { name: '土耳其綠', hex: '#3DA0A0' },
      { name: '暖粉', hex: '#F4B2B8' },
    ],
    full: [
      '#CE2E2C', '#EF7E2E', '#3E9E47', '#3B4C84',
      '#DA3C20', '#F4A93C', '#8DBE34', '#C3C5C1',
      '#EF8478', '#F3A984', '#A6C53A', '#CB8A4E',
      '#F4B2B8', '#F4B83C', '#2E7DC0', '#9A3B2A',
      '#F2B493', '#F6CF72', '#5FAACB', '#A8492F',
      '#9C3F7E', '#F2C36A', '#3DA0A0', '#F2EDDC',
    ],
  },
  {
    key: 'summer',
    name: '夏 Summer',
    emoji: '🌊',
    accent: '#8C9FC7',
    quadrant: { baseLabel: '藍底（冷）', valueLabel: '明亮 / 淺' },
    blurb: '柔和、優雅、清涼帶灰的濁色。色彩粉嫩朦朧，像薰衣草與晨霧水彩。',
    attrs: [
      ['底色 Base', '藍底（冷色傾向）'],
      ['明度 Value', '高明度'],
      ['彩度 Chroma', '低彩度'],
      ['清濁 Tone', '濁色（帶灰、柔和）'],
      ['對比 Contrast', '低對比'],
      ['印象關鍵字', '柔和・優雅・清涼・粉嫩'],
    ],
    representative: [
      { name: '玫瑰粉', hex: '#D05C82' },
      { name: '桃粉', hex: '#E589B5' },
      { name: '嫩粉', hex: '#F2BBD0' },
      { name: '薰衣草紫', hex: '#9E84C0' },
      { name: '藕紫', hex: '#8E6E86' },
      { name: '灰藍', hex: '#7E95B8' },
      { name: '粉藍', hex: '#9DBBD6' },
      { name: '霧綠', hex: '#9FC7A8' },
      { name: '檸檬黃', hex: '#ECE07A' },
      { name: '紫丁香', hex: '#C98EC4' },
    ],
    full: [
      '#D05C82', '#C16C76', '#7E95B8', '#5C3F7E',
      '#D76C97', '#E6A79E', '#9DBBD6', '#927E8E',
      '#E589B5', '#ECE07A', '#A9C7E2', '#9E8E9C',
      '#F2BBD0', '#3C7B66', '#B0468E', '#8E6E5C',
      '#C98EC4', '#9FC7A8', '#9E84C0', '#9E6E54',
      '#B255A0', '#7E9C6E', '#8E6E86', '#F2EDE6',
    ],
  },
  {
    key: 'autumn',
    name: '秋 Autumn',
    emoji: '🍂',
    accent: '#B5762E',
    quadrant: { baseLabel: '黃底（暖）', valueLabel: '深沉 / 濃' },
    blurb: '沉穩、濃郁、成熟的大地色。色彩厚實帶黃，像楓葉、香料與秋收。',
    attrs: [
      ['底色 Base', '黃底（暖色傾向）'],
      ['明度 Value', '低明度'],
      ['彩度 Chroma', '低～中彩度'],
      ['清濁 Tone', '濁色（沉穩、濃郁）'],
      ['對比 Contrast', '中等'],
      ['印象關鍵字', '沉穩・濃郁・大地・成熟'],
    ],
    representative: [
      { name: '番茄紅', hex: '#D45A52' },
      { name: '酒紅', hex: '#9C3B3A' },
      { name: '鏽橘', hex: '#D9703E' },
      { name: '芥末黃', hex: '#EFC23E' },
      { name: '卡其', hex: '#CBA968' },
      { name: '橄欖綠', hex: '#8A7233' },
      { name: '苔綠', hex: '#8FA23C' },
      { name: '駝色', hex: '#C2A88E' },
      { name: '銅棕', hex: '#A56A42' },
      { name: '磚棕', hex: '#8E5E3E' },
    ],
    full: [
      '#D45A52', '#EFC23E', '#7D7A3A', '#3C4A50',
      '#9C3B3A', '#E3A94E', '#DCE0A6', '#C2A88E',
      '#D9703E', '#CBA968', '#6E8894', '#8E5E3E',
      '#D27A45', '#8A7233', '#6FA8CE', '#A56A42',
      '#E07868', '#8FA23C', '#A9D6DE', '#B5723A',
      '#EFC2BC', '#8F9A45', '#7A2E96', '#F2EDE2',
    ],
  },
  {
    key: 'winter',
    name: '冬 Winter',
    emoji: '❄️',
    accent: '#4E3E8A',
    quadrant: { baseLabel: '藍底（冷）', valueLabel: '深沉 / 濃' },
    blurb: '鮮明、強烈、俐落的高對比色。色彩純粹銳利，像雪夜、寶石與都會夜景。',
    attrs: [
      ['底色 Base', '藍底（冷色傾向）'],
      ['明度 Value', '高彩度為主、明暗對比大'],
      ['彩度 Chroma', '高彩度'],
      ['清濁 Tone', '清色（純粹、銳利）'],
      ['對比 Contrast', '高對比'],
      ['印象關鍵字', '鮮明・強烈・俐落・都會'],
    ],
    representative: [
      { name: '酒紅', hex: '#8E2E48' },
      { name: '正紅', hex: '#E0342E' },
      { name: '洋紅', hex: '#C8246B' },
      { name: '桃紅', hex: '#E85F8E' },
      { name: '檸檬黃', hex: '#F2E72E' },
      { name: '松綠', hex: '#1F5E5E' },
      { name: '翡翠綠', hex: '#2BA08E' },
      { name: '寶藍', hex: '#4E6ECE' },
      { name: '紫羅蘭', hex: '#9C52C8' },
      { name: '葡萄紫', hex: '#5E2150' },
      { name: '純白', hex: '#F2F2F2' },
      { name: '黑', hex: '#1A1820' },
    ],
    full: [
      '#8E2E48', '#F2E72E', '#6E5EA8', '#4E3E66',
      '#E0342E', '#F2EAB0', '#4E6ECE', '#6E5E5C',
      '#C8246B', '#EBD6C6', '#F2F2F2', '#D8C2C8',
      '#F0A8C2', '#1F5E5E', '#9C52C8', '#9C3A2E',
      '#E85F8E', '#2BA08E', '#5E2150', '#1A1820',
      '#F2C8D8', '#DDE2D6', '#E6C8E0', '#F2ECEC',
    ],
  },
];
window.SEASONS = SEASONS;
```

- [ ] **Step 2: 驗證 JS 語法**

Run: `node --check src/js/seasons-data.js`
Expected: 無輸出、結束碼 0（語法正確）

- [ ] **Step 3: Commit**

```bash
git add src/js/seasons-data.js
git commit -m "feat: add four-season color data (attributes + curated + full 24 swatches)"
```

---

## Task 2: 建立頁面殼 `seasons.html`

**Files:**
- Create: `src/seasons.html`

- [ ] **Step 1: 寫入 HTML**

```html
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>四季色彩 | JPCA Practice</title>
  <link rel="stylesheet" href="./css/style.css" />
  <link rel="stylesheet" href="./css/seasons.css" />
</head>
<body>
  <header class="seasons-header">
    <h1>四季色彩 パーソナルカラー</h1>
    <a href="./index.html" class="back-link">← 回到首頁</a>
  </header>

  <main class="seasons-main">
    <section class="seasons-intro">
      <p class="section-desc">個人色彩四季理論依「底色（黃底/藍底）」與「明度（明亮/深沉）」把人分為春・夏・秋・冬四型。下方矩陣為四季定位，點季別可跳至該季說明。色票取自 JPCA 參考色卡。</p>
      <div id="quadrant-matrix" class="quadrant-matrix"></div>
    </section>

    <div id="seasons-root" class="seasons-root"></div>
  </main>

  <script src="./js/seasons-data.js"></script>
  <script src="./js/seasons.js"></script>
</body>
</html>
```

- [ ] **Step 2: Commit**

```bash
git add src/seasons.html
git commit -m "feat: add seasons page shell (header + matrix/root containers)"
```

---

## Task 3: 建立渲染與互動 `seasons.js`

**Files:**
- Create: `src/js/seasons.js`

- [ ] **Step 1: 寫入渲染腳本**

```js
(function () {
  const seasons = window.SEASONS;
  const root = document.getElementById('seasons-root');
  const matrixEl = document.getElementById('quadrant-matrix');
  if (!seasons || !root || !matrixEl) return;

  const byKey = {};
  seasons.forEach((s) => { byKey[s.key] = s; });

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // --- 四季定位矩陣 ---
  function matrixCell(key) {
    const s = byKey[key];
    if (!s) return '';
    return (
      `<a class="q-cell" href="#season-${s.key}" style="--accent:${s.accent}">` +
      `<span class="q-name">${esc(s.emoji)} ${esc(s.name)}</span>` +
      `<span class="q-kw">${esc(s.attrs[5][1])}</span>` +
      `</a>`
    );
  }
  matrixEl.innerHTML =
    '<div class="q-corner"></div>' +
    '<div class="q-head">黃底（暖）</div>' +
    '<div class="q-head">藍底（冷）</div>' +
    '<div class="q-rowlabel">明亮 / 淺</div>' +
    matrixCell('spring') + matrixCell('summer') +
    '<div class="q-rowlabel">深沉 / 濃</div>' +
    matrixCell('autumn') + matrixCell('winter');

  // --- 各季區塊 ---
  function swatchCard(c) {
    return (
      `<div class="swatch" data-hex="${esc(c.hex)}" tabindex="0" role="button" ` +
      `title="點擊複製 ${esc(c.hex)}">` +
      `<div class="chip" style="background:${esc(c.hex)}"></div>` +
      `<div class="sw-meta"><b>${esc(c.name)}</b><span>${esc(c.hex)}</span></div>` +
      `</div>`
    );
  }
  function fullCell(hex) {
    return (
      `<div class="full-cell" data-hex="${esc(hex)}" tabindex="0" role="button" ` +
      `style="background:${esc(hex)}" title="點擊複製 ${esc(hex)}"></div>`
    );
  }
  function attrRows(attrs) {
    return attrs.map(([k, v]) =>
      `<div class="attr-row"><span class="attr-k">${esc(k)}</span>` +
      `<span class="attr-v">${esc(v)}</span></div>`).join('');
  }
  function sectionHTML(s) {
    return (
      `<section class="season-section" id="season-${s.key}" style="--accent:${s.accent}">` +
      `<h2><span class="season-emoji">${esc(s.emoji)}</span>${esc(s.name)}</h2>` +
      `<p class="season-blurb">${esc(s.blurb)}</p>` +
      `<div class="season-body">` +
      `<div class="attr-card">${attrRows(s.attrs)}</div>` +
      `<div class="rep-block"><h3>精選代表色</h3>` +
      `<div class="swatch-row">${s.representative.map(swatchCard).join('')}</div>` +
      `</div></div>` +
      `<button class="full-toggle" type="button" aria-expanded="false">▸ 展開完整 24 色票</button>` +
      `<div class="full-grid hidden">${s.full.map(fullCell).join('')}</div>` +
      `</section>`
    );
  }
  root.innerHTML = seasons.map(sectionHTML).join('');

  // --- 展開 / 收合 ---
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('.full-toggle');
    if (!btn) return;
    const grid = btn.nextElementSibling;
    const open = grid.classList.toggle('hidden') === false;
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? '▾ 收合完整色票' : '▸ 展開完整 24 色票';
  });

  // --- 點擊複製 HEX ---
  let toast;
  function showToast(msg) {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'copy-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove('show'), 1200);
  }
  function copyHex(el) {
    const hex = el.getAttribute('data-hex');
    if (!hex) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(hex).then(
        () => showToast('已複製 ' + hex),
        () => {}
      );
    }
  }
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-hex]');
    if (el) copyHex(el);
  });
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest('[data-hex]');
    if (el) { e.preventDefault(); copyHex(el); }
  });
})();
```

- [ ] **Step 2: 驗證 JS 語法**

Run: `node --check src/js/seasons.js`
Expected: 無輸出、結束碼 0

- [ ] **Step 3: Commit**

```bash
git add src/js/seasons.js
git commit -m "feat: render seasons matrix/sections with expand + copy-hex"
```

---

## Task 4: 建立樣式 `seasons.css`

**Files:**
- Create: `src/css/seasons.css`

- [ ] **Step 1: 寫入樣式**

```css
.seasons-header {
  padding: 24px 20px 16px;
  text-align: center;
}
.seasons-header h1 { margin: 0 0 8px; font-size: 1.6rem; }
.seasons-header .back-link { font-size: 0.9rem; text-decoration: none; color: #666; }

.seasons-main { max-width: 980px; margin: 0 auto; padding: 0 16px 48px; }
.seasons-intro .section-desc { color: #555; line-height: 1.7; margin: 0 0 16px; }

/* --- 四季定位矩陣 --- */
.quadrant-matrix {
  display: grid;
  grid-template-columns: 84px 1fr 1fr;
  gap: 8px;
  margin: 0 auto 36px;
  max-width: 620px;
}
.q-corner { background: transparent; }
.q-head, .q-rowlabel {
  display: flex; align-items: center; justify-content: center;
  font-weight: 700; color: #555; font-size: 0.85rem;
  background: #f1f1f1; border-radius: 8px; padding: 8px; text-align: center;
}
.q-cell {
  border-radius: 10px; padding: 14px; min-height: 72px;
  display: flex; flex-direction: column; gap: 6px; justify-content: center;
  text-decoration: none; color: #fff;
  background: var(--accent); box-shadow: 0 2px 6px rgba(0,0,0,.15);
  transition: transform .12s ease;
}
.q-cell:hover { transform: translateY(-2px); }
.q-name { font-size: 1.05rem; font-weight: 700; }
.q-kw { font-size: 0.78rem; opacity: 0.92; line-height: 1.4; }

/* --- 各季區塊 --- */
.season-section {
  border-top: 4px solid var(--accent);
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 1px 6px rgba(0,0,0,.08);
  padding: 20px 22px;
  margin-bottom: 28px;
}
.season-section h2 { margin: 0 0 6px; font-size: 1.4rem; display: flex; align-items: center; gap: 8px; }
.season-emoji { font-size: 1.3rem; }
.season-blurb { color: #555; line-height: 1.7; margin: 0 0 16px; }

.season-body { display: flex; flex-wrap: wrap; gap: 20px; }
.attr-card {
  flex: 1 1 260px;
  background: #fafafa; border-left: 4px solid var(--accent);
  border-radius: 8px; padding: 12px 14px; align-self: flex-start;
}
.attr-row { display: flex; gap: 10px; padding: 5px 0; border-bottom: 1px dashed #e6e6e6; font-size: 0.9rem; }
.attr-row:last-child { border-bottom: none; }
.attr-k { width: 96px; flex-shrink: 0; color: #888; }
.attr-v { color: #333; }

.rep-block { flex: 2 1 380px; }
.rep-block h3 { margin: 0 0 10px; font-size: 1.05rem; color: #444; }
.swatch-row { display: flex; flex-wrap: wrap; gap: 8px; }
.swatch {
  width: 88px; border-radius: 8px; overflow: hidden; cursor: pointer;
  box-shadow: 0 1px 3px rgba(0,0,0,.18); background: #fff;
}
.swatch:focus { outline: 2px solid var(--accent); outline-offset: 2px; }
.swatch .chip { height: 48px; }
.swatch .sw-meta { padding: 5px 7px; line-height: 1.3; }
.swatch .sw-meta b { display: block; font-size: 0.8rem; color: #333; }
.swatch .sw-meta span { font-size: 0.7rem; color: #999; }

/* --- 完整 24 色票 --- */
.full-toggle {
  margin-top: 16px; background: none; border: 1px solid #ddd; border-radius: 20px;
  padding: 6px 16px; font-size: 0.85rem; color: #555; cursor: pointer;
}
.full-toggle:hover { background: #f3f3f3; }
.full-grid {
  display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; margin-top: 12px;
}
.full-grid.hidden { display: none; }
.full-cell {
  aspect-ratio: 1.6 / 1; border-radius: 5px; cursor: pointer;
  box-shadow: 0 1px 2px rgba(0,0,0,.15);
}
.full-cell:focus { outline: 2px solid #333; outline-offset: 1px; }

/* --- 複製提示 --- */
.copy-toast {
  position: fixed; left: 50%; bottom: 32px; transform: translateX(-50%) translateY(8px);
  background: rgba(30,30,30,.92); color: #fff; padding: 8px 18px; border-radius: 20px;
  font-size: 0.85rem; opacity: 0; pointer-events: none; transition: opacity .2s, transform .2s; z-index: 50;
}
.copy-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

@media (max-width: 560px) {
  .quadrant-matrix { grid-template-columns: 56px 1fr 1fr; }
  .full-grid { grid-template-columns: repeat(4, 1fr); }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/css/seasons.css
git commit -m "feat: style seasons page (matrix, sections, swatches, toast, RWD)"
```

---

## Task 5: 首頁加入入口卡片

**Files:**
- Modify: `src/index.html`（學習群組 `<nav class="topic-nav">` 內，緊接在 PCCS 標示法卡片之後）

- [ ] **Step 1: 在 `pccs-notation.html` 卡片之後插入新卡片**

找到這段（`src/index.html` 第 35–38 行附近）：

```html
        <a href="./pccs-notation.html" class="topic-card">
          <span class="card-icon">表</span>
          <span class="card-body"><h2>PCCS 標示法</h2><p>PCCS 三屬性表記（色相番号:記号 − 明度 − 彩度s）・三要素拆解・色卡對照</p></span>
        </a>
```

在它的結尾 `</a>` 之後、`</nav>` 之前，加入：

```html
        <a href="./seasons.html" class="topic-card">
          <span class="card-icon">季</span>
          <span class="card-body"><h2>四季色彩</h2><p>春夏秋冬四型的色彩屬性（黃底/藍底・明度・彩度・清濁・印象）＋四季代表色色卡表</p></span>
        </a>
```

- [ ] **Step 2: Commit**

```bash
git add src/index.html
git commit -m "feat: add four-season color page card to home learning group"
```

---

## Task 6: 整合驗證（瀏覽器目視）

**Files:** 無（僅驗證）

- [ ] **Step 1: 啟動本機伺服器**

Run: `npm run dev`（即 `npx serve src`）
Expected: 顯示本機網址（如 http://localhost:3000）

- [ ] **Step 2: 開啟首頁，確認入口卡片**

開 `http://localhost:<port>/index.html`
Expected: 學習群組出現「季 四季色彩」卡片，點擊可進入 `seasons.html`。

- [ ] **Step 3: 檢查 `seasons.html` 內容**

開 `seasons.html`，逐項確認：
- 定位矩陣：四格（春暖×明亮、夏冷×明亮、秋暖×深沉、冬冷×深沉），各有季名與關鍵字；點任一格捲動到對應季區塊。
- 四個季區塊依春→夏→秋→冬出現，各有屬性卡（六欄）與精選代表色（春夏秋各 10、冬 12 張色卡，含色名＋HEX）。
- 點「▸ 展開完整 24 色票」→ 顯示 6×4 共 24 色塊；按鈕文字變「▾ 收合完整色票」；再點收合。
- 點任一色卡或完整色塊 → 底部出現「已複製 #XXXXXX」提示（需 https 或 localhost 才有 clipboard 權限；失敗時不應報錯）。

- [ ] **Step 4: 主控台無錯誤**

開 DevTools Console，重新整理頁面。
Expected: 無 JS 例外（紅字）。

- [ ] **Step 5: 視窗縮窄檢查 RWD**

把視窗縮到 < 560px。
Expected: 矩陣與色卡自動換行不破版；完整色票格變 4 欄。

---

## Self-Review 紀錄

- **Spec 覆蓋**：頁面結構（矩陣＋四季區塊＋屬性六欄＋精選＋可展開24色）→ Task 2/3/4；色彩 HEX（取自四圖）→ Task 1；點擊複製 → Task 3/4；首頁卡片 → Task 5；CSS HEX 不引用 ref → Task 1 註解＋全程用 HEX。皆有對應。
- **Placeholder 掃描**：四季 `representative` 與 `full` 皆為實際 HEX，無 TBD/省略。
- **型別一致**：資料欄位 `key/name/emoji/accent/quadrant/blurb/attrs/representative{name,hex}/full[]` 在 `seasons.js` 中使用一致；`attrs[5][1]` 取印象關鍵字（第 6 欄值）與矩陣關鍵字一致。
