/* 實名提醒 */
(function () {
  var node = document.getElementById("visitor-registration-dialog");
  if (!node) return;
  var sheet = UI.dialog(node);
  sheet.open();
  ["visitor-registration-dismiss", "visitor-registration-link"].forEach(function (id) {
    document.getElementById(id).addEventListener("click", sheet.close);
  });
})();
