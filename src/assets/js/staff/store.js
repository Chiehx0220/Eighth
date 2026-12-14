/* 共用狀態、清單、確認框 */
(function () {
  var content = document.getElementById("staff-content");
  if (!content) return;

  var codes = content.dataset.codes.split(",").map(function (entry) {
    var parts = entry.trim().split(":");
    return { code: parts[0].trim(), name: (parts[1] || "").trim() };
  });

  function message(container, text) {
    container.replaceChildren(UI.el("p", "applications-list__status", text));
  }

  window.Staff = {
    loaders: [],      /* { run, poll } */
    holdsByLabel: {},
    message: message,

    findByCode: function (value) {
      return codes.filter(function (staff) { return staff.code === value; })[0];
    },

    button: function (label, variant, onClick) {
      var button = UI.el("button", "btn " + variant, label);
      button.type = "button";
      button.addEventListener("click", onClick);
      return button;
    },

    /* { title, meta, actions } */
    list: function (container, rows, emptyText) {
      if (!rows.length) return message(container, emptyText);
      container.replaceChildren.apply(container, rows.map(function (row) {
        var item = UI.el("div", "applications-list__item");
        var info = UI.el("div", "applications-list__info");
        info.append(UI.el("span", "", row.title));
        row.meta.forEach(function (line) { info.append(UI.el("span", "applications-list__meta", line)); });
        item.append(info, row.actions);
        return item;
      }));
    },

    /* 回傳 open() */
    confirm: function (name, failText, action) {
      var node = document.getElementById(name + "-dialog");
      if (!node) return null;
      var form = document.getElementById(name + "-form");
      var input = document.getElementById(name + "-input");
      var error = document.getElementById(name + "-error");
      var codeError = error.textContent;
      var submit = form.querySelector("button[type=submit]");
      var payload;

      var sheet = UI.dialog(node, function () { form.reset(); });
      document.getElementById(name + "-cancel").addEventListener("click", sheet.close);
      input.addEventListener("input", function () { error.hidden = true; });

      function fail(text) {
        error.textContent = text;
        error.hidden = false;
      }
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (!Staff.findByCode(input.value.trim())) return fail(codeError);
        submit.disabled = true;
        action(payload)
          .then(sheet.close)
          .catch(function () { fail(failText); })
          .finally(function () { submit.disabled = false; });
      });

      return function (summary, data) {
        payload = data;
        form.reset();
        error.hidden = true;
        document.getElementById(name + "-summary").textContent = summary;
        sheet.open();
        input.focus();
      };
    }
  };
})();
