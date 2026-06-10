// 基本配色法頁面 — DOM 渲染，內容來自 haishoku-data.js
(function () {
  "use strict";

  // 防禦：資料載入檢查
  if (typeof HAISHOKU_CATEGORIES === "undefined" || typeof HAISHOKU_OVERVIEW === "undefined" ||
      typeof HAISHOKU_GROUPS === "undefined" ||
      typeof getSchemeColor === "undefined" || typeof hexToRgb === "undefined") {
    document.body.insertAdjacentHTML(
      "afterbegin",
      '<p style="color:#c00;padding:1rem;">資料載入失敗：請確認 pccs-data.js 與 haishoku-data.js 已正確載入。</p>'
    );
    return;
  }

  // ---- 色卡渲染 ----

  // 單一色塊（記號不放在色塊上，改於色塊下方註記）
  function renderSwatch(notation, flexGrow) {
    var hex = getSchemeColor(notation);
    var swatch = document.createElement("div");
    swatch.className = "scheme-swatch";
    swatch.style.backgroundColor = hex;
    swatch.style.flexGrow = flexGrow;
    return swatch;
  }

  // 重點色小方形（疊在基調色塊內，呈現「大面積中的小面積點綴」）
  function renderAccentMark(notation) {
    var hex = getSchemeColor(notation);
    var mark = document.createElement("div");
    mark.className = "accent-mark";
    mark.style.backgroundColor = hex;
    return mark;
  }

  // 色塊下方的註記格（flex 比例與色塊列對齊）
  function makeNoteCell(flexGrow) {
    var label = document.createElement("div");
    label.className = "scheme-note";
    label.style.flexGrow = flexGrow;
    return label;
  }

  // 純記號註記（等寬／分離配色用）
  function renderNoteLabel(text, flexGrow) {
    var label = makeNoteCell(flexGrow);
    label.textContent = text;
    return label;
  }

  // 角色＋記號（重點配色用，標出基調／配合／重點）
  function renderRolePart(role, notation) {
    var part = document.createElement("span");
    part.className = "scheme-note-part";
    var roleEl = document.createElement("span");
    roleEl.className = "scheme-note-role";
    roleEl.textContent = role;
    part.appendChild(roleEl);
    part.appendChild(document.createTextNode(notation));
    return part;
  }

  // 一個範例（色卡列）
  // layout：
  //   equal      → 等寬色塊
  //   accent     → 基調色（大，內疊重點色小方形）＋配合色；資料順序為 [基調, 配合, 重點]
  //   separation → 主色4:分離1:主色4
  function renderExample(example, layout) {
    var wrap = document.createElement("div");
    wrap.className = "scheme-example";

    var row = document.createElement("div");
    row.className = "scheme-swatch-row layout-" + layout;

    var noteRow = document.createElement("div");
    noteRow.className = "scheme-note-row layout-" + layout;

    if (layout === "accent") {
      // [基調, 配合, 重點]：基調最寬、配合次之，重點色作小方形疊在基調色塊內
      var base = renderSwatch(example.colors[0], 5);
      base.classList.add("accent-base");
      base.appendChild(renderAccentMark(example.colors[2]));
      row.appendChild(base);
      row.appendChild(renderSwatch(example.colors[1], 3));
      // 基調欄左標基調色、右標重點色（重點色註記對齊疊於基調右側的小方形，不與基調合併）
      var baseNote = makeNoteCell(5);
      baseNote.classList.add("accent-note");
      baseNote.appendChild(renderRolePart("基調 ", example.colors[0]));
      var accentPart = renderRolePart("重點 ", example.colors[2]);
      accentPart.classList.add("accent-mark-note");
      baseNote.appendChild(accentPart);
      noteRow.appendChild(baseNote);
      var assortNote = makeNoteCell(3);
      assortNote.appendChild(renderRolePart("配合 ", example.colors[1]));
      noteRow.appendChild(assortNote);
    } else {
      // equal：全部等寬；separation：主色4:分離1:主色4
      var flexRatios = (layout === "separation") ? [4, 1, 4] : null;
      example.colors.forEach(function (notation, i) {
        var grow = flexRatios ? flexRatios[i] : 1;
        row.appendChild(renderSwatch(notation, grow));
        noteRow.appendChild(renderNoteLabel(notation, grow));
      });
    }

    wrap.appendChild(row);
    wrap.appendChild(noteRow);
    // 顏色名稱不顯示；PCCS 記號於色塊下方註記，角色與配色性質由版面比例與區塊標題傳達
    return wrap;
  }

  // ---- 類別區塊渲染（大類別下的單一配色法類別） ----

  function renderCategory(category) {
    var section = document.createElement("section");
    section.className = "haishoku-section";
    section.id = category.id;

    var h3 = document.createElement("h3");
    h3.className = "category-title";
    h3.textContent = category.title;
    section.appendChild(h3);

    var desc = document.createElement("p");
    desc.className = "section-desc";
    desc.textContent = category.description;
    section.appendChild(desc);

    category.schemes.forEach(function (scheme) {
      var schemeEl = document.createElement("div");
      schemeEl.className = "scheme";

      var h4 = document.createElement("h4");
      h4.className = "scheme-title";
      h4.textContent = scheme.title;        // 主標：中文
      schemeEl.appendChild(h4);

      // 副標：日 · 英（灰色小字）；日文僅在與中文不同時提供，故可能只有英文
      var sub = [scheme.titleJp, scheme.titleEn].filter(Boolean).join(" · ");
      if (sub) {
        var subEl = document.createElement("p");
        subEl.className = "scheme-subtitle";
        subEl.textContent = sub;
        schemeEl.appendChild(subEl);
      }

      if (scheme.description) {
        var schemeDesc = document.createElement("p");
        schemeDesc.className = "scheme-desc";
        schemeDesc.textContent = scheme.description;
        schemeEl.appendChild(schemeDesc);
      }

      var examplesWrap = document.createElement("div");
      examplesWrap.className = "scheme-examples";
      scheme.examples.forEach(function (example) {
        examplesWrap.appendChild(renderExample(example, category.layout));
      });
      schemeEl.appendChild(examplesWrap);

      section.appendChild(schemeEl);
    });

    return section;
  }

  // ---- 大類別渲染（基本配色法／基本配色技法） ----

  function categoryById(id) {
    var found = HAISHOKU_CATEGORIES.filter(function (c) { return c.id === id; });
    return found.length ? found[0] : null;
  }

  function renderGroup(group, index) {
    var groupEl = document.createElement("section");
    groupEl.className = "haishoku-group";
    groupEl.id = group.id;

    var h2 = document.createElement("h2");
    h2.className = "group-title";
    h2.textContent = (index + 1) + ". " + group.title;
    groupEl.appendChild(h2);

    var desc = document.createElement("p");
    desc.className = "group-desc";
    desc.textContent = group.description;
    groupEl.appendChild(desc);

    group.categoryIds.forEach(function (cid) {
      var category = categoryById(cid);
      if (category) groupEl.appendChild(renderCategory(category));
    });

    return groupEl;
  }

  // ---- 初始化 ----

  document.getElementById("haishoku-overview").textContent = HAISHOKU_OVERVIEW;

  var container = document.getElementById("haishoku-sections");
  HAISHOKU_GROUPS.forEach(function (group, index) {
    container.appendChild(renderGroup(group, index));
  });
})();
