/* 預卡 */
(function () {
  if (!document.getElementById("staff-content")) return;
  var list = document.getElementById("bed-holds-list");

  var checkIn = Staff.confirm("checkin-hold", "操作失敗,請稍後再試。", function (hold) {
    return Staff.beds.occupy(hold.bedLabel)
      .then(function () { return APP.api("/bed-holds/" + hold.id, "DELETE"); })
      .then(function () {
        Staff.beds.reload();
        load();
      });
  });
  var cancel = Staff.confirm("cancel-hold", "取消失敗,請稍後再試。", function (hold) {
    return APP.api("/bed-holds/" + hold.id, "DELETE").then(load);
  });

  function time(value) {
    var date = new Date(value);
    return isNaN(date.getTime()) ? value : date.toLocaleString("zh-TW");
  }

  function row(hold) {
    var name = [hold.bedLabel, hold.patientName].filter(Boolean).join("・");
    var meta = [
      [hold.doctor && "醫師:" + hold.doctor, hold.transferUnit && "轉入:" + hold.transferUnit].filter(Boolean).join("・"),
      hold.expectedTime && "預計入住:" + time(hold.expectedTime),
      "預卡時間:" + time(hold.submittedAt)
    ].filter(Boolean);
    var actions = UI.el("div", "applications-list__item-actions");
    if (checkIn) {
      actions.append(Staff.button("入住", "btn--soft", function () {
        checkIn("確定「" + name + "」已入住嗎?此操作會將該床標記為占用,並移除預卡。請輸入員工號確認。", hold);
      }));
    }
    actions.append(Staff.button("取消", "btn--text", function () {
      cancel("確定要取消「" + name + "」的預卡嗎?請輸入員工號確認。", hold);
    }));
    return { title: name, meta: meta, actions: actions };
  }

  /* 床位板相依 */
  function load() {
    if (!list && !document.getElementById("bed-status-sections")) return;
    APP.api("/bed-holds").then(function (data) {
      var holds = data.holds || [];
      Staff.holdsByLabel = {};
      holds.forEach(function (hold) { Staff.holdsByLabel[hold.bedLabel] = hold; });
      if (list) Staff.list(list, holds.map(row), "目前沒有預卡床位。");
      Staff.beds.redraw();
    }).catch(function () {
      if (list) Staff.message(list, "預卡清單載入失敗,請重新整理再試。");
    });
  }
  Staff.loaders.push({ run: load, poll: true });

  var form = document.getElementById("bed-hold-form");
  if (!form) return;
  var $ = function (id) { return document.getElementById("bed-hold-" + id); };
  var bed = $("bed");
  var submit = form.querySelector("button[type=submit]");
  var setStatus = UI.status(form);

  /* 「其他」欄位 */
  function withOther(name) {
    var select = $(name);
    var field = $(name + "-other-field");
    var input = $(name + "-other");
    select.addEventListener("change", function () {
      field.hidden = select.value !== "__other__";
      if (!field.hidden) input.focus();
    });
    return {
      value: function () { return select.value === "__other__" ? input.value.trim() : select.value; },
      reset: function () { field.hidden = true; }
    };
  }

  Staff.beds.fillSelect(bed);
  var doctors = $("doctor");
  doctors.add(new Option("未指定(選填)", ""));
  var data = document.getElementById("doctors-data");
  (data ? JSON.parse(data.textContent) : []).forEach(function (department) {
    var group = UI.el("optgroup");
    group.label = department.name;
    (department.specialties || []).forEach(function (specialty) {
      (specialty.doctors || []).forEach(function (name) {
        group.append(new Option(name + "(" + specialty.code + ")", name));
      });
    });
    doctors.append(group);
  });
  doctors.add(new Option("其他(手動輸入)", "__other__"));

  var doctor = withOther("doctor");
  var unit = withOther("unit");
  function reset() {
    form.reset();
    doctor.reset();
    unit.reset();
    setStatus();
  }

  /* 彈窗/內嵌 */
  var addButton = $("add");
  var node = $("dialog");
  var sheet = addButton && node ? UI.dialog(node, reset) : null;
  if (sheet) {
    addButton.addEventListener("click", function () {
      reset();
      sheet.open();
      bed.focus();
    });
    $("cancel").addEventListener("click", sheet.close);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!bed.value) {
      setStatus("warning", "請選擇要預卡的床位。");
      return;
    }
    submit.disabled = true;
    APP.api("/bed-holds", "POST", {
      bedLabel: bed.value,
      patientName: $("patient").value.trim(),
      doctor: doctor.value(),
      transferUnit: unit.value(),
      expectedTime: $("time").value
    }).then(function () {
      setStatus("success", "預卡成功。");
      load();
      setTimeout(function () {
        if (sheet) sheet.close();
        reset();
      }, 1200);
    }).catch(function () { setStatus("error", "送出失敗,請稍後再試。"); })
      .finally(function () { submit.disabled = false; });
  });
})();
