/* 待排清單 */
(function () {
  if (!document.getElementById("staff-content")) return;
  var lists = {
    "單人房": document.getElementById("applications-list-single"),
    "雙人房": document.getElementById("applications-list-double")
  };
  var types = Object.keys(lists).filter(function (type) { return lists[type]; });
  if (!types.length) return;

  var markDone = Staff.confirm("mark-done", "刪除失敗,請稍後再試。", function (app) {
    return APP.api("/applications/" + app.id, "DELETE").then(load);
  });

  function row(app) {
    var summary = "確定要將「" + app.roomType + "・" + app.bedNumber + "・" + app.patientName + "」標記為已給床嗎?請輸入員工號確認。";
    return {
      title: app.bedNumber + "・" + app.patientName,
      meta: ["申請時間:" + new Date(app.submittedAt).toLocaleString("zh-TW")],
      actions: Staff.button("給床", "btn--text", function () { markDone(summary, app); })
    };
  }

  function load() {
    APP.api("/applications").then(function (data) {
      types.forEach(function (type) {
        var apps = (data.applications || []).filter(function (app) { return app.roomType === type; });
        Staff.list(lists[type], apps.map(row), "暫無待排床位");
      });
    }).catch(function () {
      types.forEach(function (type) { Staff.message(lists[type], "待排清單載入失敗,請重新整理再試。"); });
    });
  }

  Staff.loaders.push({ run: load, poll: true });
})();
