// 明度辨別測驗頁面 — DOM 渲染與互動，邏輯來自 quiz-meido-data.js
(function () {
  "use strict";

  // 防禦：資料載入檢查
  if (typeof generateQuestion === "undefined" || typeof getColor === "undefined" ||
      typeof findTone === "undefined" || typeof meidoOf === "undefined" ||
      typeof meidoScale10 === "undefined") {
    document.body.insertAdjacentHTML(
      "afterbegin",
      '<p style="color:#c00;padding:1rem;">資料載入失敗：請確認 pccs-data.js 與 quiz-meido-data.js 已正確載入。</p>'
    );
    return;
  }

  var state = {
    question: null,
    selectedIndex: null,
    answered: false,
    streak: 0
  };

  var questionEl = document.getElementById("quiz-question");
  var choicesEl = document.getElementById("choices");
  var submitBtn = document.getElementById("quiz-submit");
  var streakEl = document.getElementById("streak-count");
  var explanationEl = document.getElementById("quiz-explanation");

  function askText(ask) {
    return ask === "highest" ? "明度最高（最亮）" : "明度最低（最暗）";
  }

  function modeText(mode) {
    return mode === "mixed" ? "混合色相" : "類似色系";
  }

  // ---- 出新題 ----

  function newQuestion() {
    state.question = generateQuestion();
    state.selectedIndex = null;
    state.answered = false;

    questionEl.innerHTML = "下面四個顏色中，哪一個的<b>" + askText(state.question.ask) + "</b>？";
    explanationEl.classList.add("hidden");
    explanationEl.innerHTML = "";
    submitBtn.textContent = "送出答案";
    submitBtn.disabled = true;

    choicesEl.innerHTML = "";
    state.question.colors.forEach(function (color, i) {
      var item = document.createElement("div");
      item.className = "choice";
      item.id = "choice-" + i;

      var swatch = document.createElement("div");
      swatch.className = "choice-swatch";
      swatch.style.backgroundColor = getColor(color.toneId, color.hueNum);
      item.appendChild(swatch);

      var label = document.createElement("div");
      label.className = "choice-label";
      item.appendChild(label);

      item.addEventListener("click", function () { selectChoice(i); });
      choicesEl.appendChild(item);
    });
  }

  // ---- 選擇色塊 ----

  function selectChoice(index) {
    if (state.answered) return;
    state.selectedIndex = index;
    state.question.colors.forEach(function (_, i) {
      document.getElementById("choice-" + i).classList.toggle("selected", i === index);
    });
    submitBtn.disabled = false;
  }

  // ---- 送出答案 → 公布 ----

  function revealAnswer() {
    state.answered = true;
    var q = state.question;
    var correct = state.selectedIndex === q.answerIndex;
    state.streak = correct ? state.streak + 1 : 0;
    streakEl.textContent = state.streak;

    // 每個色塊下方顯示 PCCS 記號、色調名、明度值、✓／✗
    q.colors.forEach(function (color, i) {
      var tone = findTone(color.toneId);
      var meido = meidoScale10(meidoOf(color.toneId, color.hueNum));
      var item = document.getElementById("choice-" + i);
      item.classList.add("answered");
      var mark = "";
      if (i === q.answerIndex) mark = '<span class="mark correct">✓</span>';
      else if (i === state.selectedIndex) mark = '<span class="mark wrong">✗</span>';
      item.querySelector(".choice-label").innerHTML =
        mark + "<b>" + color.toneId + color.hueNum + "</b>　" + tone.jpName + "　" + tone.zhName +
        '<span class="meido-tag">明度 ' + meido + "</span>";
    });

    // 總結解說
    var ans = q.colors[q.answerIndex];
    var ansMeido = meidoScale10(meidoOf(ans.toneId, ans.hueNum));
    explanationEl.innerHTML =
      "<b>" + (correct ? "答對了！" : "答錯了。") + "</b>" +
      "<b>" + askText(q.ask) + "</b>的是 <b>" + ans.toneId + ans.hueNum + "</b>（明度 " + ansMeido + "）。" +
      '<span class="meido-mode">題型：' + modeText(q.mode) + "</span>";
    explanationEl.classList.remove("hidden");

    submitBtn.textContent = "下一題";
    submitBtn.disabled = false;
  }

  // ---- 初始化 ----

  submitBtn.addEventListener("click", function () {
    if (state.answered) newQuestion();
    else revealAnswer();
  });

  newQuestion();
})();
