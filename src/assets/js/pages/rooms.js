/* 換病房 */
(function () {
  var cards = document.querySelectorAll(".room[data-room-type]");
  var tabs = document.querySelectorAll("[data-room-tab]");

  function show(type) {
    tabs.forEach(function (tab) { tab.setAttribute("aria-pressed", String(tab.dataset.roomTab === type)); });
    cards.forEach(function (card) { card.hidden = card.dataset.roomType !== type; });
  }
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () { show(tab.dataset.roomTab); });
  });
  if (tabs.length) show(tabs[tabs.length - 1].dataset.roomTab);

  /* 即時空床 */
  var KEYS = { "單人房": "single_room_beds", "雙人房": "double_room_beds" };
  function vacancy(group) {
    return Object.keys(group).reduce(function (count, id) {
      var entry = group[id];
      var beds = typeof entry === "boolean" ? [entry] : (entry && entry.beds) || [];
      return count + beds.filter(function (occupied) { return !occupied; }).length;
    }, 0);
  }
  APP.api("/bed-status").then(function (status) {
    cards.forEach(function (card) {
      var group = status[KEYS[card.dataset.roomType]];
      var stamp = card.querySelector(".stamp");
      if (!group || !stamp) return;
      var free = vacancy(group);
      stamp.dataset.state = free === 0 ? "full" : free <= 2 ? "few" : "open";
      stamp.textContent = free === 0 ? "客滿" : free <= 2 ? "剩 " + free + " 床" : "有空房";
    });
  }).catch(function () {});

  /* 自動輪播 */
  document.querySelectorAll(".room-photos__track").forEach(function (track) {
    var slides = track.querySelectorAll("img");
    var dots = track.parentElement.querySelectorAll(".room-photos__dot");
    if (slides.length < 2) return;
    var slider = UI.carousel(track, slides, dots);
    var timer;
    function stop() { clearInterval(timer); }
    function play() {
      stop();
      if (!document.hidden) timer = setInterval(slider.next, 4000);
    }
    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () {
        slider.go(i);
        play();
      });
    });
    track.addEventListener("pointerenter", stop);
    track.addEventListener("pointerleave", play);
    document.addEventListener("visibilitychange", play);
    play();
  });

  var node = document.getElementById("room-request-dialog");
  if (!node) return;
  var form = document.getElementById("room-request-form");
  var bed = document.getElementById("dialog-bed");
  var name = document.getElementById("dialog-name");
  var fields = [bed, name];
  var submit = form.querySelector("button[type=submit]");
  var setStatus = UI.status(form);
  var roomType;

  function reset() {
    form.reset();
    fields.forEach(function (field) { field.classList.remove("touched"); });
    setStatus();
  }
  var sheet = UI.dialog(node, reset);
  document.getElementById("dialog-cancel").addEventListener("click", sheet.close);
  fields.forEach(function (field) {
    field.addEventListener("blur", function () { field.classList.add("touched"); });
  });

  document.querySelectorAll("[data-request]").forEach(function (button) {
    button.addEventListener("click", function () {
      reset();
      roomType = button.dataset.request;
      document.getElementById("dialog-room-type").textContent = roomType;
      document.getElementById("dialog-icon").textContent = roomType === "雙人房" ? "group" : "bed";

      var placeholder = new Option("請選擇目前床號", "", true, true);
      placeholder.disabled = true;
      bed.replaceChildren(placeholder);
      JSON.parse(button.dataset.beds || "[]").forEach(function (label) { bed.add(new Option(label, label)); });

      sheet.open();
      bed.focus();
    });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    fields.forEach(function (field) { field.classList.add("touched"); });
    if (!fields.every(function (field) { return field.checkValidity(); })) {
      setStatus("warning", "請完整填寫目前床號與病患姓名。");
      return;
    }
    submit.disabled = true;
    APP.api("/applications", "POST", { roomType: roomType, bedNumber: bed.value.trim(), patientName: name.value.trim() })
      .then(function () {
        setStatus("success", "申請已送出,護理站將盡快為您安排。");
        setTimeout(sheet.close, 1500);
      })
      .catch(function () { setStatus("error", "送出失敗,請稍後再試或洽護理站。"); })
      .finally(function () { submit.disabled = false; });
  });
})();
