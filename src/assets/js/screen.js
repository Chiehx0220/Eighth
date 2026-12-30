/* screen:首頁常駐層 · 內頁畫面堆疊 · 獨立捲動 */
(function () {
  var home = document.querySelector("body > main");
  if (!home) return;
  var root = home.dataset.home;
  var homeTitle = home.dataset.title;
  var controls = document.querySelector("body > .site-header .controls");
  var cache = {};     /* url → 畫面 promise */
  var stack = [];     /* 顯示中畫面,底 → 頂 */
  var queue = Promise.resolve();
  var seen = { opacity: 1, transform: "none" };
  var gone = { opacity: 0, transform: "none" };
  var aside = { opacity: 0, transform: "translateX(72px)" };

  /* 層:首頁 · 畫面內容,同構 */
  function layer(depth) { return depth ? stack[depth - 1].content : document.body; }
  function top() { return layer(stack.length); }
  function faded(content) { return content.querySelectorAll(":scope > .site-header .site-header__row > :first-child, :scope > main, :scope > footer"); }
  function cover(depth, covered) {
    var parts = depth ? [stack[depth - 1].node] : document.querySelectorAll("body > .site-header, body > main, body > footer");
    parts.forEach(function (part) { part.inert = covered; });
  }

  /* 控制列單例:隨頂層移動,原位置靜態複本 */
  function hold(content) {
    var slot = content.querySelector(":scope > .site-header .controls");
    if (slot === controls) return;
    var still = controls.cloneNode(true);
    still.setAttribute("aria-hidden", "true");
    still.querySelectorAll("[id]").forEach(function (el) { el.removeAttribute("id"); });
    controls.replaceWith(still);
    slot.replaceWith(controls);
  }

  function screenOf(node, title) {
    return { node: node, content: node.firstElementChild, main: node.querySelector("main"), title: title };
  }
  function load(url) {
    cache[url] = cache[url] || fetch(url).then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      return screenOf(document.importNode(doc.querySelector("body > .screen"), true), doc.title);
    });
    cache[url].catch(function () { delete cache[url]; });
    return cache[url];
  }

  /* 待命:已排版 · 隱藏 · inert */
  function park(screen) {
    screen.node.getAnimations({ subtree: true }).forEach(function (old) { old.cancel(); });
    screen.node.inert = true;
    screen.node.style.visibility = "hidden";
  }
  /* 預備:插入 · 翻譯 · 打孔 · 影像解碼 */
  function prepare(screen) {
    if (screen.node.isConnected) return screen;
    park(screen);
    document.body.appendChild(screen.node);
    I18n.apply(screen.node);
    Pages.setup(screen.main);
    Paper.watch(screen.main);
    screen.main.querySelectorAll("img").forEach(function (img) {
      img.loading = "eager";
      img.decode().catch(function () {});
    });
    return screen;
  }

  /* 狀態驅動可見性(data-covered · visibility),動畫僅過渡 */
  function now(node) {
    var style = getComputedStyle(node);
    return { opacity: style.opacity, transform: style.transform };
  }
  function move(node, from, to, duration, delay, fill) {
    node.getAnimations().forEach(function (old) { old.cancel(); });
    return node.animate([from, to], { duration: Motion.ms(duration), delay: delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: fill || "backwards" });
  }
  /* 覆蓋狀態切換,自現值插值 */
  function veil(content, covered, duration, delay) {
    var parts = Array.prototype.slice.call(faded(content));
    var from = parts.map(now);
    parts.forEach(function (part) { part.getAnimations().forEach(function (old) { old.cancel(); }); });
    content.toggleAttribute("data-covered", covered);
    parts.forEach(function (part, i) { move(part, from[i], covered ? gone : seen, duration, delay); });
  }

  /* 時序:下層淡出 → 底色 → 右側進場 */
  function push(screen) {
    var depth = stack.length;
    var out = Motion.ms("--handover"), lag = out + Motion.ms("--overlap");
    if (depth) Pages.leave(stack[depth - 1].main);
    cover(depth, true);
    veil(layer(depth), true, "--fast", out);
    stack.push(prepare(screen));
    var node = screen.node;
    node.getAnimations({ subtree: true }).forEach(function (old) { old.cancel(); });
    screen.content.removeAttribute("data-covered");
    node.inert = false;
    node.style.visibility = "";
    node.style.zIndex = 40 + depth;
    node.scrollTop = 0;
    hold(screen.content);
    document.title = screen.title;
    move(node, gone, seen, "--fast", lag);
    move(screen.content.querySelector(".site-header__leading"), gone, seen, "--slow", lag);
    move(screen.main, aside, seen, "--slow", lag).finished.then(function () {
      if (stack[stack.length - 1] === screen) Pages.enter(screen.main);
    }, function () {});
  }

  function pop() {
    var screen = stack.pop();
    var depth = stack.length;
    var overlap = Motion.ms("--overlap");
    Pages.leave(screen.main);
    screen.node.inert = true;
    cover(depth, false);
    document.title = depth ? stack[depth - 1].title : homeTitle;
    veil(layer(depth), false, "--slow", overlap * 2);
    if (depth) Pages.enter(stack[depth - 1].main);
    move(screen.main, now(screen.main), aside, "--fast", 0, "forwards");
    move(screen.node, now(screen.node), gone, "--fast", overlap, "forwards").finished.then(function () {
      hold(top());
      park(screen);
    }, function () {});
  }

  /* history state → 畫面堆疊,序列化 */
  function sync(urls) {
    /* 堆疊去重 */
    urls = urls.filter(function (url, i) { return urls.indexOf(url) === i; });
    queue = queue.then(function () {
      return Promise.all(urls.map(load)).then(function (screens) {
        var keep = 0;
        while (keep < screens.length && stack[keep] === screens[keep]) keep++;
        var toHome = !screens.length && stack.length;
        while (stack.length > keep) pop();
        screens.slice(keep).forEach(push);
        if (toHome) Tear.restore();
      });
    }).catch(function () { location.reload(); });
    return queue;
  }
  function path(href) { return new URL(href, location.href).pathname; }
  function wanted() { return (history.state && history.state.stack) || []; }

  window.Screen = {
    warm: function (href) { load(path(href)).then(prepare, function () {}); },
    open: function (href) {
      var url = path(href);
      load(url).then(function () {
        /* 連點防重 */
        if (wanted().indexOf(url) >= 0) return;
        var urls = wanted().concat(url);
        history.pushState({ stack: urls }, "", url);
        sync(urls);
      }, function () { location.href = href; });
    }
  };

  /* 事件委派:返回 · 日月 · 站內連結 · 錨點 */
  document.addEventListener("click", function (e) {
    var skip = e.target.closest(".skip-link");
    if (skip) {
      e.preventDefault();
      var main = top().querySelector(":scope > main");
      main.tabIndex = -1;
      return main.focus();
    }
    var node = e.target.closest(".screen");
    if (!node) return;
    if (e.target.closest("[data-back]")) return history.back();
    if (e.target.closest(".scene__sun")) return document.querySelector("body > .site-header .scene__sun").click();
    var link = e.target.closest("a[href]");
    if (!link || link.target || link.closest(".stubs") || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var href = link.getAttribute("href");
    if (href.charAt(0) === "#") {
      e.preventDefault();
      var target = node.querySelector(href);
      if (target) target.scrollIntoView({ behavior: "smooth" });
    } else if (link.origin === location.origin && link.pathname.indexOf(root) === 0 && !/^(staff|beds)\//.test(link.pathname.slice(root.length))) {
      e.preventDefault();
      window.Screen.open(link.href);
    }
  });

  addEventListener("popstate", function () { sync(wanted()); });

  /* 直接進站:接管 SSR 畫面層,補首頁歷史 */
  var served = document.querySelector("body > .screen");
  if (served) {
    var url = location.pathname;
    var screen = screenOf(served, document.title);
    cache[url] = Promise.resolve(screen);
    stack.push(screen);
    cover(0, true);
    document.body.setAttribute("data-covered", "");
    hold(screen.content);
    Pages.setup(screen.main);
    Pages.enter(screen.main);
    if (wanted().join() !== url) {
      var here = url + location.search + location.hash;
      if (!history.state) history.replaceState(null, "", root);
      history[history.state ? "replaceState" : "pushState"]({ stack: [url] }, "", here);
    }
  }

  /* 閒置預備 */
  var idle = window.requestIdleCallback || function (task) { setTimeout(task, 200); };
  var rows = Array.prototype.map.call(document.querySelectorAll("a.ticket-row"), function (link) { return link.href; });
  (function next() {
    idle(function () {
      var href = rows.shift();
      if (!href) return;
      load(path(href)).then(prepare).then(next, next);
    });
  })();
})();
