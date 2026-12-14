/* 打孔、缺口、撕裂(SVG mask) */
(function () {
  var SHEETS = ".slip, .ticket";
  var TARGETS = "a.ticket-row, .stubs > a";
  var REACH = 10;   /* 貼邊容差 */
  var BLEED = 8;    /* 出血 */
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var torn = null;  /* 撕開狀態 */

  function token(name) {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  }

  /* 打孔線 */
  function perforations(sheet) {
    var base = sheet.getBoundingClientRect();
    function box(el) {
      var r = el.getBoundingClientRect();
      return { left: r.left - base.left, top: r.top - base.top, right: r.right - base.left, bottom: r.bottom - base.top };
    }
    var across = [], down = [];

    sheet.querySelectorAll(".perf:not(.perf--v)").forEach(function (el) {
      var b = box(el);
      across.push({ at: (b.top + b.bottom) / 2, from: b.left, to: b.right, notch: true });
    });
    sheet.querySelectorAll(".ticket-row + .ticket-row").forEach(function (el) {
      var b = box(el);
      across.push({ at: b.top, from: b.left, to: b.right });
    });
    sheet.querySelectorAll(".perf--v").forEach(function (el) {
      var b = box(el), from = b.top;
      /* 直橫線相接 */
      across.forEach(function (line) {
        if (line.at < b.top && b.top - line.at <= REACH + 2) from = line.at;
      });
      down.push({ at: (b.left + b.right) / 2, from: from, to: b.bottom });
    });
    var body = sheet.querySelector(".ticket__body");
    if (body) {
      var b = box(body);
      down.push({ at: b.left, from: b.top, to: b.bottom, notch: true });
    }
    return { width: base.width, height: base.height, across: across, down: down, box: box };
  }

  /* 孔位、缺口 */
  function circles(map) {
    var pitch = token("--pitch"), hole = token("--hole"), notch = token("--notch"), list = [];
    function run(line, limit, place) {
      var mid = (line.from + line.to) / 2;
      var n = Math.floor((line.to - line.from) / 2 / pitch);
      for (var k = -n; k <= n; k++) {
        var v = mid + k * pitch;
        if (v - line.from >= hole && line.to - v >= hole) list.push(place(v, hole));
      }
      if (!line.notch) return;
      if (line.from <= 1.5) list.push(place(0, notch));
      if (line.to >= limit - 1.5) list.push(place(limit, notch));
    }
    map.across.forEach(function (line) {
      run(line, map.width, function (v, r) { return [v, line.at, r]; });
    });
    map.down.forEach(function (line) {
      run(line, map.height, function (v, r) { return [line.at, v, r]; });
    });
    return list;
  }

  /* 遮罩 */
  function mask(map, dots, path, keepPath) {
    var shapes = dots.map(function (c) {
      return "<circle cx='" + c[0].toFixed(2) + "' cy='" + c[1].toFixed(2) + "' r='" + c[2] + "'/>";
    }).join("");
    var size = "width='" + map.width + "' height='" + map.height + "'";
    var all = "<rect " + size + " fill='" + (keepPath ? "#000" : "#fff") + "'/>";
    var cut = path ? "<path d='" + path + "' fill='" + (keepPath ? "#fff" : "#000") + "'/>" : "";
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' " + size + "><mask id='m' maskUnits='userSpaceOnUse' x='0' y='0' " + size + ">" +
      all + cut + "<g fill='#000'>" + shapes + "</g></mask><rect " + size + " mask='url(#m)'/></svg>";
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }

  /* 分層遮罩 */
  function apply(sheet, url) {
    var base = sheet.getBoundingClientRect();
    Array.prototype.forEach.call(sheet.children, function (layer) {
      var r = layer.getBoundingClientRect();
      layer.style.maskImage = url ? 'url("' + url + '")' : "";
      layer.style.maskSize = base.width + "px " + base.height + "px";
      layer.style.maskPosition = (base.left - r.left) + "px " + (base.top - r.top) + "px";
      layer.style.maskRepeat = "no-repeat";
    });
  }

  function draw(sheet) {
    if (torn && torn.sheet === sheet) return;
    var map = perforations(sheet);
    if (!map.width || !(map.across.length || map.down.length)) return;
    apply(sheet, mask(map, circles(map)));
  }

  /* 撕開 */

  /* 撕裂邊界 */
  function region(map, target) {
    var r = map.box(target);
    function find(lines, edge, from, to) {
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i];
        if (Math.abs(l.at - edge) <= REACH && l.from < to && l.to > from) return l.at;
      }
      return null;
    }
    var sides = {
      top: find(map.across, r.top, r.left, r.right),
      bottom: find(map.across, r.bottom, r.left, r.right),
      left: find(map.down, r.left, r.top, r.bottom),
      right: find(map.down, r.right, r.top, r.bottom)
    };
    var out = { torn: {} };
    ["top", "left"].forEach(function (s) {
      out.torn[s] = sides[s] !== null;
      out[s] = out.torn[s] ? sides[s] : r[s] - BLEED;
    });
    ["bottom", "right"].forEach(function (s) {
      out.torn[s] = sides[s] !== null;
      out[s] = out.torn[s] ? sides[s] : r[s] + BLEED;
    });
    return out;
  }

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
    clone.classList.add(className);
    clone.removeAttribute("id");
    clone.querySelectorAll("[id], [href]").forEach(function (el) {
      el.removeAttribute("id");
      el.removeAttribute("href");
    });
    host.appendChild(clone);
    return clone;
  }

  function ready(url) {
    var image = new Image();
    image.src = url;
    return image.decode().catch(function () {});
  }

  function reset() {
    if (!torn) return;
    var sheet = torn.sheet;
    torn.host.remove();
    torn = null;
    draw(sheet);
  }

  function tear(target, done) {
    var sheet = target.closest(SHEETS);
    var map = perforations(sheet);
    var dots = circles(map);
    var area = region(map, target);
    /* 共用裂口 */
    var edge = outline(area, function () { return Math.random() * 0.8 - 0.4; });
    var remain = mask(map, dots, edge, false);
    var core = mask(map, dots, edge, true);
    var face = mask(map, dots, outline(area, function () { return 0.6 + Math.random() * 1.4; }), true);

    var base = sheet.getBoundingClientRect();
    var host = document.createElement("div");
    host.className = "torn";
    host.setAttribute("aria-hidden", "true");
    host.style.cssText = "left:" + base.left + "px;top:" + base.top + "px;width:" + base.width + "px;height:" + base.height + "px";
    var state = torn = { sheet: sheet, host: host };

    Promise.all([ready(remain), ready(core), ready(face)]).then(function () {
      if (torn !== state) return;
      document.body.appendChild(host);
      var pulp = copy(sheet, host, "torn__pulp");
      var top = copy(sheet, host, "torn__face");
      apply(pulp, core);
      apply(top, face);
      apply(sheet, remain);

      /* 撕離動畫 */
      var row = target.classList.contains("ticket-row");
      host.style.transformOrigin = area.right + "px " + (row ? (area.top + area.bottom) / 2 : area.top) + "px";
      host.animate(row
        ? [{ transform: "none" }, { transform: "rotate(1.8deg)", offset: 0.4 }, { transform: "rotate(3.6deg)", offset: 0.6 }, { transform: "translate(30px, 14px) rotate(-1.5deg)" }]
        : [{ transform: "none" }, { transform: "translate(2px, 9px) rotate(2deg)", offset: 0.4 }, { transform: "translate(6px, 46px) rotate(6deg)" }],
        { duration: 620, easing: "ease-in", fill: "forwards" });
      setTimeout(done, 700);
    });
  }

  document.addEventListener("click", function (e) {
    var target = e.target.closest(TARGETS);
    if (!target || still.matches || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (torn) return;
    tear(target, function () {
      location.href = target.href;
      /* 撥號復原 */
      if (!/^https?:/.test(target.href)) setTimeout(reset, 1200);
    });
  });
  window.addEventListener("pageshow", reset);
  window.addEventListener("scroll", reset, { passive: true });

  /* 重排重繪 */
  var sheets = document.querySelectorAll(SHEETS);
  var watcher = new ResizeObserver(function (entries) {
    var changed = new Set(entries.map(function (entry) { return entry.target.closest(SHEETS); }));
    changed.forEach(draw);
  });
  sheets.forEach(function (sheet) {
    watcher.observe(sheet);
    sheet.querySelectorAll(".leaf, .ticket-row, .perf").forEach(function (el) { watcher.observe(el); });
  });
  document.fonts.ready.then(function () { sheets.forEach(draw); });
})();
