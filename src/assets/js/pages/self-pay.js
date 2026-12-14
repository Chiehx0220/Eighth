/* 價目篩選 */
(function () {
  var search = document.getElementById("price-search");
  if (!search) return;
  var tabs = document.querySelectorAll(".cat-tab");
  var groups = document.querySelectorAll(".price-group");
  var empty = document.getElementById("price-empty");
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

  search.addEventListener("input", filter);
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      active = active === tab.dataset.cat && !search.value ? null : tab.dataset.cat;
      search.value = "";
      filter();
    });
  });

  var title = document.getElementById("item-image-title");
  var body = document.getElementById("item-image-body");
  var sheet = UI.dialog(document.getElementById("item-image-dialog"), function () { body.replaceChildren(); });
  document.getElementById("item-image-close").addEventListener("click", sheet.close);

  document.querySelectorAll(".price-item__photo").forEach(function (button) {
    button.addEventListener("click", function () {
      title.textContent = button.dataset.name;
      body.replaceChildren(document.getElementById(button.dataset.target).content.cloneNode(true));
      var track = body.querySelector(".gallery__track");
      var slides = body.querySelectorAll(".gallery__photo");
      var dots = body.querySelectorAll(".gallery__dot");
      if (slides.length > 1) {
        var slider = UI.carousel(track, slides, dots);
        dots.forEach(function (dot, i) {
          dot.addEventListener("click", function () { slider.go(i); });
        });
      }
      sheet.open();
    });
  });
})();
