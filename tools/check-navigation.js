/* 換頁自檢:首頁 console 執行,回傳失敗清單 */
(async function () {
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var fail = [];
  function expect(ok, label) { if (!ok) fail.push(label); }
  /* 強制完成動畫,排除幀率因素 */
  async function settle() {
    for (var i = 0; i < 6; i++) {
      await wait(90);
      document.getAnimations().forEach(function (a) { try { a.finish(); } catch (e) {} });
    }
  }
  function shown() {
    return Array.prototype.filter.call(document.querySelectorAll("body > .screen"), function (n) { return n.style.visibility !== "hidden"; });
  }
  function clean(label) {
    expect(!shown().length, label + " 畫面層未收起");
    expect(!document.querySelector(".torn, [data-torn]"), label + " 紙片殘留");
    expect(!document.querySelector("body > main[inert]"), label + " 首頁仍鎖定");
    expect(getComputedStyle(document.querySelector("body > main")).opacity === "1", label + " 首頁未淡回");
    expect(document.querySelector("body > .site-header #theme-toggle"), label + " 控制列未歸位");
  }
  async function align(row, label) {
    for (var i = 0; i < 100 && !document.querySelector(".torn"); i++) await wait(10);
    var host = document.querySelector(".torn");
    if (!host) return fail.push(label + " 返回未貼回");
    var sheet = row.closest(".ticket").getBoundingClientRect();
    var dx = parseFloat(host.style.left) - sheet.left - scrollX, dy = parseFloat(host.style.top) - sheet.top - scrollY;
    expect(Math.abs(dx) < 1 && Math.abs(dy) < 1, label + " 紙片偏移 " + dx.toFixed(1) + "," + dy.toFixed(1));
  }

  var count = document.querySelectorAll("a.ticket-row").length;
  for (var n = 0; n < count; n++) {
    var row = document.querySelectorAll("a.ticket-row")[n];
    var url = row.pathname, label = url;
    row.click();
    await settle();
    expect(location.pathname === url, label + " 網址錯誤");
    expect(shown().length === 1, label + " 畫面層數量 " + shown().length);
    expect(shown()[0] && shown()[0].querySelector("#theme-toggle"), label + " 控制列未跟隨");
    history.back();
    await wait(30);
    await align(row, label);
    await settle();
    clean(label);
  }

  /* 站內第二層 */
  var chains = [["dining/", "diet-guide"], ["wards/", "rooms"], ["discharge/", "suggest"]];
  for (var c = 0; c < chains.length; c++) {
    var first = document.querySelector('a.ticket-row[href$="' + chains[c][0] + '"]');
    first.click();
    await settle();
    var link = shown()[0].querySelector('a[href*="' + chains[c][1] + '"]');
    if (!link) { fail.push(chains[c][0] + " 找不到第二層連結"); history.back(); await settle(); continue; }
    link.click();
    await settle();
    expect(shown().length === 2 && location.pathname.indexOf(chains[c][1]) > 0, chains[c][1] + " 第二層未開啟");
    history.back();
    await settle();
    expect(shown().length === 1, chains[c][1] + " 返回第一層失敗");
    history.back();
    await settle();
    clean(chains[c][1]);
  }
  return { checked: count + " 票券 + " + chains.length + " 條第二層", fail: fail };
})()
