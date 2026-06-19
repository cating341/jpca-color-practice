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
  var selectedCode = null;

  // ---- 區塊 2：10 主要色相環（色點為實測色 + 1–10 刻度 + 可點擊展開） ----
  function renderWheel() {
    var svg = document.getElementById("munsell-wheel");
    var hasSamples = (typeof MUNSELL_HUE_SAMPLES !== "undefined");
    var canRamp = hasSamples && typeof munsellFamilyRamp === "function";
    var R = 110;        // 色點環半徑
    var dotR = 22;      // 色點半徑
    var labelR = 170;   // munsell 標籤半徑

    if (hasSamples) {
      var ring = document.createElementNS(SVGNS, "circle");
      ring.setAttribute("cx", 0);
      ring.setAttribute("cy", 0);
      ring.setAttribute("r", 150);
      ring.setAttribute("class", "wheel-ring");
      svg.appendChild(ring);
    }

    MUNSELL_HUE_WHEEL.forEach(function (h, i) {
      var angleDeg = -90 + i * 36; // 從正上方順時針
      var angle = angleDeg * Math.PI / 180;
      var x = R * Math.cos(angle);
      var y = R * Math.sin(angle);
      var dotColor = hasSamples ? MUNSELL_HUE_SAMPLES[h.code][1].hex : getColor(h.tone, h.hue);

      // 1–10 刻度：每族 10 條，n=5 對齊色點（該族色）、n=10 為族邊界（深粗線）
      if (hasSamples) {
        for (var n = 1; n <= 10; n++) {
          var tAng = (angleDeg + (n - 5) * 3.6) * Math.PI / 180;
          var boundary = (n === 10), rep = (n === 5);
          var r1 = boundary ? 138 : (rep ? 140 : 143);
          var r2 = 156;
          var tick = document.createElementNS(SVGNS, "line");
          tick.setAttribute("x1", r1 * Math.cos(tAng));
          tick.setAttribute("y1", r1 * Math.sin(tAng));
          tick.setAttribute("x2", r2 * Math.cos(tAng));
          tick.setAttribute("y2", r2 * Math.sin(tAng));
          tick.setAttribute("class",
            boundary ? "wheel-tick wheel-tick-boundary" : (rep ? "wheel-tick wheel-tick-rep" : "wheel-tick"));
          if (rep) tick.setAttribute("stroke", dotColor);
          svg.appendChild(tick);
        }
      }

      // 可點擊色點群組
      var g = document.createElementNS(SVGNS, "g");
      g.setAttribute("class", "wheel-dot");
      g.setAttribute("data-code", h.code);
      if (canRamp) {
        g.setAttribute("role", "button");
        g.setAttribute("tabindex", "0");
        g.setAttribute("aria-label", h.code + " " + h.zh + " 族，點擊展開 1–10 色尺");
      }

      var circle = document.createElementNS(SVGNS, "circle");
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
      circle.setAttribute("r", dotR);
      circle.setAttribute("fill", dotColor);
      circle.setAttribute("stroke", "#fff");
      circle.setAttribute("stroke-width", "2");
      g.appendChild(circle);

      var code = document.createElementNS(SVGNS, "text");
      code.setAttribute("x", x);
      code.setAttribute("y", y);
      code.setAttribute("class", "wheel-dot-label");
      code.textContent = h.code;
      g.appendChild(code);

      svg.appendChild(g);

      var ml = document.createElementNS(SVGNS, "text");
      ml.setAttribute("x", labelR * Math.cos(angle));
      ml.setAttribute("y", labelR * Math.sin(angle));
      ml.setAttribute("class", "wheel-munsell-label");
      ml.textContent = h.munsell;
      svg.appendChild(ml);
    });

    if (canRamp) {
      svg.addEventListener("click", function (e) {
        var g = e.target.closest(".wheel-dot");
        if (g) selectFamily(g.getAttribute("data-code"));
      });
      svg.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        var g = e.target.closest(".wheel-dot");
        if (g) { e.preventDefault(); selectFamily(g.getAttribute("data-code")); }
      });
      selectFamily("R"); // 預設展開 R 族
    }
  }

  // 點選某族：更新選取樣式並渲染色尺
  function selectFamily(code) {
    selectedCode = code;
    var svg = document.getElementById("munsell-wheel");
    var dots = svg.querySelectorAll(".wheel-dot");
    for (var i = 0; i < dots.length; i++) {
      if (dots[i].getAttribute("data-code") === code) dots[i].classList.add("is-selected");
      else dots[i].classList.remove("is-selected");
    }
    renderRamp(code);
  }

  // 渲染該族 1–10 連續色尺（樣式 2）
  function renderRamp(code) {
    var box = document.getElementById("hue-ramp");
    if (!box) return;
    var ramp = munsellFamilyRamp(code);
    if (!ramp) { box.innerHTML = ""; return; }
    var idx = MUNSELL_HUE_ORDER.indexOf(code);
    var prevCode = MUNSELL_HUE_ORDER[(idx + 9) % 10];
    var nextCode = MUNSELL_HUE_ORDER[(idx + 1) % 10];
    var entry = MUNSELL_HUE_WHEEL.filter(function (h) { return h.code === code; })[0];
    var zh = entry ? entry.zh : "";
    var repHex = MUNSELL_HUE_SAMPLES[code][1].hex;

    var cells = ramp.map(function (s) {
      var cls = "ramp-cell" + (s.step === 5 ? " ramp-cell-rep" : "");
      var tag = s.step === 5 ? '<span class="ramp-rep-tag">★代表</span>' : "";
      return '<div class="' + cls + '" style="background:' + s.hex + '">' +
        tag + '<span class="ramp-num">' + s.step + '</span></div>';
    }).join("");

    box.innerHTML =
      '<div class="ramp-title"><b style="color:' + repHex + '">' + code + '（' + zh + '）</b>' +
      ' 族 — 再分 1–10（5＝代表 5' + code + '，端點為實測色）</div>' +
      '<div class="ramp-bar">' + cells + '</div>' +
      '<div class="ramp-ends"><span>← 接 ' + prevCode + ' 族</span>' +
      '<span>10' + code + '｜接 ' + nextCode + ' 族 →</span></div>';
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
