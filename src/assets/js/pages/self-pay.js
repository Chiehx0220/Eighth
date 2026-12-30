/* 價目篩選 */
Pages.define("self-pay", function (root) {
  var search = root.querySelector("#price-search");
  if (!search) return;
  var tabs = root.querySelectorAll(".cat-tab");
  var groups = root.querySelectorAll(".price-group");
  var empty = root.querySelector("#price-empty");
  var active = null;

  /* 篩選優先序 */
  function filter() {
    var query = search.value.trim().toLowerCase();
    var total = 0;
    groups.forEach(function (group) {
      var inScope = query || active === null || group.dataset.cat === active;
      var shown = 0;
      group.querySelectorAll(".price-item").forEach(function (item) {
        item.hidden = !(inScope && item.dataset.name.toLowerCase().includes(query));
        if (!item.hidden) shown++;
      });
      group.hidden = !shown;
      total += shown;
    });
    tabs.forEach(function (tab) { tab.setAttribute("aria-pressed", String(!query && tab.dataset.cat === active)); });
    empty.hidden = total !== 0;
  }

  /* 品項重排接續 */
  var items = root.querySelectorAll(".price-item");
  function mark(on) {
    items.forEach(function (item, i) { Motion.name(item, on && !item.hidden ? "item-" + i : ""); });
  }
  search.addEventListener("input", filter);
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      active = active === tab.dataset.cat && !search.value ? null : tab.dataset.cat;
      search.value = "";
      Motion.shared("fade", mark, filter);
    });
  });

  var title = root.querySelector("#item-image-title");
  var body = root.querySelector("#item-image-body");
  var sheet = UI.dialog(root.querySelector("#item-image-dialog"));
  root.querySelector("#item-image-close").addEventListener("click", sheet.close);

  root.querySelectorAll(".price-item__photo").forEach(function (button) {
    button.addEventListener("click", function () {
      I18n.copy(button.previousElementSibling, title);
      body.replaceChildren(root.querySelector("#" + button.dataset.target).content.cloneNode(true));
      var track = body.querySelector(".gallery__track");
      var slides = body.querySelectorAll(".gallery__photo");
      var dots = body.querySelectorAll(".gallery__dot");
      slides.forEach(function (img, i) { img.alt = title.textContent + " " + (i + 1); });
      if (slides.length > 1) {
        var slider = UI.carousel(track, slides, dots);
        dots.forEach(function (dot, i) {
          dot.addEventListener("click", function () { slider.go(i); });
        });
      }
      sheet.open();
    });
  });
});
