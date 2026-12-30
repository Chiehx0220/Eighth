/* i18n:靜態 key · 資料譯文 · 語言選單 */
(function () {
  var STORAGE_KEY = "lang";
  var LANGS = ["zh", "en", "id", "vi"]; /* 字串表欄位序 */
  var LANG_NAMES = { zh: "中文", en: "English", id: "Bahasa Indonesia", vi: "Tiếng Việt" };
  var ATTRS = [["data-i18n-aria", "aria-label"], ["data-i18n-placeholder", "placeholder"]];
  var current = LANGS[0];
  var menuItems = {};

  function t(key, vars) {
    var row = window.I18N_DICT[key];
    if (!row) return undefined;
    return row[LANGS.indexOf(current)].replace(/\{(\w+)\}/g, function (match, name) {
      return vars && name in vars ? vars[name] : match;
    });
  }

  function each(root, attr, fn) {
    if (root.matches && root.matches("[" + attr + "]")) fn(root);
    root.querySelectorAll("[" + attr + "]").forEach(fn);
  }

  function lookup(el, attr) {
    return t(el.getAttribute(attr), JSON.parse(el.getAttribute("data-i18n-vars") || "null"));
  }

  function translate(root) {
    each(root, "data-i18n", function (el) {
      var value = lookup(el, "data-i18n");
      if (value !== undefined) el.textContent = value;
    });
    ATTRS.forEach(function (pair) {
      each(root, pair[0], function (el) {
        var value = lookup(el, pair[0]);
        if (value !== undefined) el.setAttribute(pair[1], value);
      });
    });
    each(root, "data-i18n-dynamic", function (el) {
      var value = el.getAttribute("data-i18n-" + current);
      if (value) el.textContent = value;
    });
  }

  function apply(lang) {
    current = LANGS.indexOf(lang) < 0 ? LANGS[0] : lang;
    translate(document);
    document.documentElement.setAttribute("lang", current === "zh" ? "zh-Hant" : current);
    Object.keys(menuItems).forEach(function (code) {
      menuItems[code].setAttribute("aria-current", String(code === current));
    });
  }

  /* 腳本產生節點 */
  window.I18n = {
    t: t,
    apply: translate,
    set: function (el, key, vars) {
      el.setAttribute("data-i18n", key);
      if (vars) el.setAttribute("data-i18n-vars", JSON.stringify(vars));
      translate(el);
    },
    copy: function (from, to) {
      to.setAttribute("data-i18n-dynamic", "");
      LANGS.forEach(function (lang) {
        to.setAttribute("data-i18n-" + lang, from.getAttribute("data-i18n-" + lang));
      });
      to.textContent = from.textContent;
    }
  };

  var toggle = document.getElementById("lang-toggle");
  var menu = document.getElementById("lang-menu");
  var closeMenu;

  if (toggle && menu) {
    LANGS.forEach(function (code) {
      var li = document.createElement("li");
      var item = document.createElement("button");
      item.type = "button";
      item.className = "lang-menu__item";
      item.setAttribute("role", "menuitem");
      item.setAttribute("lang", code === "zh" ? "zh-Hant" : code);
      item.textContent = LANG_NAMES[code];
      item.addEventListener("click", function () {
        localStorage.setItem(STORAGE_KEY, code);
        closeMenu();
        Motion.run("fade", function () { apply(code); });
        toggle.focus();
      });
      menuItems[code] = item;
      li.appendChild(item);
      menu.appendChild(li);
    });
    closeMenu = window.UI.popup(toggle, menu);
  }

  apply(localStorage.getItem(STORAGE_KEY));
})();
