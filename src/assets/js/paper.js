/* paper:打孔·缺口·SVG mask */
(function () {
  var SHEETS = ".slip, .ticket";
  var REACH = 10;   /* 貼邊容差 */
  var BLEED = 8;    /* 出血 */

  function token(name) {
    return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  }

  /* 打孔線 geometry */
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

  /* data-torn:撕離中,暫停重繪 */
  function draw(sheet) {
    if (sheet.hasAttribute("data-torn")) return;
    var map = perforations(sheet);
    if (!map.width || !(map.across.length || map.down.length)) return;
    apply(sheet, mask(map, circles(map)));
  }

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

  window.Paper = { SHEETS: SHEETS, perforations: perforations, circles: circles, mask: mask, apply: apply, region: region, draw: draw };

  /* ResizeObserver 重繪 */
  var watcher = new ResizeObserver(function (entries) {
    var changed = new Set(entries.map(function (entry) { return entry.target.closest(SHEETS); }));
    changed.forEach(function (sheet) { if (sheet) draw(sheet); });
  });
  function watch(root) {
    var sheets = root.querySelectorAll(SHEETS);
    sheets.forEach(function (sheet) {
      draw(sheet);
      watcher.observe(sheet);
      sheet.querySelectorAll(".leaf, .ticket-row, .perf").forEach(function (el) { watcher.observe(el); });
    });
    document.fonts.ready.then(function () { sheets.forEach(draw); });
  }
  window.Paper.watch = watch;
  watch(document);
})();
