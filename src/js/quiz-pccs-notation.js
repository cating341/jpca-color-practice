// PCCS 標示法測驗頁面 — DOM 渲染與互動
// 邏輯複用 quiz-munsell-data.js 的 generateQuestion／colorOf（同一 MUNSELL_REF 卡池），
// 差異僅在於本頁測驗的是 PCCS 三屬性表記（pccsTriple），而非 Munsell 標記。
(function () {
  "use strict";

  if (typeof generateQuestion === "undefined" || typeof colorOf === "undefined" ||
      typeof getColor === "undefined" || typeof getNeutralColor === "undefined") {
    document.body.insertAdjacentHTML(
      "afterbegin",
      '<p style="color:#c00;padding:1rem;">資料載入失敗：請確認 pccs-data.js、munsell-data.js、quiz-munsell-data.js 已正確載入。</p>'
    );
    return;
  }

  var state = { question: null, selectedIndex: null, answered: false, streak: 0 };

  var questionEl = document.getElementById("quiz-question");
  var promptEl = document.getElementById("quiz-prompt");
  var choicesEl = document.getElementById("choices");
  var submitBtn = document.getElementById("quiz-submit");
  var streakEl = document.getElementById("streak-count");
  var explanationEl = document.getElementById("quiz-explanation");

  // ---- 出新題 ----
  function newQuestion() {
    state.question = generateQuestion();
    state.selectedIndex = null;
    state.answered = false;

    var q = state.question;
    var answer = q.items[q.answerIndex];

    explanationEl.classList.add("hidden");
    explanationEl.innerHTML = "";
    submitBtn.textContent = "送出答案";
    submitBtn.disabled = true;

    if (q.type === "A") {
      // 給色選記號：提示區顯示正解色塊，選項為 4 個三屬性表記
      questionEl.innerHTML = "下面這個顏色，對應的 <b>PCCS 三屬性表記</b>是哪一個？";
      promptEl.innerHTML = "";
      var sw = document.createElement("div");
      sw.className = "prompt-swatch";
      sw.style.backgroundColor = colorOf(answer);
      promptEl.appendChild(sw);
    } else {
      // 給記號選色：提示區顯示正解三屬性表記，選項為 4 個色塊
      questionEl.innerHTML = "下面這個 <b>PCCS 三屬性表記</b>，對應的顏色是哪一個？";
      promptEl.innerHTML = '<span class="prompt-notation">' + answer.pccsTriple + "</span>";
    }

    choicesEl.innerHTML = "";
    q.items.forEach(function (item, i) {
      var choice = document.createElement("div");
      choice.className = "choice";
      choice.id = "choice-" + i;

      if (q.type === "A") {
        var note = document.createElement("div");
        note.className = "choice-notation";
        note.textContent = item.pccsTriple;
        choice.appendChild(note);
      } else {
        var csw = document.createElement("div");
        csw.className = "choice-swatch";
        csw.style.backgroundColor = colorOf(item);
        choice.appendChild(csw);
      }

      var label = document.createElement("div");
      label.className = "choice-label";
      choice.appendChild(label);

      choice.addEventListener("click", function () { selectChoice(i); });
      choicesEl.appendChild(choice);
    });
  }

  // ---- 選擇 ----
  function selectChoice(index) {
    if (state.answered) return;
    state.selectedIndex = index;
    state.question.items.forEach(function (_, i) {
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

    q.items.forEach(function (item, i) {
      var choice = document.getElementById("choice-" + i);
      choice.classList.add("answered");
      var mark = "";
      if (i === q.answerIndex) mark = '<span class="mark correct">✓</span>';
      else if (i === state.selectedIndex) mark = '<span class="mark wrong">✗</span>';
      // type A 選項已顯示三屬性 → 標籤補色調記号；type B 選項是色塊 → 標籤顯示三屬性
      var info = q.type === "A" ? item.pccs : item.pccsTriple;
      choice.querySelector(".choice-label").innerHTML = mark + info;
    });

    var ans = q.items[q.answerIndex];
    explanationEl.innerHTML =
      "<b>" + (correct ? "答對了！" : "答錯了。") + "</b>" +
      "正解：<b>" + ans.pccsTriple + "</b>（色調記号 " + ans.pccs + "）" +
      '<span class="exp-detail">對應 Munsell：' + ans.munsell + "</span>";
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
