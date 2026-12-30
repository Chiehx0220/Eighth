/* tear:撕離 · 貼回,WAAPI transform(合成器) */
(function () {
  var TARGETS = "a.ticket-row, .stubs > a";
  var ROWS = "a.ticket-row";
  var END = 0.74;       /* 動作終點 */
  var FRAMES = 36;      /* 曲線取樣 */
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var held = null;      /* 首頁票:待貼回 */
  var pulled = null;    /* 撕條:待復原 */
  var ready = null;     /* 預備遮罩 */

  /* 纖維輪廓 */
  function outline(area, rough) {
    var points = [];
    function side(x1, y1, x2, y2, isTorn, inX, inY) {
      var steps = isTorn ? Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 1.5) : 1;
      for (var i = 0; i < steps; i++) {
        var d = isTorn ? rough() : 0;
        points.push([x1 + (x2 - x1) * i / steps + inX * d, y1 + (y2 - y1) * i / steps + inY * d]);
      }
    }
    side(area.left, area.top, area.right, area.top, area.torn.top, 0, 1);
    side(area.right, area.top, area.right, area.bottom, area.torn.right, -1, 0);
    side(area.right, area.bottom, area.left, area.bottom, area.torn.bottom, 0, -1);
    side(area.left, area.bottom, area.left, area.top, area.torn.left, 1, 0);
    return "M" + points.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L") + "Z";
  }

  function copy(sheet, host, className) {
    var clone = sheet.cloneNode(true);
    clone.classList.add("torn__copy", className);
    clone.removeAttribute("id");
    /* 複本歸零 margin */
    clone.style.margin = "0";
    clone.querySelectorAll("[id], [href]").forEach(function (el) {
      el.removeAttribute("id");
      el.removeAttribute("href");
    });
    host.appendChild(clone);
    return clone;
  }

  function decode(url) {
    var image = new Image();
    image.src = url;
    return image.decode().catch(function () {});
  }

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function group(className, parent) {
    var node = document.createElement("div");
    node.className = className;
    parent.appendChild(node);
    return node;
  }

  /* pointerdown 預備遮罩 */
  function prepare(target) {
    if (ready && ready.target === target) return ready;
    var sheet = target.closest(Paper.SHEETS);
    var map = Paper.perforations(sheet);
    var dots = Paper.circles(map);
    var area = Paper.region(map, target);
    /* 共用裂口 */
    var edge = outline(area, function () { return Math.random() * 0.8 - 0.4; });
    var masks = {
      remain: Paper.mask(map, dots, edge, false),
      core: Paper.mask(map, dots, edge, true),
      face: Paper.mask(map, dots, outline(area, function () { return 0.6 + Math.random() * 1.4; }), true)
    };
    ready = {
      target: target, sheet: sheet, area: area, masks: masks,
      loaded: Promise.all([decode(masks.remain), decode(masks.core), decode(masks.face)])
    };
    return ready;
  }

  /* peel:折痕左移 · 紙背鏡射 · 左抽,定角位移 */
  function peel(plan, host, base) {
    var area = plan.area, masks = plan.masks, sheet = plan.sheet;
    var top = Math.max(area.top, 0), bottom = Math.min(area.bottom, base.height);
    var left = Math.max(area.left, 0), right = Math.min(area.right, base.width);
    var height = bottom - top, mid = (top + bottom) / 2;
    var slant = 5, fold = right + slant, travel = right - left + slant * 2;
    var angle = Math.atan(2 * slant / height);
    var wide = base.width * 2 + 100;
    var tall = height + 2 * wide * Math.sin(angle) + base.height * 2;

    /* 裁切窗:右緣=折痕;內層反向抵銷 */
    function window_(parent) {
      var clip = group("torn__clip", parent);
      clip.style.cssText = "left:" + (fold - wide) + "px;top:" + (mid - tall / 2) + "px;width:" + wide + "px;height:" + tall + "px";
      var inner = group("torn__unclip", clip);
      inner.style.cssText = "left:" + (wide - fold) + "px;top:" + (tall / 2 - mid) + "px;width:" + base.width + "px;height:" + base.height + "px;transform-origin:" + fold + "px " + mid + "px";
      return { clip: clip, inner: inner };
    }

    var held = window_(group("torn__layer", host));
    Paper.apply(copy(sheet, held.inner, "torn__pulp"), masks.core);
    Paper.apply(copy(sheet, held.inner, "torn__face"), masks.face);
    var flap = window_(group("torn__layer torn__flap", host));
    var mirror = group("torn__mirror", flap.inner);
    Paper.apply(copy(sheet, mirror, "torn__pulp"), masks.core);
    var shade = group("torn__layer", mirror);
    shade.style.maskImage = 'url("' + masks.core + '")';
    shade.style.maskSize = base.width + "px " + base.height + "px";
    var light = group("torn__light", shade);
    var at = base.width + fold;
    light.style.background = "linear-gradient(90deg, transparent " + (at - slant) + "px, rgba(0,0,0,.28) " + at + "px, rgba(255,255,255,.5) " + (at + 16) + "px, transparent " + (at + 90) + "px)";

    /* 折痕鏡射 matrix */
    var length = Math.hypot(2 * slant, height), ux = -2 * slant / length, uy = height / length;
    var a = 2 * ux * ux - 1, b = 2 * ux * uy, c = 2 * uy * uy - 1;
    var rotate = "rotate(" + angle + "rad)", unrotate = "rotate(" + -angle + "rad)";

    var tracks = [[host], [held.clip], [held.inner], [flap.clip], [flap.inner], [mirror], [light]].map(function (track) {
      return { node: track[0], frames: [] };
    });
    for (var i = 0; i <= FRAMES; i++) {
      var t = i / FRAMES * END;
      var k = clamp(t / 0.62);
      var p = clamp(k < 0.5 ? 2.2 * k * k : 1 - 1.8 * (1 - k) * (1 - k));
      var d = -p * travel;
      var out = Math.pow(clamp((t - 0.34) / 0.4), 2);
      var moved = "translateX(" + d + "px) " + rotate, back = unrotate + " translateX(" + -d + "px)";
      var tx = fold - (a * fold + b * mid) + d * (1 - a), ty = mid - (b * fold + c * mid) - d * b;
      [
        "translate(" + -out * (base.left + right + 40) + "px," + -out * 14 + "px)",
        moved, back, moved, back,
        "translate(" + tx + "px," + ty + "px) matrix(" + [a, b, b, c, 0, 0].join(",") + ")",
        "translateX(" + d + "px)"
      ].forEach(function (value, n) { tracks[n].frames.push({ transform: value }); });
    }
    return tracks;
  }

  /* 掛載:首頁票 → body,脫離畫面層 */
  function mount(target) {
    var plan = prepare(target);
    var sheet = plan.sheet;
    var state = { target: target, sheet: sheet, animations: [] };
    ready = null;
    sheet.setAttribute("data-torn", "");

    state.ready = plan.loaded.then(function () {
      if (state.done) return;
      var row = target.matches(ROWS);
      var parent = row ? document.body : sheet.closest(".page");
      var base = sheet.getBoundingClientRect();
      var frame = row ? { left: -scrollX, top: -scrollY } : parent.getBoundingClientRect();
      var host = state.host = document.createElement("div");
      host.className = "torn";
      host.setAttribute("aria-hidden", "true");
      host.style.cssText = "left:" + (base.left - frame.left) + "px;top:" + (base.top - frame.top) + "px;width:" + base.width + "px;height:" + base.height + "px";
      /* 量測順序:掛載 → mask → transform */
      parent.appendChild(host);
      var timing = { duration: Motion.ms("--tear"), fill: "both" };
      state.animations = peel(plan, host, base).map(function (track) { return track.node.animate(track.frames, timing); });
      Paper.apply(sheet, plan.masks.remain);
    });
    return state;
  }

  function release(state) {
    state.done = true;
    state.animations.forEach(function (animation) { animation.cancel(); });
    if (state.host) state.host.remove();
    state.sheet.removeAttribute("data-torn");
    Paper.draw(state.sheet);
    if (held === state) held = null;
    if (pulled === state) pulled = null;
  }

  /* 首頁票:撕離 · 換頁並行 */
  function open(target) {
    if (held && !held.returning) return;
    if (held) release(held);
    var state = held = mount(target);
    state.ready.then(function () { Screen.open(target.href); });
  }

  /* 撕條:撕畢開啟(tel · app · 站內)後復原 */
  function pull(target) {
    if (pulled) return;
    var state = pulled = mount(target);
    state.ready.then(function () {
      return state.animations[0].finished;
    }).then(function () {
      if (target.origin === location.origin) Screen.open(target.href);
      else location.href = target.href;
      setTimeout(function () { release(state); }, 1200);
    }, function () {});
  }

  /* 貼回:依現況重建,終點倒播 */
  window.Tear = {
    restore: function () {
      var old = held;
      if (!old) return;
      ready = null;
      var state = held = mount(old.target);
      state.returning = true;
      state.ready.then(function () {
        if (old.host) old.host.remove();
        state.animations.forEach(function (animation) {
          animation.currentTime = Motion.ms("--tear");
          animation.reverse();
        });
        state.animations[0].finished.then(function () { release(state); }, function () {});
      });
    }
  };

  function hit(e, selector) {
    return !still.matches && e.target.closest && e.target.closest(selector);
  }

  document.addEventListener("pointerdown", function (e) {
    var target = hit(e, TARGETS);
    if (!target) return;
    prepare(target);
    if (target.matches(ROWS)) Screen.warm(target.href);
  }, { passive: true });

  document.addEventListener("click", function (e) {
    var target = hit(e, TARGETS);
    if (!target || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (target.matches(ROWS)) open(target);
    else pull(target);
  });

  window.addEventListener("pageshow", function (e) {
    ready = null;
    if (e.persisted && pulled) release(pulled);
  });
})();
