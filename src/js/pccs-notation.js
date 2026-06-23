// PCCS 標示法（三屬性表記）參考頁 — DOM 渲染；資料來自 pccs-data.js、munsell-data.js
(function () {
  "use strict";

  if (typeof PCCS_HUES === "undefined" || typeof PCCS_GRAYS === "undefined" ||
      typeof MUNSELL_REF === "undefined" ||
      typeof getColor === "undefined" || typeof getNeutralColor === "undefined") {
    document.body.insertAdjacentHTML(
      "afterbegin",
      '<p style="color:#c00;padding:1rem;">資料載入失敗：請確認 pccs-data.js 與 munsell-data.js 已正確載入。</p>'
    );
    return;
  }

  function el(cls) { var d = document.createElement("div"); d.className = cls; return d; }
  function pick(list, fn) { return list.filter(fn)[0]; }
  function colorOfEntry(e) {
    return e.tone === null ? getNeutralColor(e.neutralValue) : getColor(e.tone, e.hue);
  }

  // ---- SVG 工具（0° = 正上方，順時針；與 PCCS 頁色相環同方向） ----
  var SVGNS = "http://www.w3.org/2000/svg";
  function polar(r, deg) { var a = (deg - 90) * Math.PI / 180; return { x: r * Math.cos(a), y: r * Math.sin(a) }; }
  function textColorFor(hex) {
    var c = hexToRgb(hex);
    return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) > 150 ? "#1a1a1a" : "#ffffff";
  }
  function svgEl(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) { if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]); }
    return e;
  }

  // ---- 區塊 2 ①：24 色相環（番号在環上、記号在環外） ----
  function renderHueWheel() {
    var svg = document.getElementById("pn-hue-wheel");
    if (!svg) return;
    var R_OUT = 150, R_IN = 92, R_NUM = 121, R_SYM = 163;
    PCCS_HUES.forEach(function (hue) {
      // 色相 n 中心角 = (n - 8) × 15°（8:Y 在正上方，順時針遞增），每格 15°
      var c = (hue.num - 8) * 15, a0 = c - 7.5, a1 = c + 7.5;
      var p1 = polar(R_OUT, a0), p2 = polar(R_OUT, a1), p3 = polar(R_IN, a1), p4 = polar(R_IN, a0);
      svg.appendChild(svgEl("path", {
        d: "M " + p1.x + " " + p1.y +
           " A " + R_OUT + " " + R_OUT + " 0 0 1 " + p2.x + " " + p2.y +
           " L " + p3.x + " " + p3.y +
           " A " + R_IN + " " + R_IN + " 0 0 0 " + p4.x + " " + p4.y + " Z",
        fill: hue.vivid, class: "pn-wheel-seg"
      }));

      var np = polar(R_NUM, c);
      var num = svgEl("text", { x: np.x, y: np.y, class: "pn-wheel-num", fill: textColorFor(hue.vivid) });
      num.textContent = hue.num;
      svg.appendChild(num);

      var sp = polar(R_SYM, c);
      var sym = svgEl("text", { x: sp.x, y: sp.y, class: "pn-wheel-symbol" });
      sym.textContent = hue.symbol.split(":")[1]; // 取記号字母（如 2:R → R）
      svg.appendChild(sym);
    });
  }

  // ---- 區塊 2 ①：24 色相番号 ＆ 記号 ----
  function renderHueGrid() {
    var box = document.getElementById("hue-grid");
    PCCS_HUES.forEach(function (h) {
      var cell = el("hue-cell");
      var sw = el("hue-swatch");
      sw.style.backgroundColor = h.vivid;
      cell.appendChild(sw);
      var txt = el("hue-text");
      txt.innerHTML = '<b class="hue-symbol">' + h.symbol + "</b>" +
        '<span class="hue-name">' + h.jpName + "</span>";
      cell.appendChild(txt);
      box.appendChild(cell);
    });
  }

  // ---- 區塊 2 ②：明度階（無彩色 9.5 → 1.5） ----
  function renderValueScale() {
    var box = document.getElementById("value-scale");
    box.appendChild(scaleEnd("明"));
    PCCS_GRAYS.forEach(function (g) {
      var chip = el("scale-chip");
      var sw = el("scale-swatch");
      sw.style.backgroundColor = g.hex;
      chip.appendChild(sw);
      var lbl = el("scale-label");
      lbl.textContent = g.value.toFixed(1);
      chip.appendChild(lbl);
      box.appendChild(chip);
    });
    box.appendChild(scaleEnd("暗"));
  }

  // ---- 區塊 2 ③：彩度階（青 16:gB／明度 4.0；9s → 5s → 2s） ----
  function renderChromaScale() {
    var box = document.getElementById("chroma-scale");
    box.appendChild(scaleEnd("高"));
    MUNSELL_REF.filter(function (e) { return e.group === "chroma" && e.category === "青"; })
      .forEach(function (e) {
        var chip = el("scale-chip");
        var sw = el("scale-swatch");
        sw.style.backgroundColor = colorOfEntry(e);
        chip.appendChild(sw);
        var lbl = el("scale-label");
        lbl.textContent = e.pccsTriple.split("-").pop(); // 取彩度段，如 "9s"
        chip.appendChild(lbl);
        box.appendChild(chip);
      });
    box.appendChild(scaleEnd("低"));
  }

  function scaleEnd(text) {
    var e = el("scale-end");
    e.textContent = text;
    return e;
  }

  // ---- 區塊 4：色卡對照（三屬性為主） ----
  // 單一色卡：色塊 + 三屬性表記（粗體）+ 色調記号 + Munsell
  function makeItem(e) {
    var item = el("ref-item");
    var sw = el("ref-swatch");
    sw.style.backgroundColor = colorOfEntry(e);
    item.appendChild(sw);
    var txt = el("ref-text");
    txt.innerHTML =
      '<span class="ref-triple">' + e.pccsTriple + "</span>" +
      '<span class="ref-pccs">' + e.pccs + "</span>" +
      '<span class="ref-munsell">' + e.munsell + "</span>";
    item.appendChild(txt);
    return item;
  }

  // 色相：6 類別 ×（類別 | 黃み寄り | 青み寄り）
  function renderHueTable() {
    var box = document.getElementById("ref-hue");
    box.className = "ref-lean-table panel";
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

  // 明度：黃 5Y 系 | 青紫 PB 系，由亮到暗
  function renderValueTable() {
    var box = document.getElementById("ref-value");
    box.className = "ref-col-table panel";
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

  // 無彩色：2×2
  function renderNeutral() {
    var box = document.getElementById("ref-neutral");
    box.className = "ref-grid panel";
    MUNSELL_REF.filter(function (e) { return e.group === "value" && e.tone === null; })
      .forEach(function (e) { box.appendChild(makeItem(e)); });
  }

  // 彩度：4 個色相區塊（2×2），每塊縱向 3 階由高到低
  function renderChromaBlocks() {
    var box = document.getElementById("ref-chroma");
    box.className = "ref-chroma-blocks panel";
    ["赤", "黃綠", "青", "紫"].forEach(function (cat) {
      var items = MUNSELL_REF.filter(function (e) { return e.group === "chroma" && e.category === cat; });
      var block = el("ref-chroma-block");
      var head = el("ref-chroma-head");
      head.textContent = cat + "（" + items[0].pccsTriple.split("-")[0] + " 系）";
      block.appendChild(head);
      items.forEach(function (e) { block.appendChild(makeItem(e)); });
      box.appendChild(block);
    });
  }

  renderHueWheel();
  renderHueGrid();
  renderValueScale();
  renderChromaScale();
  renderHueTable();
  renderValueTable();
  renderNeutral();
  renderChromaBlocks();
})();
