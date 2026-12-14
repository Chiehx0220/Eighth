/* 登入、輪詢 */
(function () {
  var content = document.getElementById("staff-content");
  if (!content) return;
  var KEY = "eighth-staff-auth";
  var gate = document.getElementById("staff-gate");
  var timer = null;

  function refresh(pollOnly) {
    Staff.loaders.forEach(function (loader) {
      if (!pollOnly || loader.poll) loader.run();
    });
  }
  function startPolling() {
    if (!timer) timer = setInterval(function () { refresh(true); }, 30000);
  }
  function stopPolling() {
    clearInterval(timer);
    timer = null;
  }

  function reveal(staff) {
    if (gate) gate.hidden = true;
    content.hidden = false;
    var greeting = document.getElementById("staff-greeting");
    if (greeting) {
      greeting.hidden = !(staff && staff.name);
      if (!greeting.hidden) document.getElementById("staff-greeting-name").textContent = staff.name;
    }
    refresh(false);
    startPolling();
  }

  document.addEventListener("visibilitychange", function () {
    if (content.hidden) return;
    if (document.hidden) return stopPolling();
    refresh(true);
    startPolling();
  });

  var stored = null;
  try { stored = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}

  if (stored) return reveal(stored);
  if (!gate) {
    if (content.dataset.hubUrl) location.href = content.dataset.hubUrl;
    return;
  }

  var input = document.getElementById("staff-gate-input");
  var error = document.getElementById("staff-gate-error");
  function login() {
    var staff = Staff.findByCode(input.value.trim());
    if (!staff) {
      error.hidden = false;
      return;
    }
    try { sessionStorage.setItem(KEY, JSON.stringify(staff)); } catch (e) {}
    reveal(staff);
  }
  document.getElementById("staff-gate-submit").addEventListener("click", login);
  input.addEventListener("keydown", function (e) { if (e.key === "Enter") login(); });
  input.addEventListener("input", function () { error.hidden = true; });
})();
