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
