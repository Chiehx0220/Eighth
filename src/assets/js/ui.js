/* UI 元件、字級、主題 */
(function () {
  var root = document.documentElement;
  var calm = matchMedia("(prefers-reduced-motion: reduce)");

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function popup(button, panel) {
    function set(open) {
      panel.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
    }
    button.addEventListener("click", function () { set(panel.hidden); });
    document.addEventListener("click", function (e) {
      if (!button.contains(e.target) && !panel.contains(e.target)) set(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) {
        set(false);
        button.focus();
      }
    });
    return function () { set(false); };
  }

  /* dialog 封裝 */
  function dialog(node) {
    function close() { node.close(); }
    node.addEventListener("click", function (e) {
      if (e.target === node) close();
    });
    function open() { node.showModal(); }
    return { open: open, close: close };
  }

  /* 表單狀態列 */
  function status(form) {
    var line = form.querySelector(".sheet__status");
    var icons = { warning: "warning", success: "check_circle", error: "error" };
    return function (variant, text) {
      line.hidden = !variant;
      if (!variant) return;
      line.className = "sheet__status sheet__status--" + variant;
      line.querySelector(".material-symbols-outlined").textContent = icons[variant];
      line.querySelector(".sheet__status-text").textContent = text;
    };
  }

  /* 輪播 */
  function carousel(track, slides, dots) {
    var index = 0;
    var timer;
    function mark(i) {
      index = i;
      dots.forEach(function (dot, n) { dot.classList.toggle("is-active", n === i); });
    }
    function go(i) {
      var next = (i + slides.length) % slides.length;
      track.scrollTo({ left: slides[next].offsetLeft, behavior: calm.matches ? "auto" : "smooth" });
      mark(next);
    }
    track.addEventListener("scroll", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var i = Math.round(track.scrollLeft / slides[0].getBoundingClientRect().width);
        mark(Math.max(0, Math.min(slides.length - 1, i)));
      }, 120);
    });
    return { go: go, next: function () { go(index + 1); } };
  }

  /* 頁面生命週期:setup(單次)→ enter → leave */
  var setups = {};
  window.Pages = {
    define: function (name, setup) { setups[name] = setup; },
    setup: function (main) {
      var setup = setups[main.dataset.page];
      if (setup && !main.page) main.page = { enter: setup(main) };
    },
    enter: function (main) {
      var page = main.page;
      if (page && page.enter && !page.leave) page.leave = page.enter();
    },
    leave: function (main) {
      var page = main.page;
      main.querySelectorAll("dialog[open]").forEach(function (node) { node.close(); });
      if (page && page.leave) page.leave();
      if (page) page.leave = null;
    }
  };

  window.UI = { el: el, popup: popup, dialog: dialog, status: status, carousel: carousel };

  var displayToggle = document.getElementById("display-toggle");
  var displayMenu = document.getElementById("display-menu");
  if (displayToggle && displayMenu) popup(displayToggle, displayMenu);

  var scale = parseFloat(localStorage.getItem("font-scale")) || 1;
  function applyScale(next) {
    scale = Math.min(1.6, Math.max(1, +next.toFixed(2)));
    root.style.setProperty("--font-scale", scale);
    localStorage.setItem("font-scale", scale);
  }
  applyScale(scale);
  [["font-smaller", -0.15], ["font-larger", 0.15]].forEach(function (pair) {
    var button = document.getElementById(pair[0]);
    if (button) button.addEventListener("click", function () {
      Motion.run("fade", function () { applyScale(scale + pair[1]); });
    });
  });

  var themeIcon = document.getElementById("theme-toggle-icon");
  function isDark() { return root.getAttribute("data-theme") === "dark"; }
  function setTheme(dark) {
    root.setAttribute("data-theme", dark ? "dark" : "light");
    if (themeIcon) themeIcon.textContent = dark ? "light_mode" : "dark_mode";
  }
  setTheme(isDark());
  [document.getElementById("theme-toggle"), document.querySelector(".scene__sun")].forEach(function (control) {
    if (!control) return;
    control.addEventListener("click", function () {
      var box = control.getBoundingClientRect();
      root.style.setProperty("--reveal-x", box.left + box.width / 2 + "px");
      root.style.setProperty("--reveal-y", box.top + box.height / 2 + "px");
      var dark = !isDark();
      localStorage.setItem("theme", dark ? "dark" : "light");
      Motion.run("theme", function () { setTheme(dark); });
    });
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
    if (!localStorage.getItem("theme")) setTheme(e.matches);
  });
})();
