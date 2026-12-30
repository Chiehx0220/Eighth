/* 換病房 */
Pages.define("rooms", function (root) {
  var cards = root.querySelectorAll(".room[data-room-type]");
  var tabs = root.querySelectorAll("[data-room-tab]");

  function show(type) {
    tabs.forEach(function (tab) { tab.setAttribute("aria-pressed", String(tab.dataset.roomTab === type)); });
    cards.forEach(function (card) { card.hidden = card.dataset.roomType !== type; });
  }
  /* 房卡左右接續、膠囊滑移 */
  function pressed() {
    return Array.prototype.filter.call(tabs, function (tab) { return tab.getAttribute("aria-pressed") === "true"; })[0];
  }
  function mark(on) {
    cards.forEach(function (card) { Motion.name(card, on && !card.hidden ? "card" : ""); });
    tabs.forEach(function (tab) { Motion.name(tab, on && tab === pressed() ? "pill" : ""); });
  }
  function slide(type) {
    var order = Array.prototype.map.call(tabs, function (tab) { return tab.dataset.roomTab; });
    var from = pressed().dataset.roomTab;
    if (from === type) return;
    var kind = order.indexOf(type) > order.indexOf(from) ? "next" : "prev";
    Motion.shared(kind, mark, function () { show(type); });
  }
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () { slide(tab.dataset.roomTab); });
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
  function refresh() {
    APP.api("/bed-status").then(function (status) {
      cards.forEach(function (card) {
        var group = status[KEYS[card.dataset.roomType]];
        var stamp = card.querySelector(".stamp");
        if (!group || !stamp) return;
        var free = vacancy(group);
        stamp.dataset.state = free === 0 ? "full" : free <= 2 ? "few" : "open";
        I18n.set(stamp, "rooms." + stamp.dataset.state, { n: free });
      });
    }).catch(function () {});
  }

  /* 自動輪播 */
  var players = [];
  root.querySelectorAll(".room-photos__track").forEach(function (track) {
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
    players.push({ play: play, stop: stop });
  });

  /* 進場:空床更新、輪播;離場:停止 */
  function enter() {
    function resume() { players.forEach(function (player) { player.play(); }); }
    refresh();
    resume();
    document.addEventListener("visibilitychange", resume);
    return function () {
      document.removeEventListener("visibilitychange", resume);
      players.forEach(function (player) { player.stop(); });
    };
  }

  var node = root.querySelector("#room-request-dialog");
  if (!node) return enter;
  var form = root.querySelector("#room-request-form");
  var bed = root.querySelector("#dialog-bed");
  var name = root.querySelector("#dialog-name");
  var fields = [bed, name];
  var submit = form.querySelector("button[type=submit]");
  var setStatus = UI.status(form);
  var roomType;

  function reset() {
    form.reset();
    fields.forEach(function (field) { field.classList.remove("touched"); });
    setStatus();
  }
  var sheet = UI.dialog(node);
  root.querySelector("#dialog-cancel").addEventListener("click", sheet.close);
  fields.forEach(function (field) {
    field.addEventListener("blur", function () { field.classList.add("touched"); });
  });

  root.querySelectorAll("[data-request]").forEach(function (button) {
    button.addEventListener("click", function () {
      reset();
      roomType = button.dataset.request;
      I18n.copy(button.closest(".room").querySelector("h2"), root.querySelector("#dialog-room-type"));
      root.querySelector("#dialog-icon").textContent = roomType === "雙人房" ? "group" : "bed";

      var placeholder = new Option("", "", true, true);
      I18n.set(placeholder, "rooms.choose");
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
      setStatus("warning", I18n.t("rooms.incomplete"));
      return;
    }
    submit.disabled = true;
    APP.api("/applications", "POST", { roomType: roomType, bedNumber: bed.value.trim(), patientName: name.value.trim() })
      .then(function () {
        setStatus("success", I18n.t("rooms.sent"));
        setTimeout(sheet.close, 1500);
      })
      .catch(function () { setStatus("error", I18n.t("rooms.failed")); })
      .finally(function () { submit.disabled = false; });
  });
  return enter;
});
