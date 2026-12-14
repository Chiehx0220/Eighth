/* API、返回鍵、員工入口 */
(function () {
  var base = location.hostname === "localhost" || location.hostname === "127.0.0.1"
    ? "http://localhost:8787"
    : "https://eighth-cms-oauth.oauth-worker.workers.dev";

  window.APP = {
    /* fetch 封裝 */
    api: function (path, method, body) {
      var options = { method: method || "GET" };
      if (body) {
        options.headers = { "Content-Type": "application/json" };
        options.body = JSON.stringify(body);
      }
      return fetch(base + path, options).then(function (res) {
        if (!res.ok) throw new Error(res.status);
        return method ? res : res.json();
      });
    }
  };

  var back = document.getElementById("page-back");
  if (back) {
    back.addEventListener("click", function () {
      if (history.length > 1) history.back();
      else location.href = back.dataset.fallback || "/";
    });
  }

  /* 三連點入口 */
  var brand = document.querySelector(".brand[data-staff-url]");
  if (brand) {
    var taps = 0;
    var timer;
    brand.addEventListener("click", function (e) {
      e.preventDefault();
      clearTimeout(timer);
      if (++taps >= 3) {
        taps = 0;
        location.href = brand.dataset.staffUrl;
        return;
      }
      timer = setTimeout(function () { taps = 0; }, 1500);
    });
  }
})();
