// 配色・色彩調和論測驗頁面 — DOM 渲染與互動；邏輯來自 quiz-haishoku-data.js
(function () {
  "use strict";

  if (typeof generateQuestion === "undefined" || typeof SCHEME_POOL === "undefined" ||
      typeof getSchemeColor === "undefined") {
    document.body.insertAdjacentHTML(
      "afterbegin",
      '<p style="color:#c00;padding:1rem;">資料載入失敗：請確認 pccs-data.js、haishoku-data.js、harmony-data.js、quiz-haishoku-data.js 已正確載入。</p>'
    );
    return;
  }

  var state = { range: "all", question: null, selectedIndex: null, answered: false, streak: 0 };

  var questionTextEl = document.getElementById("quiz-question-text");
  var levelTagEl = document.getElementById("level-tag");
  var promptEl = document.getElementById("quiz-prompt");
  var choicesEl = document.getElementById("choices");
  var submitBtn = document.getElementById("quiz-submit");
  var streakEl = document.getElementById("streak-count");
  var explanationEl = document.getElementById("quiz-explanation");
  var rangeSwitch = document.getElementById("range-switch");

  // 建一列等寬配色色塊
  function makeSwatches(colors, extraClass) {
    var row = document.createElement("div");
    row.className = "scheme-swatches" + (extraClass ? " " + extraClass : "");
    colors.forEach(function (c) {
      var sw = document.createElement("div");
      sw.className = "scheme-swatch";
      sw.style.backgroundColor = getSchemeColor(c);
      row.appendChild(sw);
    });
    return row;
  }

  function setLevelTag(level) {
    levelTagEl.textContent = level;
    levelTagEl.className = "level-tag " + (level === "M1" ? "m1" : "m2");
  }

  // ---- 出新題 ----
  function newQuestion() {
    state.question = generateQuestion(state.range);
    state.selectedIndex = null;
    state.answered = false;

    var q = state.question;
    setLevelTag(q.level);
    explanationEl.classList.add("hidden");
    explanationEl.innerHTML = "";
    submitBtn.textContent = "送出答案";
    submitBtn.disabled = true;
    promptEl.innerHTML = "";
    choicesEl.innerHTML = "";

    if (q.type === "A") {
      // 看配色選名稱：題幹顯示配色色塊，選項為名稱
      questionTextEl.innerHTML = "下面這組配色，屬於哪一種配色法？";
      promptEl.appendChild(makeSwatches(q.displayExample.colors, "prompt-swatches"));
      q.options.forEach(function (name, i) {
        var choice = document.createElement("div");
        choice.className = "choice";
        choice.id = "choice-" + i;
        var label = document.createElement("div");
        label.className = "choice-name";
        label.textContent = name;
        choice.appendChild(label);
        choice.addEventListener("click", function () { selectChoice(i); });
        choicesEl.appendChild(choice);
      });
    } else {
      // 看名稱選配色：題幹顯示名稱，選項為配色色塊
      questionTextEl.innerHTML = "下面這個配色法，對應的配色是哪一組？";
      promptEl.innerHTML = '<span class="prompt-name">' + q.schemeName + "</span>";
      q.options.forEach(function (ex, i) {
        var choice = document.createElement("div");
        choice.className = "choice";
        choice.id = "choice-" + i;
        choice.appendChild(makeSwatches(ex.colors));
        choice.addEventListener("click", function () { selectChoice(i); });
        choicesEl.appendChild(choice);
      });
    }
  }

  // ---- 選擇 ----
  function selectChoice(index) {
    if (state.answered) return;
    state.selectedIndex = index;
    state.question.options.forEach(function (_, i) {
      document.getElementById("choice-" + i).classList.toggle("selected", i === index);
    });
    submitBtn.disabled = false;
  }

  // ---- 公布 ----
  function revealAnswer() {
    state.answered = true;
    var q = state.question;
    var correct = state.selectedIndex === q.answerIndex;
    state.streak = correct ? state.streak + 1 : 0;
    streakEl.textContent = state.streak;

    q.options.forEach(function (_, i) {
      var choice = document.getElementById("choice-" + i);
      choice.classList.add("answered");
      if (q.type === "A") {
        var mark = "";
        if (i === q.answerIndex) mark = '<span class="mark correct">✓</span>';
        else if (i === state.selectedIndex) mark = '<span class="mark wrong">✗</span>';
        var nameEl = choice.querySelector(".choice-name");
        nameEl.innerHTML = mark + nameEl.textContent;
      } else {
        if (i === q.answerIndex) choice.classList.add("selected");
        else if (i === state.selectedIndex) choice.style.borderColor = "#dc2626";
      }
    });

    explanationEl.innerHTML =
      "<b>" + (correct ? "答對了！" : "答錯了。") + "</b>" +
      "正解：<b>" + q.schemeName + "</b>" +
      '<span class="level-tag ' + (q.level === "M1" ? "m1" : "m2") + '" style="margin-left:0.5em;">' + q.level + "</span>" +
      (q.desc ? '<span class="exp-detail">' + q.desc + "</span>" : "");
    explanationEl.classList.remove("hidden");

    submitBtn.textContent = "下一題";
    submitBtn.disabled = false;
  }

  // ---- 範圍切換 ----
  rangeSwitch.addEventListener("click", function (e) {
    var btn = e.target.closest(".range-btn");
    if (!btn) return;
    var r = btn.getAttribute("data-range");
    if (r === state.range) return;
    state.range = r;
    state.streak = 0;
    streakEl.textContent = "0";
    Array.prototype.forEach.call(rangeSwitch.querySelectorAll(".range-btn"), function (b) {
      b.classList.toggle("active", b === btn);
    });
    newQuestion();
  });

  // ---- 初始化 ----
  submitBtn.addEventListener("click", function () {
    if (state.answered) newQuestion();
    else revealAnswer();
  });

  newQuestion();
})();
