/* 實名提醒 */
Pages.define("visiting", function (root) {
  var node = root.querySelector("#visitor-registration-dialog");
  if (!node) return;
  var sheet = UI.dialog(node);
  ["visitor-registration-dismiss", "visitor-registration-link"].forEach(function (id) {
    root.querySelector("#" + id).addEventListener("click", sheet.close);
  });
  return function () { sheet.open(); };
});
