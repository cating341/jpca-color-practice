// Munsell 參考頁 — DOM 渲染（色相環 SVG + 對照表）；資料來自 munsell-data.js、pccs-data.js
(function () {
  "use strict";

  if (typeof MUNSELL_HUE_WHEEL === "undefined" || typeof MUNSELL_REF === "undefined" ||
      typeof getColor === "undefined" || typeof getNeutralColor === "undefined") {
    document.body.insertAdjacentHTML(
      "afterbegin",
      '<p style="color:#c00;padding:1rem;">資料載入失敗：請確認 pccs-data.js 與 munsell-data.js 已正確載入。</p>'
    );
    return;
  }

  var SVGNS = "http://www.w3.org/2000/svg";

  // ---- 區塊 2：10 主要色相環 ----
  function renderWheel() {
    var svg = document.getElementById("munsell-wheel");
    var R = 120;        // 色點環半徑
    var dotR = 26;      // 色點半徑
    var labelR = 158;   // munsell 標籤半徑
    MUNSELL_HUE_WHEEL.forEach(function (h, i) {
      var angle = (-90 + i * 36) * Math.PI / 180; // 從正上方順時針
      var x = R * Math.cos(angle);
      var y = R * Math.sin(angle);

      var circle = document.createElementNS(SVGNS, "circle");
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
      circle.setAttribute("r", dotR);
      circle.setAttribute("fill", getColor(h.tone, h.hue));
      circle.setAttribute("stroke", "#fff");
      circle.setAttribute("stroke-width", "2");
      svg.appendChild(circle);

      var code = document.createElementNS(SVGNS, "text");
      code.setAttribute("x", x);
      code.setAttribute("y", y);
      code.setAttribute("class", "wheel-dot-label");
      code.textContent = h.code;
      svg.appendChild(code);

      var lx = labelR * Math.cos(angle);
      var ly = labelR * Math.sin(angle);
      var ml = document.createElementNS(SVGNS, "text");
      ml.setAttribute("x", lx);
      ml.setAttribute("y", ly);
      ml.setAttribute("class", "wheel-munsell-label");
      ml.textContent = h.munsell;
      svg.appendChild(ml);
    });
  }

  // ---- 區塊 2 附表：各主要色相純色（vivid）的最大彩度 ----
  function renderMaxChroma() {
    var box = document.getElementById("max-chroma-table");
    MUNSELL_HUE_WHEEL.forEach(function (h) {
      var chroma = parseMunsell(h.vivid).chroma;
      var cell = document.createElement("div");
      cell.className = "chroma-max-cell";

      var sw = document.createElement("span");
      sw.className = "chroma-max-swatch";
      sw.style.backgroundColor = getColor(h.tone, h.hue);
      cell.appendChild(sw);

      var txt = document.createElement("span");
      txt.className = "chroma-max-text";
      txt.innerHTML =
        '<b>' + h.code + "</b>（" + h.zh + "）" +
        '<span class="chroma-max-vivid">' + h.vivid + "</span>" +
        '<span class="chroma-max-c">最大彩度 ' + chroma + "</span>";
      cell.appendChild(txt);
      box.appendChild(cell);
    });
  }

  // ---- 區塊 4：對照表（版型依 ref/IMG_1378~1380 原照片） ----
  function colorOfEntry(e) {
    return e.tone === null ? getNeutralColor(e.neutralValue) : getColor(e.tone, e.hue);
  }

  // 單一色卡：色塊 + PCCS 記號 / Munsell 標記 / 三屬性
  function makeItem(e) {
    var item = document.createElement("div");
    item.className = "ref-item";

    var sw = document.createElement("div");
    sw.className = "ref-swatch";
    sw.style.backgroundColor = colorOfEntry(e);
    item.appendChild(sw);

    var txt = document.createElement("div");
    txt.className = "ref-text";
    txt.innerHTML =
      '<span class="ref-pccs">' + e.pccs + "</span>" +
      '<span class="ref-munsell">' + e.munsell + "</span>" +
      '<span class="ref-triple">(' + e.pccsTriple + ")</span>";
    item.appendChild(txt);
    return item;
  }

  function pick(list, fn) { return list.filter(fn)[0]; }
  function el(cls) { var d = document.createElement("div"); d.className = cls; return d; }

  // 色相：6 類別列 ×（類別 | 黃み寄り | 青み寄り）— 對照 IMG_1378
  function renderHueTable() {
    var box = document.getElementById("ref-hue");
    box.className = "ref-lean-table";
    var head = el("ref-lean-row ref-table-head");
    head.innerHTML = '<span class="ref-cat"></span>' +
      '<span class="ref-col-label">黃み寄り</span><span class="ref-col-label">青み寄り</span>';
    box.appendChild(head);

    ["赤", "黃", "綠", "青", "粉", "茶"].forEach(function (cat) {
      var rows = MUNSELL_REF.filter(function (e) { return e.group === "hue" && e.category === cat; });
      var row = el("ref-lean-row");
      var label = el("ref-cat");
      label.textContent = "【" + cat + "】";
      row.appendChild(label);
      row.appendChild(makeItem(pick(rows, function (e) { return e.lean === "yellow"; })));
      row.appendChild(makeItem(pick(rows, function (e) { return e.lean === "blue"; })));
      box.appendChild(row);
    });
  }

  // 明度：2 欄（黃 5Y 系 / 青紫 PB 系）× 4 列，由亮到暗 — 對照 IMG_1379 有彩色
  function renderValueTable() {
    var box = document.getElementById("ref-value");
    box.className = "ref-col-table";
    var head = el("ref-col-row ref-table-head");
    head.innerHTML = '<span class="ref-col-label">黃（5Y 系）</span>' +
      '<span class="ref-col-label">青紫（PB 系）</span>';
    box.appendChild(head);

    var ySeries = MUNSELL_REF.filter(function (e) { return e.group === "value" && e.hue === 8; });
    var pbSeries = MUNSELL_REF.filter(function (e) { return e.group === "value" && e.hue === 20; });
    for (var i = 0; i < ySeries.length; i++) {
      var row = el("ref-col-row");
      row.appendChild(makeItem(ySeries[i]));
      row.appendChild(makeItem(pbSeries[i]));
      box.appendChild(row);
    }
  }

  // 無彩色：2×2 — 對照 IMG_1379 無彩色
  function renderNeutral() {
    var box = document.getElementById("ref-neutral");
    box.className = "ref-grid";
    MUNSELL_REF.filter(function (e) { return e.group === "value" && e.tone === null; })
      .forEach(function (e) { box.appendChild(makeItem(e)); });
  }

  // 彩度：4 個色相區塊（2×2），每塊縱向 3 階由高到低 — 對照 IMG_1380
  function renderChromaBlocks() {
    var box = document.getElementById("ref-chroma");
    box.className = "ref-chroma-blocks";
    ["赤", "黃綠", "青", "紫"].forEach(function (cat) {
      var items = MUNSELL_REF.filter(function (e) { return e.group === "chroma" && e.category === cat; });
      var block = el("ref-chroma-block");
      var head = el("ref-chroma-head");
      var family = items[0].munsell.match(/^[0-9.]+[A-Z]+/)[0]; // 取 Munsell 色相，如 4R
      head.textContent = cat + "（" + family + " 系）";
      block.appendChild(head);
      items.forEach(function (e) { block.appendChild(makeItem(e)); });
      box.appendChild(block);
    });
  }

  renderWheel();
  renderMaxChroma();
  renderHueTable();
  renderValueTable();
  renderNeutral();
  renderChromaBlocks();
})();
