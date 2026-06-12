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

  // ---- 區塊 4：對照表 ----
  function leanText(lean) {
    if (lean === "yellow") return "黃み寄り";
    if (lean === "blue") return "青み寄り";
    return "";
  }

  function colorOfEntry(e) {
    return e.tone === null ? getNeutralColor(e.neutralValue) : getColor(e.tone, e.hue);
  }

  function makeItem(e) {
    var item = document.createElement("div");
    item.className = "ref-item";

    var sw = document.createElement("div");
    sw.className = "ref-swatch";
    sw.style.backgroundColor = colorOfEntry(e);
    item.appendChild(sw);

    var txt = document.createElement("div");
    txt.className = "ref-text";
    var lean = leanText(e.lean);
    txt.innerHTML =
      '<span class="ref-pccs">' + e.pccs + "</span>" +
      (lean ? '<span class="ref-lean">' + lean + "</span>" : "") +
      '<span class="ref-munsell">' + e.munsell + "</span>" +
      '<span class="ref-triple">(' + e.pccsTriple + ")</span>";
    item.appendChild(txt);
    return item;
  }

  function renderRefSection(containerId, filterFn) {
    var container = document.getElementById(containerId);
    MUNSELL_REF.filter(filterFn).forEach(function (e) {
      container.appendChild(makeItem(e));
    });
  }

  renderWheel();
  renderRefSection("ref-hue", function (e) { return e.group === "hue"; });
  renderRefSection("ref-value", function (e) { return e.group === "value" && e.tone !== null; });
  renderRefSection("ref-neutral", function (e) { return e.group === "value" && e.tone === null; });
  renderRefSection("ref-chroma", function (e) { return e.group === "chroma"; });
})();
